import 'server-only';
import type Stripe from 'stripe';
import {
  buildEntitlementCookieAttributes,
  signTypedToken,
  TEAM15_DURATION_MS,
  tokenExpMsForPlan,
} from '@/lib/auth/signing';
import {
  type CheckoutPlanId,
  durationMsForOneTimePlan,
  getSubscriptionPeriodEndMs,
  hasNonReferralRefundOnCharge,
  isStripeSessionRefundedOrDisputed,
} from '@/lib/billing/stripe';
import { getBackendStore } from '@/server/repositories';
import type { BackendStore } from '@/server/repositories/types';
import {
  ensureBuyerReferralCode,
  processReferralRewardForSession,
} from '@/server/services/referralService';
import type { EntitlementPlan, SignedEntitlementPayload } from '@/types/exam';

const CLIENT_VERIFY_MAX_AGE_MS = 30 * 60 * 1000;

export interface ProvisionedCheckoutResult {
  isPro: boolean;
  plan?: EntitlementPlan;
  expiresAt?: number;
  teamId?: string;
  referralCode?: string;
  cookieToken?: string;
  cookieAttrs?: ReturnType<typeof buildEntitlementCookieAttributes>;
}

export async function provisionStripeCheckoutSession(params: {
  session: Stripe.Checkout.Session;
  stripe: Stripe;
  authenticatedUserId?: string | null;
  forClientRedirect?: boolean;
  store?: BackendStore;
  nowMs?: number;
}): Promise<ProvisionedCheckoutResult> {
  const {
    session,
    stripe,
    authenticatedUserId = null,
    forClientRedirect = false,
    nowMs = Date.now(),
  } = params;

  if (session.status !== 'complete') {
    return { isPro: false };
  }

  const metaPlan = session.metadata?.plan;
  const isWeekly =
    session.mode === 'subscription' || metaPlan === 'weekly';

  let plan: EntitlementPlan;
  let expiresAt: number | null = null;
  let subscriptionId: string | undefined;

  if (isWeekly) {
    plan = 'weekly';
    let subscription: Stripe.Subscription | null = null;
    if (session.subscription && typeof session.subscription !== 'string') {
      subscription = session.subscription;
    } else if (typeof session.subscription === 'string') {
      subscription = await stripe.subscriptions.retrieve(session.subscription);
    }

    if (
      !subscription ||
      (subscription.status !== 'active' && subscription.status !== 'trialing')
    ) {
      return { isPro: false };
    }
    subscriptionId = subscription.id;
    expiresAt = getSubscriptionPeriodEndMs(subscription);
  } else {
    if (session.payment_status !== 'paid') {
      return { isPro: false };
    }
    if (await isStripeSessionRefundedOrDisputed(session, stripe)) {
      return { isPro: false };
    }
    const oneTimePlan: CheckoutPlanId =
      metaPlan === 'cram14' || metaPlan === 'team15' ? metaPlan : 'pass90';
    plan = oneTimePlan;
    expiresAt =
      session.created * 1000 + durationMsForOneTimePlan(oneTimePlan);
  }

  if (!expiresAt || nowMs > expiresAt) {
    return { isPro: false };
  }

  const stripeCustomerId =
    typeof session.customer === 'string'
      ? session.customer
      : session.customer?.id ?? null;

  const customerEmail =
    session.customer_details?.email?.trim().toLowerCase() ??
    session.customer_email?.trim().toLowerCase() ??
    null;

  let store: BackendStore | null = params.store ?? null;
  if (!store) {
    try {
      store = getBackendStore();
    } catch {
      store = null;
    }
  }

  let resolvedUserId = authenticatedUserId;
  let teamId: string | null = null;
  let existingTeam = null;
  let isAuthenticatedOwner = false;
  let referralCode: string | undefined;

  if (store) {
    const existingEnt = await store.getEntitlementByExternalId(
      'stripe',
      session.id,
    );
    if (existingEnt && existingEnt.revokedAt !== null) {
      return { isPro: false };
    }

    if (plan === 'team15') {
      existingTeam = await store.getTeamByStripeSessionId(session.id);
      if (existingTeam && existingTeam.revokedAt !== null) {
        return { isPro: false };
      }
    }

    if (
      existingEnt?.userId &&
      authenticatedUserId &&
      existingEnt.userId !== authenticatedUserId
    ) {
      return { isPro: false };
    }

    isAuthenticatedOwner = Boolean(
      authenticatedUserId &&
        existingEnt?.userId &&
        existingEnt.userId === authenticatedUserId,
    );
  }

  if (
    forClientRedirect &&
    !isAuthenticatedOwner &&
    nowMs - session.created * 1000 > CLIENT_VERIFY_MAX_AGE_MS
  ) {
    return { isPro: false };
  }

  if (store) {
    if (!resolvedUserId && customerEmail) {
      const user = await store.upsertUserByEmail(customerEmail);
      resolvedUserId = user.id;
    }

    if (plan === 'team15') {
      if (existingTeam) {
        teamId = existingTeam.id;
      } else {
        const ownerEmail =
          customerEmail ?? `team-owner-${session.id.slice(-8)}@cert608.com`;
        const { team } = await store.createTeamWithOwner({
          name:
            session.metadata?.teamName?.trim() ||
            `${ownerEmail.split('@')[0]}'s Shop Team`,
          ownerUserId: resolvedUserId,
          ownerEmail,
          seatLimit: 15,
          stripeSessionId: session.id,
          expiresAt: session.created * 1000 + TEAM15_DURATION_MS,
          nowMs,
        });
        teamId = team.id;
      }
    }

    await store.upsertEntitlement({
      userId: resolvedUserId,
      email: customerEmail,
      plan,
      provider: 'stripe',
      externalId: session.id,
      stripeCustomerId,
      subscriptionId: subscriptionId ?? null,
      teamId,
      startsAt: session.created * 1000,
      expiresAt,
    });

    try {
      const createdCode = await ensureBuyerReferralCode({
        session,
        store,
        userId: resolvedUserId,
        email: customerEmail,
        stripeCustomerId,
        plan,
        nowMs,
      });
      referralCode = createdCode?.code;

      await processReferralRewardForSession({
        session,
        stripe,
        store,
        referredUserId: resolvedUserId,
        referredEmail: customerEmail,
        referredStripeCustomerId: stripeCustomerId,
        plan,
        nowMs,
      });
    } catch (referralErr) {
      console.error('Referral processing error (non-blocking):', referralErr);
    }
  }

  const secret = process.env.ENTITLEMENT_SIGNING_SECRET?.trim();
  let cookieToken: string | undefined;
  let cookieAttrs: ReturnType<typeof buildEntitlementCookieAttributes> | undefined;

  if (secret) {
    const payload: SignedEntitlementPayload = {
      typ: 'ent',
      v: 1,
      isPro: true,
      plan,
      expiresAt,
      provider: 'stripe',
      externalId: session.id,
      userId: resolvedUserId ?? undefined,
      teamId: teamId ?? undefined,
      stripeCustomerId: stripeCustomerId ?? undefined,
      subscriptionId,
      checkedAt: nowMs,
      exp: tokenExpMsForPlan(plan, expiresAt),
    };
    cookieToken = signTypedToken(payload, secret);
    cookieAttrs = buildEntitlementCookieAttributes(
      plan,
      expiresAt,
      nowMs,
      process.env.NODE_ENV === 'production',
    );
  }

  return {
    isPro: true,
    plan,
    expiresAt,
    teamId: teamId ?? undefined,
    referralCode,
    cookieToken,
    cookieAttrs,
  };
}

