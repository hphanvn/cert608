import 'server-only';
import type Stripe from 'stripe';
import { sendReferralRewardEmail } from '@/lib/billing/email';
import {
  DEFAULT_STRIPE_REFERRAL_COUPON_ID,
  formatUsdFromCents,
  isClassmateReferralCode,
  maskEmailForReferralDisplay,
  normalizeReferralCode,
  REFERRAL_ELIGIBLE_FRIEND_PLAN,
  REFERRAL_FRIEND_DISCOUNT_CENTS,
  REFERRAL_MAX_REDEMPTIONS,
  REFERRAL_REWARD_CENTS,
} from '@/lib/referrals';
import { getBackendStore } from '@/server/repositories';
import type {
  BackendStore,
  StoredReferralCode,
} from '@/server/repositories/types';
import type {
  Entitlement,
  EntitlementPlan,
  MyReferralSummary,
  ReferralValidationResult,
} from '@/types/exam';

export async function ensureReferralCouponId(stripe: Stripe): Promise<string> {
  const configured = process.env.STRIPE_REFERRAL_COUPON_ID?.trim();
  if (configured) {
    return configured;
  }

  try {
    const existing = await stripe.coupons.retrieve(
      DEFAULT_STRIPE_REFERRAL_COUPON_ID,
    );
    if (existing && !existing.deleted) {
      return existing.id;
    }
  } catch {
    // Coupon does not exist yet; create it below
  }

  try {
    const created = await stripe.coupons.create({
      id: DEFAULT_STRIPE_REFERRAL_COUPON_ID,
      amount_off: REFERRAL_FRIEND_DISCOUNT_CENTS,
      currency: 'usd',
      duration: 'once',
      name: `Classmate Referral — ${formatUsdFromCents(REFERRAL_FRIEND_DISCOUNT_CENTS)} Off`,
    });
    return created.id;
  } catch (err) {
    // Handle race condition if another concurrent request just created it
    try {
      const existing = await stripe.coupons.retrieve(
        DEFAULT_STRIPE_REFERRAL_COUPON_ID,
      );
      if (existing && !existing.deleted) {
        return existing.id;
      }
    } catch {
      // Fall through to throw original error
    }
    throw err;
  }
}

export async function validateReferralCodeForUser(params: {
  code: string;
  buyerEmail?: string | null;
  buyerUserId?: string | null;
  store?: BackendStore;
}): Promise<ReferralValidationResult> {
  const normalized = normalizeReferralCode(params.code);
  if (!normalized) {
    return { valid: false, reason: 'invalid_format' };
  }

  const store = params.store ?? getBackendStore();
  const rc = await store.getReferralCodeByCode(normalized);
  if (!rc) {
    return { valid: false, reason: 'not_found' };
  }
  if (rc.revokedAt !== null) {
    return { valid: false, reason: 'revoked' };
  }
  if (rc.redemptionsCount >= rc.maxRedemptions) {
    return { valid: false, reason: 'exhausted' };
  }

  const normalizedBuyerEmail = params.buyerEmail?.trim().toLowerCase() ?? null;
  if (
    (normalizedBuyerEmail && normalizedBuyerEmail === rc.ownerEmail) ||
    (params.buyerUserId &&
      rc.ownerUserId &&
      params.buyerUserId === rc.ownerUserId)
  ) {
    return { valid: false, reason: 'self_referral' };
  }

  if (normalizedBuyerEmail || params.buyerUserId) {
    const alreadyRedeemed = await store.hasBuyerRedeemedReferral({
      email: normalizedBuyerEmail,
      userId: params.buyerUserId,
    });
    if (alreadyRedeemed) {
      return { valid: false, reason: 'already_redeemed' };
    }
  }

  return {
    valid: true,
    code: rc.code,
    discountCents: rc.friendDiscountCents,
    eligiblePlan: REFERRAL_ELIGIBLE_FRIEND_PLAN,
    remainingUses: Math.max(0, rc.maxRedemptions - rc.redemptionsCount),
  };
}

