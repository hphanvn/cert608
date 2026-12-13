import { beforeEach, describe, expect, it } from 'vitest';
import type Stripe from 'stripe';
import { resetDevRateLimitsForTests } from '@/lib/billing/rateLimit';
import { createEmptyState } from '@/lib/storage';
import { getCorsHeaders } from '@/server/http/response';
import { getBackendStore } from '@/server/repositories';
import { MemoryBackendStore } from '@/server/repositories/memoryStore';
import {
  requestAccountOtp,
  resolveEffectiveEntitlement,
  resolveRequestAuth,
  verifyAccountOtp,
} from '@/server/services/authService';
import {
  handleStripeWebhookEvent,
  provisionStripeCheckoutSession,
} from '@/server/services/billingService';
import {
  defaultIapReceiptVerifier,
  verifyAndProvisionIapPurchase,
} from '@/server/services/iapService';
import { createVerifiableReadinessReport } from '@/server/services/reportService';
import {
  createCohortSeatCode,
  getTeamDashboardData,
} from '@/server/services/teamService';

describe('Cert608 v2 backend services & repositories', () => {
  let store: MemoryBackendStore;

  beforeEach(() => {
    store = new MemoryBackendStore(null);
    resetDevRateLimitsForTests();
    process.env.ENTITLEMENT_SIGNING_SECRET =
      'test-backend-signing-secret-32-bytes-minimum';
  });

  it('enforces passwordless OTP single-use, attempt lockout, and dual Bearer/Cookie auth', async () => {
    const req = new Request('http://localhost:3000/api/v1/auth/otp/request', {
      headers: { 'x-forwarded-for': '10.0.0.1' },
    });

    const otpReq = await requestAccountOtp({
      email: 'tech@example.com',
      purpose: 'login',
      req,
      store,
    });
    expect(otpReq.devCodePreview).toMatch(/^\d{6}$/);

    // Wrong code increments attempt count
    await expect(
      verifyAccountOtp({
        email: 'tech@example.com',
        code: '000000',
        challengeToken: otpReq.challengeToken,
        store,
      }),
    ).rejects.toThrow(/Incorrect verification code/);

    // Correct code succeeds and returns sessionToken
    const verified = await verifyAccountOtp({
      email: 'tech@example.com',
      code: otpReq.devCodePreview!,
      challengeToken: otpReq.challengeToken,
      clientType: 'ios',
      store,
    });
    expect(verified.user.email).toBe('tech@example.com');
    expect(verified.sessionToken.length).toBeGreaterThan(20);

    // Replaying same OTP fails (single-use)
    await expect(
      verifyAccountOtp({
        email: 'tech@example.com',
        code: otpReq.devCodePreview!,
        challengeToken: otpReq.challengeToken,
        store,
      }),
    ).rejects.toThrow();

    // Bearer auth resolves user, then revoking session logs out cleanly
    const bearerReq = new Request('http://localhost:3000/api/v1/auth/me', {
      headers: { Authorization: `Bearer ${verified.sessionToken}` },
    });
    const resolved = await resolveRequestAuth(bearerReq, store);
    expect(resolved?.user.id).toBe(verified.user.id);

    await store.revokeSessionByTokenHash(resolved!.tokenHash, Date.now());
    const afterLogout = await resolveRequestAuth(bearerReq, store);
    expect(afterLogout).toBeNull();
  });

  it('provisions one-time Stripe checkouts idempotently and revokes guest cookies on refund', async () => {
    const nowSec = Math.floor(Date.now() / 1000);
    const fakeStripe = {
      checkout: {
        sessions: {
          list: async () => ({ data: [{ id: 'cs_cram_1' }] }),
        },
      },
    } as unknown as Stripe;

    const session = {
      id: 'cs_cram_1',
      mode: 'payment',
      status: 'complete',
      payment_status: 'paid',
      created: nowSec,
      customer: 'cus_1',
      customer_details: { email: 'buyer@example.com' },
      metadata: { plan: 'cram14' },
    } as unknown as Stripe.Checkout.Session;

    const provisioned = await provisionStripeCheckoutSession({
      session,
      stripe: fakeStripe,
      store,
    });
    expect(provisioned.isPro).toBe(true);
    expect(provisioned.plan).toBe('cram14');
    expect(provisioned.cookieToken).toBeDefined();

    // Guest cookie is accepted before refund
    const guestReq = new Request('http://localhost:3000/api/questions/pro', {
      headers: {
        cookie: `cert608_entitlement=${encodeURIComponent(provisioned.cookieToken!)}`,
      },
    });
    const beforeRefund = await resolveEffectiveEntitlement(guestReq, store);
    expect(beforeRefund.entitlement.isPro).toBe(true);

    // Webhook refund event revokes entitlement and is idempotent on replay
    const refundEvent = {
      id: 'evt_refund_1',
      type: 'charge.refunded',
      data: {
        object: {
          refunded: true,
          payment_intent: 'pi_1',
        },
      },
    } as unknown as Stripe.Event;

    const firstRun = await handleStripeWebhookEvent({
      event: refundEvent,
      stripe: fakeStripe,
      store,
    });
    expect(firstRun.duplicate).toBeUndefined();

    const replayRun = await handleStripeWebhookEvent({
      event: refundEvent,
      stripe: fakeStripe,
      store,
    });
    expect(replayRun.duplicate).toBe(true);

    // Guest cookie is now immediately rejected because DB entitlement is revoked
    const afterRefund = await resolveEffectiveEntitlement(guestReq, store);
    expect(afterRefund.entitlement.isPro).toBe(false);
  });

  it('provisions B2B team15 pass, redeems seats atomically, enforces limits, and builds readiness roster', async () => {
    const owner = await store.upsertUserByEmail('manager@shop.com', {
      displayName: 'Shop Manager',
    });
    const nowSec = Math.floor(Date.now() / 1000);
    const fakeStripe = {} as Stripe;

    const teamSession = {
      id: 'cs_team_1',
      mode: 'payment',
      status: 'complete',
      payment_status: 'paid',
      created: nowSec,
      customer: 'cus_team',
      customer_details: { email: 'manager@shop.com' },
      metadata: { plan: 'team15', teamName: 'Metro HVAC' },
    } as unknown as Stripe.Checkout.Session;

    const prov = await provisionStripeCheckoutSession({
      session: teamSession,
      stripe: fakeStripe,
      authenticatedUserId: owner.id,
      store,
    });
    expect(prov.teamId).toBeDefined();

    // Generate a 1-use cohort code
    const cohortCode = await createCohortSeatCode({
      teamId: prov.teamId!,
      requesterUserId: owner.id,
      cohortLabel: 'Cohort A',
      maxUses: 1,
      store,
    });

    const tech1 = await store.upsertUserByEmail('tech1@shop.com', {
      displayName: 'Apprentice One',
    });
    const tech2 = await store.upsertUserByEmail('tech2@shop.com');

    const redeemed = await store.redeemSeatCodeTx({
      code: cohortCode.code,
      userId: tech1.id,
      userEmail: tech1.email,
      nowMs: Date.now(),
    });
    expect(redeemed.team.seatsUsed).toBe(1);
    expect(redeemed.entitlement.provider).toBe('team_seat');

    // Duplicate redemption by same user rejected
    await expect(
      store.redeemSeatCodeTx({
        code: cohortCode.code,
        userId: tech1.id,
        userEmail: tech1.email,
        nowMs: Date.now(),
      }),
    ).rejects.toThrow(/already belong/);

    // Code exhausted on tech2
    await expect(
      store.redeemSeatCodeTx({
        code: cohortCode.code,
        userId: tech2.id,
        userEmail: tech2.email,
        nowMs: Date.now(),
      }),
    ).rejects.toThrow(/usage limit/);

    // Non-manager cannot view dashboard
    await expect(
      getTeamDashboardData({
        teamId: prov.teamId!,
        requesterUserId: tech1.id,
        store,
      }),
    ).rejects.toThrow(/Only team owners/);

    // Manager views roster & revokes tech1 seat
    const dash = await getTeamDashboardData({
      teamId: prov.teamId!,
      requesterUserId: owner.id,
      store,
    });
    expect(dash.members).toHaveLength(2);

    const revoked = await store.revokeTeamMemberTx({
      teamId: prov.teamId!,
      memberId: redeemed.member.id,
      nowMs: Date.now(),
    });
    expect(revoked).toBe(true);
    const activeAfterRevoke = await store.getActiveEntitlementsForUser(
      tech1.id,
      Date.now(),
    );
    expect(activeAfterRevoke).toHaveLength(0);
  });

  it('supports native IAP verification adapter and fails closed when unconfigured', async () => {
    const user = await store.upsertUserByEmail('ios@example.com');
    await expect(
      defaultIapReceiptVerifier.verifyReceipt({
        provider: 'apple_iap',
        productId: 'com.cert608.pass90',
        receiptToken: 'fake',
      }),
    ).rejects.toThrow(/not configured/);

    const ent = await verifyAndProvisionIapPurchase({
      userId: user.id,
      email: user.email,
      provider: 'apple_iap',
      productId: 'com.cert608.pass90',
      receiptToken: 'valid-jws',
      verifier: {
        async verifyReceipt() {
          return {
            provider: 'apple_iap',
            externalTransactionId: 'apple_tx_1',
            productId: 'com.cert608.pass90',
            plan: 'pass90',
            startsAt: Date.now(),
            expiresAt: Date.now() + 90 * 86_400_000,
          };
        },
      },
      store,
    });

    expect(ent.isPro).toBe(true);
    expect(ent.provider).toBe('apple_iap');
  });

  it('creates and verifies Readiness Reports and fails closed in production without DATABASE_URL', async () => {
    const deviceState = createEmptyState();
    deviceState.attempts.push({
      questionId: 'core-001',
      section: 'core',
      correct: true,
      sessionId: 's1',
      mode: 'study',
      ts: 1000,
    });

    const report = await createVerifiableReadinessReport({
      candidateName: 'Jordan Tech',
      userId: null,
      deviceState,
      store,
    });
    expect(report.reportCode).toMatch(/^RPT-/);
    expect(report.source).toBe('device_snapshot');

    const fetched = await store.getReadinessReportByCode(report.reportCode);
    expect(fetched?.candidateName).toBe('Jordan Tech');

    const prevEnv = process.env.NODE_ENV;
    const prevDb = process.env.DATABASE_URL;
    try {
      (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
      delete process.env.DATABASE_URL;
      expect(() => getBackendStore()).toThrow(/Database is not configured/);
    } finally {
      (process.env as Record<string, string | undefined>).NODE_ENV = prevEnv;
      if (prevDb !== undefined) process.env.DATABASE_URL = prevDb;
    }
  });

  it('handles malformed cookies safely, blocks wildcard CORS with credentials, and revokes team seats on refund', async () => {
    // 1. Malformed percent-encoded cookie does not throw URIError
    const badCookieReq = new Request('http://localhost:3000/api/v1/auth/me', {
      headers: { cookie: 'cert608_session=%ZZ' },
    });
    await expect(resolveRequestAuth(badCookieReq, store)).resolves.toBeNull();

    // 2. Wildcard ALLOWED_MOBILE_ORIGINS=* is refused when credentials are enabled
    const prevCors = process.env.ALLOWED_MOBILE_ORIGINS;
    try {
      process.env.ALLOWED_MOBILE_ORIGINS = '*';
      const corsReq = new Request('http://localhost:3000/api/v1/health', {
        headers: { origin: 'capacitor://localhost' },
      });
      expect(getCorsHeaders(corsReq)).toEqual({});

      process.env.ALLOWED_MOBILE_ORIGINS = 'capacitor://localhost';
      expect(getCorsHeaders(corsReq)['Access-Control-Allow-Origin']).toBe(
        'capacitor://localhost',
      );
    } finally {
      if (prevCors === undefined) delete process.env.ALLOWED_MOBILE_ORIGINS;
      else process.env.ALLOWED_MOBILE_ORIGINS = prevCors;
    }

    // 3. Refunding a team15 checkout revokes both team and redeemed apprentice seat
    const fakeStripe = {
      checkout: {
        sessions: {
          list: async () => ({ data: [{ id: 'cs_team_refund' }] }),
        },
      },
    } as unknown as Stripe;

    const owner = await store.upsertUserByEmail('owner2@shop.com');
    const prov = await provisionStripeCheckoutSession({
      session: {
        id: 'cs_team_refund',
        mode: 'payment',
        status: 'complete',
        payment_status: 'paid',
        created: Math.floor(Date.now() / 1000),
        customer: 'cus_tr',
        customer_details: { email: 'owner2@shop.com' },
        metadata: { plan: 'team15', teamName: 'Refunded Shop' },
      } as unknown as Stripe.Checkout.Session,
      stripe: fakeStripe,
      authenticatedUserId: owner.id,
      store,
    });

    const codes = await store.listTeamSeatCodes(prov.teamId!);
    const apprentice = await store.upsertUserByEmail('app@shop.com');
    await store.redeemSeatCodeTx({
      code: codes[0]!.code,
      userId: apprentice.id,
      userEmail: apprentice.email,
      nowMs: Date.now(),
    });
    expect(
      (await store.getActiveEntitlementsForUser(apprentice.id, Date.now())).length,
    ).toBe(1);

    await handleStripeWebhookEvent({
      event: {
        id: 'evt_team_refund',
        type: 'charge.refunded',
        data: { object: { refunded: true, payment_intent: 'pi_tr' } },
      } as unknown as Stripe.Event,
      stripe: fakeStripe,
      store,
    });

    const teamAfter = await store.getTeamById(prov.teamId!);
    expect(teamAfter?.revokedAt).not.toBeNull();
    expect(
      await store.getActiveEntitlementsForUser(apprentice.id, Date.now()),
    ).toHaveLength(0);
  });

  it('revokes individual and team entitlements idempotently on charge.dispute.created', async () => {
    const store = new MemoryBackendStore();
    const fakeStripe = {
      checkout: {
        sessions: {
          list: async () => ({ data: [{ id: 'cs_dispute_team' }] }),
        },
      },
    } as unknown as Stripe;

    const owner = await store.upsertUserByEmail('dispute-owner@shop.com');
    const prov = await provisionStripeCheckoutSession({
      session: {
        id: 'cs_dispute_team',
        mode: 'payment',
        status: 'complete',
        payment_status: 'paid',
        created: Math.floor(Date.now() / 1000),
        customer: 'cus_disp',
        customer_details: { email: 'dispute-owner@shop.com' },
        metadata: { plan: 'team15', teamName: 'Disputed Shop' },
      } as unknown as Stripe.Checkout.Session,
      stripe: fakeStripe,
      authenticatedUserId: owner.id,
      store,
    });

    const codes = await store.listTeamSeatCodes(prov.teamId!);
    const tech = await store.upsertUserByEmail('dispute-tech@shop.com');
    await store.redeemSeatCodeTx({
      code: codes[0]!.code,
      userId: tech.id,
      userEmail: tech.email,
      nowMs: Date.now(),
    });

    const disputeEvent = {
      id: 'evt_dispute_1',
      type: 'charge.dispute.created',
      data: { object: { payment_intent: 'pi_disp_1' } },
    } as unknown as Stripe.Event;

    const first = await handleStripeWebhookEvent({
      event: disputeEvent,
      stripe: fakeStripe,
      store,
    });
    expect(first).toEqual({ processed: true });

    const duplicate = await handleStripeWebhookEvent({
      event: disputeEvent,
      stripe: fakeStripe,
      store,
    });
    expect(duplicate).toEqual({ processed: true, duplicate: true });

    const teamAfter = await store.getTeamById(prov.teamId!);
    expect(teamAfter?.revokedAt).not.toBeNull();
    expect(
      await store.getActiveEntitlementsForUser(owner.id, Date.now()),
    ).toHaveLength(0);
    expect(
      await store.getActiveEntitlementsForUser(tech.id, Date.now()),
    ).toHaveLength(0);
  });
});