async function revokeCheckoutByPaymentIntent(params: {
  paymentIntentId: string;
  reason: string;
  stripe: Stripe;
  store: BackendStore;
  nowMs: number;
}) {
  const { paymentIntentId, reason, stripe, store, nowMs } = params;
  const sessions = await stripe.checkout.sessions.list({
    payment_intent: paymentIntentId,
    limit: 5,
  });
  for (const s of sessions.data) {
    await store.revokeEntitlementsByExternalOrSub({
      externalId: s.id,
      reason,
      nowMs,
    });
    await store.revokeTeamByStripeSessionId(s.id, reason, nowMs);
    await store.revokeReferralCodeBySourceSession(s.id, nowMs);
  }
}

export async function handleStripeWebhookEvent(params: {
  event: Stripe.Event;
  stripe: Stripe;
  store?: BackendStore;
  nowMs?: number;
}): Promise<{ processed: boolean; duplicate?: boolean }> {
  const { event, stripe, nowMs = Date.now() } = params;
  const store = params.store ?? getBackendStore();

  const isFirst = await store.recordWebhookEventOnce({
    provider: 'stripe',
    externalEventId: event.id,
    eventType: event.type,
    nowMs,
  });

  if (!isFirst) {
    return { processed: true, duplicate: true };
  }

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session;
      await provisionStripeCheckoutSession({
        session,
        stripe,
        store,
        nowMs,
      });
      break;
    }
    case 'customer.subscription.deleted': {
      const sub = event.data.object as Stripe.Subscription;
      await store.revokeEntitlementsByExternalOrSub({
        subscriptionId: sub.id,
        reason: 'subscription_deleted',
        nowMs,
      });
      break;
    }
    case 'charge.refunded': {
      const charge = event.data.object as Stripe.Charge;
      const paymentIntentId =
        typeof charge.payment_intent === 'string'
          ? charge.payment_intent
          : charge.payment_intent?.id;
      if (paymentIntentId && (await hasNonReferralRefundOnCharge(charge, stripe))) {
        await revokeCheckoutByPaymentIntent({
          paymentIntentId,
          reason: 'stripe_refund',
          stripe,
          store,
          nowMs,
        });
      }
      break;
    }
    case 'charge.dispute.created': {
      const dispute = event.data.object as Stripe.Dispute;
      const paymentIntentId =
        typeof dispute.payment_intent === 'string'
          ? dispute.payment_intent
          : dispute.payment_intent?.id;
      if (paymentIntentId) {
        await revokeCheckoutByPaymentIntent({
          paymentIntentId,
          reason: 'stripe_dispute',
          stripe,
          store,
          nowMs,
        });
      }
      break;
    }
    default:
      break;
  }

  return { processed: true };
}
