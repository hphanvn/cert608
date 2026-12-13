import Stripe from 'stripe';
import { PASS90_DURATION_MS } from '@/lib/auth/signing';

export const STRIPE_API_VERSION: Stripe.LatestApiVersion = '2026-11-18.endive';

export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  return new Stripe(key, {
    apiVersion: STRIPE_API_VERSION,
  });
}

export function getPlanPriceId(plan: 'pass90' | 'weekly'): string | null {
  if (plan === 'pass90') {
    return process.env.STRIPE_PRICE_90DAY || null;
  }
  return process.env.STRIPE_PRICE_WEEKLY || null;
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
  plan: 'pass90' | 'weekly';
  expiresAt: number;
  stripeCustomerId: string;
  subscriptionId?: string;
}

export async function findValidPurchaseByEmail(
  stripe: Stripe,
  rawEmail: string,
  nowMs: number = Date.now(),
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
    });

    for (const session of sessions.data) {
      if (
        session.mode === 'payment' &&
        session.status === 'complete' &&
        session.payment_status === 'paid' &&
        (!session.metadata?.plan || session.metadata.plan === 'pass90')
      ) {
        const expiresAt = session.created * 1000 + PASS90_DURATION_MS;
        if (expiresAt > nowMs && (!best || expiresAt > best.expiresAt)) {
          best = {
            plan: 'pass90',
            expiresAt,
            stripeCustomerId: customer.id,
          };
        }
      }
    }
  }

  return best;
}