export async function ensureBuyerReferralCode(params: {
  session: Stripe.Checkout.Session;
  store: BackendStore;
  userId: string | null;
  email: string | null;
  stripeCustomerId: string | null;
  plan: EntitlementPlan;
  nowMs?: number;
}): Promise<StoredReferralCode | null> {
  if (params.plan !== 'pass90' && params.plan !== 'cram14') {
    return null;
  }
  const normalizedEmail = params.email?.trim().toLowerCase();
  if (!normalizedEmail) {
    return null;
  }

  let maxRedemptions: number = REFERRAL_MAX_REDEMPTIONS[params.plan];
  if (
    typeof params.session.amount_total === 'number' &&
    Number.isFinite(params.session.amount_total)
  ) {
    const affordableMax = Math.floor(
      Math.max(0, params.session.amount_total - 1) / REFERRAL_REWARD_CENTS,
    );
    maxRedemptions = Math.min(maxRedemptions, affordableMax);
  }
  if (maxRedemptions <= 0) {
    return null;
  }

  const sourcePaymentIntentId =
    typeof params.session.payment_intent === 'string'
      ? params.session.payment_intent
      : params.session.payment_intent?.id ?? null;

  return params.store.getOrCreateReferralCodeForSession({
    ownerUserId: params.userId,
    ownerEmail: normalizedEmail,
    ownerStripeCustomerId: params.stripeCustomerId,
    sourceStripeSessionId: params.session.id,
    sourcePaymentIntentId,
    sourcePlan: params.plan,
    friendDiscountCents: REFERRAL_FRIEND_DISCOUNT_CENTS,
    referrerRewardCents: REFERRAL_REWARD_CENTS,
    maxRedemptions,
    nowMs: params.nowMs ?? Date.now(),
  });
}

export async function processReferralRewardForSession(params: {
  session: Stripe.Checkout.Session;
  stripe: Stripe;
  store: BackendStore;
  referredUserId: string | null;
  referredEmail: string | null;
  referredStripeCustomerId: string | null;
  plan: EntitlementPlan;
  appUrl?: string;
  nowMs?: number;
}): Promise<{ status: string; stripeRefundId?: string }> {
  const nowMs = params.nowMs ?? Date.now();
  const rawCode =
    params.session.metadata?.referralCode ?? params.session.metadata?.ref;

  if (
    params.plan !== REFERRAL_ELIGIBLE_FRIEND_PLAN ||
    !isClassmateReferralCode(rawCode)
  ) {
    return { status: 'not_applicable' };
  }

  const normalizedEmail = params.referredEmail?.trim().toLowerCase();
  if (!normalizedEmail) {
    return { status: 'missing_email' };
  }

  const normalizedCode = normalizeReferralCode(rawCode);
  if (!normalizedCode) {
    return { status: 'invalid_code' };
  }

  const claim = await params.store.claimReferralRedemptionTx({
    code: normalizedCode,
    referredUserId: params.referredUserId,
    referredEmail: normalizedEmail,
    referredStripeCustomerId: params.referredStripeCustomerId,
    referredStripeSessionId: params.session.id,
    referredPlan: REFERRAL_ELIGIBLE_FRIEND_PLAN,
    nowMs,
  });

  if (claim.status === 'rejected') {
    return { status: `rejected:${claim.reason}` };
  }

  const { referralCode, redemption } = claim;
  if (redemption.rewardStatus === 'refunded' && redemption.stripeRefundId) {
    return { status: 'already_refunded', stripeRefundId: redemption.stripeRefundId };
  }

  if (!referralCode.sourcePaymentIntentId) {
    await params.store.markReferralRedemptionStatus({
      redemptionId: redemption.id,
      status: 'skipped_no_payment_intent',
      failureReason: 'Missing source payment_intent on referrer checkout session.',
    });
    return { status: 'skipped_no_payment_intent' };
  }

  try {
    const refund = await params.stripe.refunds.create(
      {
        payment_intent: referralCode.sourcePaymentIntentId,
        amount: redemption.rewardCents,
        reason: 'requested_by_customer',
        metadata: {
          type: 'classmate_referral_reward',
          referralCode: referralCode.code,
          redemptionId: redemption.id,
          referredSessionId: params.session.id,
        },
      },
      {
        idempotencyKey: `cert608_ref_reward_${redemption.id}`,
      },
    );

    const refundMark = await params.store.markReferralRedemptionRefunded({
      redemptionId: redemption.id,
      stripeRefundId: refund.id,
      rewardCents: redemption.rewardCents,
      nowMs,
    });

    if (refundMark.transitioned) {
      const baseUrl = (
        params.appUrl ??
        process.env.NEXT_PUBLIC_APP_URL ??
        'https://www.cert608.com'
      ).replace(/\/+$/, '');
      try {
        await sendReferralRewardEmail({
          to: referralCode.ownerEmail,
          code: referralCode.code,
          rewardCents: redemption.rewardCents,
          redemptionsCount: referralCode.redemptionsCount,
          maxRedemptions: referralCode.maxRedemptions,
          refundedCentsTotal: refundMark.refundedCentsTotal,
          shareUrl: `${baseUrl}/?ref=${referralCode.code}`,
        });
      } catch (emailErr) {
        console.warn('Referral reward email failed:', emailErr);
      }
    }

    return { status: 'refunded', stripeRefundId: refund.id };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Stripe refund failed';
    console.error('Referral partial refund failed:', err);
    await params.store.markReferralRedemptionStatus({
      redemptionId: redemption.id,
      status: 'failed',
      failureReason: message.slice(0, 240),
    });
    return { status: 'failed' };
  }
}

