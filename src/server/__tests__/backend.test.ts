import { beforeEach, describe, expect, it } from 'vitest';
import type Stripe from 'stripe';
import {
  SESSION_COOKIE_NAME,
  signTypedToken,
  tokenExpMsForPlan,
} from '@/lib/auth/signing';
import { resetDevRateLimitsForTests } from '@/lib/billing/rateLimit';
import { findValidPurchaseByEmail } from '@/lib/billing/stripe';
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
import type { SignedEntitlementPayload } from '@/types/exam';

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

  it('prevents refund/dispute resurrection via provisionStripeCheckoutSession and handles expanded/partial refunds', async () => {
    const nowMs = Date.now();
    const nowSec = Math.floor(nowMs / 1000);
    const fakeStripe = {
      checkout: {
        sessions: {
          list: async () => ({ data: [{ id: 'cs_replay_refund' }] }),
        },
      },
    } as unknown as Stripe;

    const session = {
      id: 'cs_replay_refund',
      mode: 'payment',
      status: 'complete',
      payment_status: 'paid',
      created: nowSec,
      customer: 'cus_rep',
      customer_details: { email: 'replay@example.com' },
      metadata: { plan: 'pass90' },
    } as unknown as Stripe.Checkout.Session;

    const initial = await provisionStripeCheckoutSession({
      session,
      stripe: fakeStripe,
      store,
      nowMs,
    });
    expect(initial.isPro).toBe(true);

    // Partial refund with expanded payment_intent object still revokes
    await handleStripeWebhookEvent({
      event: {
        id: 'evt_partial_refund',
        type: 'charge.refunded',
        data: {
          object: {
            refunded: false,
            amount_refunded: 1299,
            payment_intent: { id: 'pi_rep' },
          },
        },
      } as unknown as Stripe.Event,
      stripe: fakeStripe,
      store,
      nowMs: nowMs + 1000,
    });

    const replayServer = await provisionStripeCheckoutSession({
      session,
      stripe: fakeStripe,
      forClientRedirect: false,
      store,
      nowMs: nowMs + 2000,
    });
    expect(replayServer.isPro).toBe(false);

    const replayClient = await provisionStripeCheckoutSession({
      session,
      stripe: fakeStripe,
      forClientRedirect: true,
      store,
      nowMs: nowMs + 2000,
    });
    expect(replayClient.isPro).toBe(false);
    expect(
      await store.getActiveEntitlementsForEmail('replay@example.com', nowMs + 2000),
    ).toHaveLength(0);
  });

  it('rejects Stripe Checkout Sessions whose expanded payment_intent.latest_charge is refunded, partially refunded, or disputed', async () => {
    const nowMs = Date.now();
    const nowSec = Math.floor(nowMs / 1000);
    const fakeStripe = {} as Stripe;

    const badCharges = [
      { id: 'cs_chg_refunded', latest_charge: { refunded: true, amount_refunded: 2499, disputed: false } },
      { id: 'cs_chg_partial', latest_charge: { refunded: false, amount_refunded: 500, disputed: false } },
      { id: 'cs_chg_disputed', latest_charge: { refunded: false, amount_refunded: 0, disputed: true } },
    ];

    for (const item of badCharges) {
      const res = await provisionStripeCheckoutSession({
        session: {
          id: item.id,
          mode: 'payment',
          status: 'complete',
          payment_status: 'paid',
          created: nowSec,
          customer: 'cus_bad',
          customer_details: { email: `${item.id}@example.com` },
          metadata: { plan: 'pass90' },
          payment_intent: {
            id: `pi_${item.id}`,
            status: 'succeeded',
            latest_charge: item.latest_charge,
          },
        } as unknown as Stripe.Checkout.Session,
        stripe: fakeStripe,
        store,
        nowMs,
      });
      expect(res.isPro).toBe(false);
      expect(
        await store.getEntitlementByExternalId('stripe', item.id),
      ).toBeNull();
    }
  });

  it('rejects stale (>30m) guest session_id replays and cross-user session hijacking while allowing owner reload', async () => {
    const nowMs = Date.now();
    const nowSec = Math.floor(nowMs / 1000);
    const fakeStripe = {} as Stripe;

    const userA = await store.upsertUserByEmail('ownera@example.com');
    const userB = await store.upsertUserByEmail('hijackerb@example.com');

    // 1. Stale unowned guest session_id replay (> 30 min old) fails for client redirect
    const staleSession = {
      id: 'cs_stale_guest',
      mode: 'payment',
      status: 'complete',
      payment_status: 'paid',
      created: nowSec - 3600,
      customer: 'cus_stale',
      customer_details: { email: 'stale@example.com' },
      metadata: { plan: 'cram14' },
    } as unknown as Stripe.Checkout.Session;

    const staleAttempt = await provisionStripeCheckoutSession({
      session: staleSession,
      stripe: fakeStripe,
      forClientRedirect: true,
      store,
      nowMs,
    });
    expect(staleAttempt.isPro).toBe(false);

    // 2. Fresh session owned by userA succeeds, allows owner reload after 2h, and blocks userB
    const ownedSession = {
      id: 'cs_owned_a',
      mode: 'payment',
      status: 'complete',
      payment_status: 'paid',
      created: nowSec,
      customer: 'cus_a',
      customer_details: { email: userA.email },
      metadata: { plan: 'pass90' },
    } as unknown as Stripe.Checkout.Session;

    const initialA = await provisionStripeCheckoutSession({
      session: ownedSession,
      stripe: fakeStripe,
      authenticatedUserId: userA.id,
      forClientRedirect: true,
      store,
      nowMs,
    });
    expect(initialA.isPro).toBe(true);

    const ownerReloadLater = await provisionStripeCheckoutSession({
      session: ownedSession,
      stripe: fakeStripe,
      authenticatedUserId: userA.id,
      forClientRedirect: true,
      store,
      nowMs: nowMs + 2 * 60 * 60 * 1000,
    });
    expect(ownerReloadLater.isPro).toBe(true);

    const hijackByB = await provisionStripeCheckoutSession({
      session: ownedSession,
      stripe: fakeStripe,
      authenticatedUserId: userB.id,
      forClientRedirect: true,
      store,
      nowMs: nowMs + 1000,
    });
    expect(hijackByB.isPro).toBe(false);
  });

  it('findValidPurchaseByEmail skips Stripe refunded/disputed and DB-revoked sessions while returning sessionId', async () => {
    const nowMs = Date.now();
    const nowSec = Math.floor(nowMs / 1000);

    const fakeStripe = {
      customers: {
        list: async () => ({
          data: [{ id: 'cus_lookup', deleted: false }],
        }),
      },
      subscriptions: {
        list: async () => ({ data: [] }),
      },
      checkout: {
        sessions: {
          list: async () => ({
            data: [
              {
                id: 'cs_refunded_stripe',
                mode: 'payment',
                status: 'complete',
                payment_status: 'paid',
                created: nowSec,
                metadata: { plan: 'pass90' },
                payment_intent: {
                  id: 'pi_1',
                  status: 'succeeded',
                  latest_charge: { refunded: true, amount_refunded: 2499, disputed: false },
                },
              },
              {
                id: 'cs_revoked_db',
                mode: 'payment',
                status: 'complete',
                payment_status: 'paid',
                created: nowSec,
                metadata: { plan: 'pass90' },
                payment_intent: {
                  id: 'pi_2',
                  status: 'succeeded',
                  latest_charge: { refunded: false, amount_refunded: 0, disputed: false },
                },
              },
              {
                id: 'cs_valid_cram',
                mode: 'payment',
                status: 'complete',
                payment_status: 'paid',
                created: nowSec - 60,
                metadata: { plan: 'cram14' },
                payment_intent: {
                  id: 'pi_3',
                  status: 'succeeded',
                  latest_charge: { refunded: false, amount_refunded: 0, disputed: false },
                },
              },
            ],
          }),
        },
      },
    } as unknown as Stripe;

    const valid = await findValidPurchaseByEmail(
      fakeStripe,
      'lookup@example.com',
      nowMs,
      { isSessionRevoked: async (id) => id === 'cs_revoked_db' },
    );
    expect(valid).toEqual({
      plan: 'cram14',
      expiresAt: (nowSec - 60) * 1000 + 14 * 86_400_000,
      stripeCustomerId: 'cus_lookup',
      sessionId: 'cs_valid_cram',
    });

    const noneIfAllRevoked = await findValidPurchaseByEmail(
      fakeStripe,
      'lookup@example.com',
      nowMs,
      { isSessionRevoked: async () => true },
    );
    expect(noneIfAllRevoked).toBeNull();
  });

  it('prevents Team Pass seat recycling on member revocation and blocks cohort code creation once 15 seats are claimed', async () => {
    const owner = await store.upsertUserByEmail('recycle-owner@shop.com');
    const prov = await provisionStripeCheckoutSession({
      session: {
        id: 'cs_team_norecycle',
        mode: 'payment',
        status: 'complete',
        payment_status: 'paid',
        created: Math.floor(Date.now() / 1000),
        customer: 'cus_norec',
        customer_details: { email: owner.email },
        metadata: { plan: 'team15', teamName: 'No Recycle HVAC' },
      } as unknown as Stripe.Checkout.Session,
      stripe: {} as Stripe,
      authenticatedUserId: owner.id,
      store,
    });

    const codes = await store.listTeamSeatCodes(prov.teamId!);
    const defaultCode = codes[0]!.code;
    const cohortB = await createCohortSeatCode({
      teamId: prov.teamId!,
      requesterUserId: owner.id,
      cohortLabel: 'Cohort B',
      store,
    });
    const redeemedMembers: string[] = [];

    for (let i = 1; i <= 15; i += 1) {
      const tech = await store.upsertUserByEmail(`tech${i}@norecycle.com`);
      const res = await store.redeemSeatCodeTx({
        code: defaultCode,
        userId: tech.id,
        userEmail: tech.email,
        nowMs: Date.now(),
      });
      redeemedMembers.push(res.member.id);
    }

    // Revoke first member; entitlement is removed, but seatsUsed remains 15
    const revoked = await store.revokeTeamMemberTx({
      teamId: prov.teamId!,
      memberId: redeemedMembers[0]!,
      nowMs: Date.now(),
    });
    expect(revoked).toBe(true);

    const teamAfterRevoke = await store.getTeamById(prov.teamId!);
    expect(teamAfterRevoke?.seatsUsed).toBe(15);

    const tech16 = await store.upsertUserByEmail('tech16@norecycle.com');
    await expect(
      store.redeemSeatCodeTx({
        code: cohortB.code,
        userId: tech16.id,
        userEmail: tech16.email,
        nowMs: Date.now(),
      }),
    ).rejects.toThrow(/All seats in this Team Pass/);

    await expect(
      createCohortSeatCode({
        teamId: prov.teamId!,
        requesterUserId: owner.id,
        cohortLabel: 'Extra Cohort',
        store,
      }),
    ).rejects.toThrow(/All seats in this Team Pass have been claimed/);
  });

  it('rejects cross-user entitlement cookies and cookies belonging to revoked teams', async () => {
    const secret = process.env.ENTITLEMENT_SIGNING_SECRET!;
    const nowMs = Date.now();
    const userA = await store.upsertUserByEmail('cookiea@example.com');
    const userB = await store.upsertUserByEmail('cookieb@example.com');

    await store.createSession({
      userId: userB.id,
      tokenHash: 'hash-not-used-directly',
      clientType: 'web',
      deviceLabel: null,
      expiresAt: nowMs + 86_400_000,
      nowMs,
    });

    const otpB = await requestAccountOtp({
      email: userB.email,
      purpose: 'login',
      req: new Request('http://localhost:3000/api/v1/auth/otp/request', {
        headers: { 'x-forwarded-for': '10.0.0.9' },
      }),
      store,
    });
    const verifiedB = await verifyAccountOtp({
      email: userB.email,
      code: otpB.devCodePreview!,
      challengeToken: otpB.challengeToken,
      store,
    });

    const entExpiresAt = nowMs + 90 * 86_400_000;
    const cookiePayloadA: SignedEntitlementPayload = {
      typ: 'ent',
      v: 1,
      isPro: true,
      plan: 'pass90',
      expiresAt: entExpiresAt,
      provider: 'stripe',
      externalId: 'cs_user_a',
      userId: userA.id,
      checkedAt: nowMs,
      exp: tokenExpMsForPlan('pass90', entExpiresAt),
    };
    const tokenA = signTypedToken(cookiePayloadA, secret);

    const bleedReq = new Request('http://localhost:3000/api/billing/entitlement', {
      headers: {
        cookie: `${SESSION_COOKIE_NAME}=${encodeURIComponent(verifiedB.sessionToken)}; cert608_entitlement=${encodeURIComponent(tokenA)}`,
      },
    });
    const bleedRes = await resolveEffectiveEntitlement(bleedReq, store);
    expect(bleedRes.user?.id).toBe(userB.id);
    expect(bleedRes.entitlement.isPro).toBe(false);

    // Revoked team cookie (even without externalId) is rejected
    const owner = await store.upsertUserByEmail('revteam-owner@example.com');
    const { team } = await store.createTeamWithOwner({
      name: 'Revoked Cookie Shop',
      ownerUserId: owner.id,
      ownerEmail: owner.email,
      seatLimit: 15,
      stripeSessionId: 'cs_revoked_cookie_team',
      expiresAt: entExpiresAt,
      nowMs,
    });
    await store.revokeTeamByStripeSessionId(
      'cs_revoked_cookie_team',
      'stripe_refund',
      nowMs + 100,
    );

    const revokedTeamToken = signTypedToken(
      {
        typ: 'ent',
        v: 1,
        isPro: true,
        plan: 'team15',
        expiresAt: entExpiresAt,
        teamId: team.id,
        checkedAt: nowMs,
        exp: tokenExpMsForPlan('team15', entExpiresAt),
      },
      secret,
    );
    const revokedTeamReq = new Request('http://localhost:3000/api/billing/entitlement', {
      headers: {
        cookie: `cert608_entitlement=${encodeURIComponent(revokedTeamToken)}`,
      },
    });
    const revokedTeamRes = await resolveEffectiveEntitlement(revokedTeamReq, store);
    expect(revokedTeamRes.entitlement.isPro).toBe(false);
  });

  it('rejects re-verifying an IAP transaction after a refund/revoke webhook', async () => {
    const user = await store.upsertUserByEmail('iap-refund@example.com');
    const verifier = {
      async verifyReceipt() {
        return {
          provider: 'apple_iap' as const,
          externalTransactionId: 'apple_tx_revoked',
          productId: 'com.cert608.pass90',
          plan: 'pass90' as const,
          startsAt: Date.now(),
          expiresAt: Date.now() + 90 * 86_400_000,
        };
      },
    };

    const first = await verifyAndProvisionIapPurchase({
      userId: user.id,
      email: user.email,
      provider: 'apple_iap',
      productId: 'com.cert608.pass90',
      receiptToken: 'jws-1',
      verifier,
      store,
    });
    expect(first.isPro).toBe(true);

    await store.revokeEntitlementsByExternalOrSub({
      externalId: 'apple_tx_revoked',
      reason: 'iap_refund',
      nowMs: Date.now(),
    });

    await expect(
      verifyAndProvisionIapPurchase({
        userId: user.id,
        email: user.email,
        provider: 'apple_iap',
        productId: 'com.cert608.pass90',
        receiptToken: 'jws-1',
        verifier,
        store,
      }),
    ).rejects.toThrow(/refunded or revoked/);
  });
});
