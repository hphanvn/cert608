import Stripe from 'stripe';
import {
  CRAM14_DURATION_MS,
  PASS90_DURATION_MS,
  TEAM15_DURATION_MS,
} from '@/lib/auth/signing';

export const STRIPE_API_VERSION: Stripe.LatestApiVersion = '2026-11-18.endive';

export type CheckoutPlanId = 'cram14' | 'pass90' | 'team15';

export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  return new Stripe(key, {
    apiVersion: STRIPE_API_VERSION,
  });
}

export function getPlanPriceId(plan: CheckoutPlanId): string | null {
  if (plan === 'cram14') {
    return process.env.STRIPE_PRICE_CRAM14 || null;
  }
  if (plan === 'team15') {
    return process.env.STRIPE_PRICE_TEAM15 || null;
  }
  return process.env.STRIPE_PRICE_90DAY || null;
}

export function durationMsForOneTimePlan(plan: CheckoutPlanId): number {
  if (plan === 'cram14') return CRAM14_DURATION_MS;
  if (plan === 'team15') return TEAM15_DURATION_MS;
  return PASS90_DURATION_MS;
}

export function getAppUrl(req?: Request): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  if (req) {
    try {
      return new URL(req.url).origin;
    } catch {
      // Fallback below
    }
  }
  return 'http://localhost:3000';
}

export function getSubscriptionPeriodEndMs(
  subscription: Stripe.Subscription,
): number | null {
  const firstItem = subscription.items?.data?.[0];
  if (!firstItem || typeof firstItem.current_period_end !== 'number') {
    return null;
  }
  return firstItem.current_period_end * 1000;
}

export interface ValidPurchaseRecord {
  plan: 'cram14' | 'pass90' | 'team15' | 'weekly';
  expiresAt: number;
  stripeCustomerId: string;
  sessionId?: string;
  subscriptionId?: string;
}

export async function hasNonReferralRefundOnCharge(
  charge: Stripe.Charge,
  stripe?: Stripe,
): Promise<boolean> {
  if (charge.disputed || charge.refunded) {
    return true;
  }

  if (
    !(typeof charge.amount_refunded === 'number' && charge.amount_refunded > 0)
  ) {
    return false;
  }

  let refunds = charge.refunds?.data ?? [];
  if (
    (refunds.length === 0 || charge.refunds?.has_more) &&
    charge.id &&
    typeof stripe?.refunds?.list === 'function'
  ) {
    try {
      const listed = await stripe.refunds.list({
        charge: charge.id,
        limit: 25,
      });
      refunds = listed.data;
    } catch {
      return true;
    }
  }

  const activeRefunds = refunds.filter(
    (r) => r.status !== 'failed' && r.status !== 'canceled',
  );
  if (activeRefunds.length === 0) {
    return true;
  }

  const allReferralCashback = activeRefunds.every(
    (r) => r.metadata?.type === 'classmate_referral_reward',
  );
  if (!allReferralCashback) {
    return true;
  }

  const referralRefundSum = activeRefunds.reduce(
    (sum, r) => sum + (typeof r.amount === 'number' ? r.amount : 0),
    0,
  );
  return referralRefundSum < charge.amount_refunded;
}

export async function isStripeSessionRefundedOrDisputed(
  session: Stripe.Checkout.Session,
  stripe?: Stripe,
): Promise<boolean> {
  if (!session.payment_intent) {
    return false;
  }

  let pi: Stripe.PaymentIntent | null = null;
  if (typeof session.payment_intent === 'string') {
    if (typeof stripe?.paymentIntents?.retrieve === 'function') {
      pi = await stripe.paymentIntents.retrieve(session.payment_intent, {
        expand: ['latest_charge'],
      });
    } else {
      return false;
    }
  } else {
    pi = session.payment_intent;
  }

  if (!pi) {
    return false;
  }

  if (pi.status === 'canceled') {
    return true;
  }

  let charge: Stripe.Charge | null = null;
  if (typeof pi.latest_charge === 'object' && pi.latest_charge !== null) {
    charge = pi.latest_charge;
  } else if (
    typeof pi.latest_charge === 'string' &&
    typeof stripe?.charges?.retrieve === 'function'
  ) {
    charge = await stripe.charges.retrieve(pi.latest_charge);
  }

  if (charge && (await hasNonReferralRefundOnCharge(charge, stripe))) {
    return true;
  }

  return false;
}

export async function findValidPurchaseByEmail(
  stripe: Stripe,
  rawEmail: string,
  nowMs: number = Date.now(),
  options?: {
    isSessionRevoked?: (sessionId: string) => Promise<boolean>;
  },
): Promise<ValidPurchaseRecord | null> {
  const trimmed = rawEmail.trim();
  const normalized = trimmed.toLowerCase();
  const candidates = [...new Set([trimmed, normalized])];

  const customerMap = new Map<string, Stripe.Customer>();
  for (const emailCandidate of candidates) {
    const res = await stripe.customers.list({ email: emailCandidate, limit: 10 });
    for (const c of res.data) {
      if (!c.deleted) {
        customerMap.set(c.id, c);
      }
    }
  }

  if (customerMap.size === 0) {
    return null;
  }

  let best: ValidPurchaseRecord | null = null;

  for (const customer of customerMap.values()) {
    const subs = await stripe.subscriptions.list({
      customer: customer.id,
      status: 'all',
      limit: 10,
    });

    for (const sub of subs.data) {
      if (sub.status === 'active' || sub.status === 'trialing') {
        const periodEndMs = getSubscriptionPeriodEndMs(sub);
        if (periodEndMs && periodEndMs > nowMs) {
          if (!best || periodEndMs > best.expiresAt) {
            best = {
              plan: 'weekly',
              expiresAt: periodEndMs,
              stripeCustomerId: customer.id,
              subscriptionId: sub.id,
            };
          }
        }
      }
    }

    const sessions = await stripe.checkout.sessions.list({
      customer: customer.id,
      limit: 15,
      expand: ['data.payment_intent.latest_charge'],
    });

    for (const session of sessions.data) {
      if (
        session.mode === 'payment' &&
        session.status === 'complete' &&
        session.payment_status === 'paid'
      ) {
        if (await isStripeSessionRefundedOrDisputed(session, stripe)) {
          continue;
        }
        if (
          options?.isSessionRevoked &&
          (await options.isSessionRevoked(session.id))
        ) {
          continue;
        }

        const metaPlan = session.metadata?.plan;
        const plan: CheckoutPlanId =
          metaPlan === 'cram14' || metaPlan === 'team15' ? metaPlan : 'pass90';
        const expiresAt = session.created * 1000 + durationMsForOneTimePlan(plan);
        if (expiresAt > nowMs && (!best || expiresAt > best.expiresAt)) {
          best = {
            plan,
            expiresAt,
            stripeCustomerId: customer.id,
            sessionId: session.id,
          };
        }
      }
    }
  }

  return best;
}
