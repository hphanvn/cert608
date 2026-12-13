import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type Stripe from 'stripe';
import { GET as getReferralMe } from '@/app/api/v1/referrals/me/route';
import { GET as getReferralValidate } from '@/app/api/v1/referrals/validate/route';
import { ENTITLEMENT_COOKIE_NAME } from '@/lib/auth/signing';
import { resetDevRateLimitsForTests } from '@/lib/billing/rateLimit';
import { isStripeSessionRefundedOrDisputed } from '@/lib/billing/stripe';
import { CLASSMATE_CODE_REGEX } from '@/lib/referrals';
import { getMemoryStore, MemoryBackendStore } from '@/server/repositories/memoryStore';
import {
  handleStripeWebhookEvent,
  provisionStripeCheckoutSession,
} from '@/server/services/billingService';
import {
  getMyReferralSummary,
  validateReferralCodeForUser,
} from '@/server/services/referralService';

function createMockStripe(overrides?: {
  refundsCreate?: ReturnType<typeof vi.fn>;
  sessionsList?: ReturnType<typeof vi.fn>;
}): {
  stripe: Stripe;
  refundsCreate: ReturnType<typeof vi.fn>;
} {
  const refundsCreate =
    overrides?.refundsCreate ??
    vi.fn(async () => ({ id: `re_${Math.random().toString(36).slice(2, 10)}` }));
  const sessionsList =
    overrides?.sessionsList ?? vi.fn(async () => ({ data: [] }));

  const stripe = {
    refunds: { create: refundsCreate },
    checkout: { sessions: { list: sessionsList } },
  } as unknown as Stripe;

  return { stripe, refundsCreate };
}

function makeSession(params: {
  id: string;
  email: string;
  customerId: string;
  paymentIntentId: string;
  plan: 'pass90' | 'cram14' | 'team15';
  referralCode?: string;
  amountTotal?: number;
  createdSec?: number;
}): Stripe.Checkout.Session {
  return {
    id: params.id,
    mode: 'payment',
    status: 'complete',
    payment_status: 'paid',
    ...(typeof params.amountTotal === 'number'
      ? { amount_total: params.amountTotal }
      : {}),
    created: params.createdSec ?? Math.floor(Date.now() / 1000) - 10,
    customer: params.customerId,
    payment_intent: params.paymentIntentId,
    customer_details: { email: params.email },
    customer_email: params.email,
    metadata: {
      plan: params.plan,
      ...(params.referralCode ? { referralCode: params.referralCode } : {}),
    },
  } as unknown as Stripe.Checkout.Session;
}

