import { NextResponse } from 'next/server';
import type Stripe from 'stripe';
import { z } from 'zod';
import {
  buildEntitlementCookieAttributes,
  PASS90_DURATION_MS,
  signTypedToken,
  tokenExpMsForPlan,
} from '@/lib/auth/signing';
import { getStripe, getSubscriptionPeriodEndMs } from '@/lib/billing/stripe';
import type { SignedEntitlementPayload } from '@/types/exam';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const VerifyBodySchema = z.object({
  sessionId: z.string().trim().min(1),
});

export async function POST(req: Request) {
  const stripe = getStripe();
  const secret = process.env.ENTITLEMENT_SIGNING_SECRET;
  if (!stripe || !secret) {
    return NextResponse.json({ error: 'billing_unavailable' }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 });
  }

  const parsed = VerifyBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_session' }, { status: 400 });
  }

  try {
    const session = await stripe.checkout.sessions.retrieve(parsed.data.sessionId, {
      expand: ['subscription'],
    });

    if (session.status !== 'complete') {
      return NextResponse.json({ isPro: false });
    }

    const nowMs = Date.now();
    const isWeekly =
      session.mode === 'subscription' || session.metadata?.plan === 'weekly';
    const plan: 'pass90' | 'weekly' = isWeekly ? 'weekly' : 'pass90';

    let expiresAt: number | null = null;
    let subscriptionId: string | undefined;

    if (plan === 'pass90') {
      if (session.payment_status !== 'paid') {
        return NextResponse.json({ isPro: false });
      }
      expiresAt = session.created * 1000 + PASS90_DURATION_MS;
    } else {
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
        return NextResponse.json({ isPro: false });
      }

      subscriptionId = subscription.id;
      expiresAt = getSubscriptionPeriodEndMs(subscription);
    }

    if (!expiresAt || nowMs > expiresAt) {
      return NextResponse.json({ isPro: false });
    }

    const stripeCustomerId =
      typeof session.customer === 'string'
        ? session.customer
        : session.customer?.id;

    const payload: SignedEntitlementPayload = {
      typ: 'ent',
      v: 1,
      isPro: true,
      plan,
      expiresAt,
      stripeCustomerId,
      subscriptionId,
      checkedAt: nowMs,
      exp: tokenExpMsForPlan(plan, expiresAt),
    };

    const token = signTypedToken(payload, secret);
    const cookieAttrs = buildEntitlementCookieAttributes(
      plan,
      expiresAt,
      nowMs,
      process.env.NODE_ENV === 'production',
    );

    const res = NextResponse.json({ isPro: true, plan, expiresAt });
    res.cookies.set(cookieAttrs.name, token, cookieAttrs);
    return res;
  } catch (err) {
    console.error('Stripe session verification failed:', err);
    return NextResponse.json(
      { error: 'verification_failed' },
      { status: 500 },
    );
  }
}