export async function getMyReferralSummary(params: {
  userId?: string | null;
  email?: string | null;
  entitlement: Entitlement;
  externalId?: string | null;
  appUrl: string;
  store?: BackendStore;
}): Promise<MyReferralSummary> {
  if (!params.entitlement.isPro) {
    return { eligible: false, reason: 'no_active_pass' };
  }
  if (params.entitlement.plan === 'dev') {
    return { eligible: false, reason: 'dev_preview' };
  }
  if (
    params.entitlement.plan !== 'pass90' &&
    params.entitlement.plan !== 'cram14'
  ) {
    return { eligible: false, reason: 'ineligible_plan' };
  }

  const store = params.store ?? getBackendStore();
  let rc = await store.getLatestActiveReferralCodeForOwner({
    userId: params.userId,
    email: params.email,
    sourceStripeSessionId: params.externalId,
  });

  if (!rc && params.externalId && params.email) {
    rc = await store.getOrCreateReferralCodeForSession({
      ownerUserId: params.userId ?? null,
      ownerEmail: params.email,
      ownerStripeCustomerId: null,
      sourceStripeSessionId: params.externalId,
      sourcePaymentIntentId: null,
      sourcePlan: params.entitlement.plan,
      friendDiscountCents: REFERRAL_FRIEND_DISCOUNT_CENTS,
      referrerRewardCents: REFERRAL_REWARD_CENTS,
      maxRedemptions: REFERRAL_MAX_REDEMPTIONS[params.entitlement.plan],
      nowMs: Date.now(),
    });
  }

  if (!rc || rc.revokedAt !== null) {
    return { eligible: false, reason: 'no_active_pass' };
  }

  const redemptions = await store.listReferralRedemptionsForCode(rc.id);
  const safeAppUrl = params.appUrl.replace(/\/+$/, '');

  return {
    eligible: true,
    code: rc.code,
    shareUrl: `${safeAppUrl}/?ref=${rc.code}`,
    sourcePlan: rc.sourcePlan,
    friendDiscountCents: rc.friendDiscountCents,
    referrerRewardCents: rc.referrerRewardCents,
    maxRedemptions: rc.maxRedemptions,
    redemptionsCount: rc.redemptionsCount,
    remainingUses: Math.max(0, rc.maxRedemptions - rc.redemptionsCount),
    refundedCentsTotal: rc.refundedCentsTotal,
    maxCashbackCents: rc.maxRedemptions * rc.referrerRewardCents,
    redemptions: redemptions.map((r) => ({
      id: r.id,
      maskedEmail: maskEmailForReferralDisplay(r.referredEmail),
      referredPlan: r.referredPlan,
      rewardCents: r.rewardCents,
      rewardStatus: r.rewardStatus,
      createdAt: r.createdAt,
      refundedAt: r.refundedAt,
    })),
  };
}