describe('Classmate Referral Program', () => {
  const originalSigningSecret = process.env.ENTITLEMENT_SIGNING_SECRET;

  beforeEach(() => {
    getMemoryStore().resetForTests();
    resetDevRateLimitsForTests();
    process.env.ENTITLEMENT_SIGNING_SECRET =
      'test-referral-signing-secret-32-bytes';
  });

  afterEach(() => {
    process.env.ENTITLEMENT_SIGNING_SECRET = originalSigningSecret;
  });

  it('issues CLASS-XXXXXX codes for pass90 (max 4) and cram14 (max 2), and not for team15', async () => {
    const store = new MemoryBackendStore(null);
    const { stripe } = createMockStripe();

    const pass90Res = await provisionStripeCheckoutSession({
      session: makeSession({
        id: 'cs_pass90_1',
        email: 'alex@example.com',
        customerId: 'cus_alex',
        paymentIntentId: 'pi_alex',
        plan: 'pass90',
      }),
      stripe,
      store,
    });
    expect(pass90Res.isPro).toBe(true);
    expect(pass90Res.referralCode).toMatch(CLASSMATE_CODE_REGEX);

    // Re-running provisioning for the same session is idempotent and keeps the same code
    const pass90Repeat = await provisionStripeCheckoutSession({
      session: makeSession({
        id: 'cs_pass90_1',
        email: 'alex@example.com',
        customerId: 'cus_alex',
        paymentIntentId: 'pi_alex',
        plan: 'pass90',
      }),
      stripe,
      store,
    });
    expect(pass90Repeat.referralCode).toBe(pass90Res.referralCode);

    const rc90 = await store.getReferralCodeByCode(pass90Res.referralCode!);
    expect(rc90?.maxRedemptions).toBe(4);

    const cram14Res = await provisionStripeCheckoutSession({
      session: makeSession({
        id: 'cs_cram14_1',
        email: 'bailey@example.com',
        customerId: 'cus_bailey',
        paymentIntentId: 'pi_bailey',
        plan: 'cram14',
      }),
      stripe,
      store,
    });
    expect(cram14Res.referralCode).toMatch(CLASSMATE_CODE_REGEX);
    const rc14 = await store.getReferralCodeByCode(cram14Res.referralCode!);
    expect(rc14?.maxRedemptions).toBe(2);

    const team15Res = await provisionStripeCheckoutSession({
      session: makeSession({
        id: 'cs_team15_1',
        email: 'school@example.com',
        customerId: 'cus_school',
        paymentIntentId: 'pi_school',
        plan: 'team15',
      }),
      stripe,
      store,
    });
    expect(team15Res.referralCode).toBeUndefined();
  });

  it('triggers $5 partial refund with idempotency, blocks self-referrals, duplicate buyers, and enforces max cap', async () => {
    const store = new MemoryBackendStore(null);
    const { stripe, refundsCreate } = createMockStripe();

    const referrer = await provisionStripeCheckoutSession({
      session: makeSession({
        id: 'cs_ref_owner',
        email: 'referrer@example.com',
        customerId: 'cus_referrer',
        paymentIntentId: 'pi_referrer_90',
        plan: 'pass90',
      }),
      stripe,
      store,
    });
    const code = referrer.referralCode!;

    // 1. Self-referral is blocked on validation and checkout provisioning
    const selfVal = await validateReferralCodeForUser({
      code,
      buyerEmail: 'referrer@example.com',
      store,
    });
    expect(selfVal).toEqual({ valid: false, reason: 'self_referral' });

    await provisionStripeCheckoutSession({
      session: makeSession({
        id: 'cs_self_attempt',
        email: 'referrer@example.com',
        customerId: 'cus_referrer',
        paymentIntentId: 'pi_self',
        plan: 'pass90',
        referralCode: code,
      }),
      stripe,
      store,
    });
    expect(refundsCreate).not.toHaveBeenCalled();

    // 2. Valid friend #1 triggers exactly one $5 partial refund
    await provisionStripeCheckoutSession({
      session: makeSession({
        id: 'cs_friend_1',
        email: 'friend1@example.com',
        customerId: 'cus_friend_1',
        paymentIntentId: 'pi_friend_1',
        plan: 'pass90',
        referralCode: code,
      }),
      stripe,
      store,
    });
    expect(refundsCreate).toHaveBeenCalledTimes(1);
    expect(refundsCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        payment_intent: 'pi_referrer_90',
        amount: 500,
      }),
      expect.objectContaining({
        idempotencyKey: expect.stringMatching(/^cert608_ref_reward_/),
      }),
    );

    // 3. Re-running verify/webhook for cs_friend_1 does NOT issue a second refund
    await provisionStripeCheckoutSession({
      session: makeSession({
        id: 'cs_friend_1',
        email: 'friend1@example.com',
        customerId: 'cus_friend_1',
        paymentIntentId: 'pi_friend_1',
        plan: 'pass90',
        referralCode: code,
      }),
      stripe,
      store,
    });
    expect(refundsCreate).toHaveBeenCalledTimes(1);

    // 4. Same buyer cannot redeem a referral a second time
    const repeatBuyerVal = await validateReferralCodeForUser({
      code,
      buyerEmail: 'friend1@example.com',
      store,
    });
    expect(repeatBuyerVal).toEqual({
      valid: false,
      reason: 'already_redeemed',
    });

    // 5. Friends #2, #3, #4 succeed; Friend #5 hits the 4-redemption cap
    for (const n of [2, 3, 4]) {
      await provisionStripeCheckoutSession({
        session: makeSession({
          id: `cs_friend_${n}`,
          email: `friend${n}@example.com`,
          customerId: `cus_friend_${n}`,
          paymentIntentId: `pi_friend_${n}`,
          plan: 'pass90',
          referralCode: code,
        }),
        stripe,
        store,
      });
    }
    expect(refundsCreate).toHaveBeenCalledTimes(4);

    const exhaustedVal = await validateReferralCodeForUser({
      code,
      buyerEmail: 'friend5@example.com',
      store,
    });
    expect(exhaustedVal).toEqual({ valid: false, reason: 'exhausted' });

    await provisionStripeCheckoutSession({
      session: makeSession({
        id: 'cs_friend_5',
        email: 'friend5@example.com',
        customerId: 'cus_friend_5',
        paymentIntentId: 'pi_friend_5',
        plan: 'pass90',
        referralCode: code,
      }),
      stripe,
      store,
    });
    expect(refundsCreate).toHaveBeenCalledTimes(4);

    const rc = await store.getReferralCodeByCode(code);
    expect(rc?.redemptionsCount).toBe(4);
    expect(rc?.refundedCentsTotal).toBe(2000);
  });

  it('preserves pass/code on classmate cashback partial refund, revokes on manual partial or full refund, and blocks revoked resurrection', async () => {
    const store = new MemoryBackendStore(null);
    const sessionsList = vi.fn(async () => ({
      data: [{ id: 'cs_owner_refund_test' }],
    }));
    const { stripe } = createMockStripe({ sessionsList });

    const owner = await provisionStripeCheckoutSession({
      session: makeSession({
        id: 'cs_owner_refund_test',
        email: 'owner@example.com',
        customerId: 'cus_owner',
        paymentIntentId: 'pi_owner_refund',
        plan: 'pass90',
        amountTotal: 2499,
      }),
      stripe,
      store,
    });
    const code = owner.referralCode!;

    // 1. Verified $5 classmate cashback partial refund does NOT revoke pass or code
    await handleStripeWebhookEvent({
      event: {
        id: 'evt_cashback_partial',
        type: 'charge.refunded',
        data: {
          object: {
            id: 'ch_owner_1',
            refunded: false,
            amount_refunded: 500,
            disputed: false,
            payment_intent: 'pi_owner_refund',
            refunds: {
              data: [
                {
                  id: 're_cb_1',
                  amount: 500,
                  status: 'succeeded',
                  metadata: { type: 'classmate_referral_reward' },
                },
              ],
            },
          },
        },
      } as unknown as Stripe.Event,
      stripe,
      store,
    });
    const entStillActive = await store.getEntitlementByExternalId(
      'stripe',
      'cs_owner_refund_test',
    );
    expect(entStillActive?.revokedAt).toBeNull();
    expect((await store.getReferralCodeByCode(code))?.revokedAt).toBeNull();

    // Restore / verify check also treats pure classmate cashback refund as non-revoking
    const isCashbackBad = await isStripeSessionRefundedOrDisputed(
      {
        id: 'cs_owner_refund_test',
        payment_intent: {
          id: 'pi_owner_refund',
          status: 'succeeded',
          latest_charge: {
            id: 'ch_owner_1',
            refunded: false,
            amount_refunded: 500,
            disputed: false,
            refunds: {
              data: [
                {
                  id: 're_cb_1',
                  amount: 500,
                  status: 'succeeded',
                  metadata: { type: 'classmate_referral_reward' },
                },
              ],
            },
          },
        },
      } as unknown as Stripe.Checkout.Session,
      stripe,
    );
    expect(isCashbackBad).toBe(false);

    // 2. Manual/non-referral partial refund DOES revoke pass and referral code
    await handleStripeWebhookEvent({
      event: {
        id: 'evt_manual_partial_refund',
        type: 'charge.refunded',
        data: {
          object: {
            id: 'ch_owner_1',
            refunded: false,
            amount_refunded: 500,
            disputed: false,
            payment_intent: 'pi_owner_refund',
            refunds: {
              data: [
                {
                  id: 're_manual_1',
                  amount: 500,
                  status: 'succeeded',
                  metadata: {},
                },
              ],
            },
          },
        },
      } as unknown as Stripe.Event,
      stripe,
      store,
    });
    const entRevoked = await store.getEntitlementByExternalId(
      'stripe',
      'cs_owner_refund_test',
    );
    expect(entRevoked?.revokedAt).not.toBeNull();
    expect((await store.getReferralCodeByCode(code))?.revokedAt).not.toBeNull();

    // 3. getMyReferralSummary cannot resurrect a revoked code via fallback
    const summaryAfterRevoke = await getMyReferralSummary({
      email: 'owner@example.com',
      entitlement: { isPro: true, plan: 'pass90', expiresAt: Date.now() + 86_400_000 },
      externalId: 'cs_owner_refund_test',
      appUrl: 'https://www.cert608.com',
      store,
    });
    expect(summaryAfterRevoke).toEqual({
      eligible: false,
      reason: 'no_active_pass',
    });
  });

  it('caps maxRedemptions based on session.amount_total ($19.99 -> 3 uses, $4.99 -> no code)', async () => {
    const store = new MemoryBackendStore(null);
    const { stripe } = createMockStripe();

    const discountedPass = await provisionStripeCheckoutSession({
      session: makeSession({
        id: 'cs_discounted_1999',
        email: 'friend1999@example.com',
        customerId: 'cus_1999',
        paymentIntentId: 'pi_1999',
        plan: 'pass90',
        amountTotal: 1999,
      }),
      stripe,
      store,
    });
    expect(discountedPass.referralCode).toMatch(CLASSMATE_CODE_REGEX);
    const rc1999 = await store.getReferralCodeByCode(discountedPass.referralCode!);
    expect(rc1999?.maxRedemptions).toBe(3);

    const compPass = await provisionStripeCheckoutSession({
      session: makeSession({
        id: 'cs_comp_499',
        email: 'comp@example.com',
        customerId: 'cus_comp',
        paymentIntentId: 'pi_comp',
        plan: 'pass90',
        amountTotal: 499,
      }),
      stripe,
      store,
    });
    expect(compPass.referralCode).toBeUndefined();
  });

  it('serves /api/v1/referrals/validate and /api/v1/referrals/me with masked emails for guest cookie buyers', async () => {
    const store = getMemoryStore();
    const { stripe } = createMockStripe();

    const owner = await provisionStripeCheckoutSession({
      session: makeSession({
        id: 'cs_api_owner',
        email: 'carlos@example.com',
        customerId: 'cus_carlos',
        paymentIntentId: 'pi_carlos',
        plan: 'pass90',
      }),
      stripe,
      store,
    });

    await provisionStripeCheckoutSession({
      session: makeSession({
        id: 'cs_api_friend',
        email: 'diana@example.com',
        customerId: 'cus_diana',
        paymentIntentId: 'pi_diana',
        plan: 'pass90',
        referralCode: owner.referralCode,
      }),
      stripe,
      store,
    });

    const valRes = await getReferralValidate(
      new Request(
        `http://localhost:3000/api/v1/referrals/validate?code=${owner.referralCode}`,
      ),
    );
    expect(valRes.status).toBe(200);
    const valJson = (await valRes.json()) as {
      valid: boolean;
      code?: string;
      discountCents?: number;
      remainingUses?: number;
    };
    expect(valJson).toEqual({
      valid: true,
      code: owner.referralCode,
      discountCents: 500,
      eligiblePlan: 'pass90',
      remainingUses: 3,
    });

    const badValRes = await getReferralValidate(
      new Request('http://localhost:3000/api/v1/referrals/validate?code=bad'),
    );
    expect(badValRes.status).toBe(200);
    expect(await badValRes.json()).toEqual({
      valid: false,
      reason: 'invalid_format',
    });

    const meRes = await getReferralMe(
      new Request('http://localhost:3000/api/v1/referrals/me', {
        headers: {
          cookie: `${ENTITLEMENT_COOKIE_NAME}=${encodeURIComponent(owner.cookieToken!)}`,
        },
      }),
    );
    expect(meRes.status).toBe(200);
    const meJson = (await meRes.json()) as {
      eligible: boolean;
      code: string;
      redemptionsCount: number;
      refundedCentsTotal: number;
      redemptions: Array<{ maskedEmail: string; rewardStatus: string }>;
    };
    expect(meJson.eligible).toBe(true);
    expect(meJson.code).toBe(owner.referralCode);
    expect(meJson.redemptionsCount).toBe(1);
    expect(meJson.refundedCentsTotal).toBe(500);
    expect(meJson.redemptions[0]?.maskedEmail).toBe('d***@example.com');
    expect(meJson.redemptions[0]?.rewardStatus).toBe('refunded');
  });
});
