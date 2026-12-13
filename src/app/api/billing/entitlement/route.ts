import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  buildEntitlementCookieAttributes,
  ENTITLEMENT_COOKIE_NAME,
  signTypedToken,
  tokenExpMsForPlan,
  verifyEntitlementToken,
} from '@/lib/auth/signing';
import { getStripe, getSubscriptionPeriodEndMs } from '@/lib/billing/stripe';
import type { SignedEntitlementPayload } from '@/types/exam';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const RECHECK_INTERVAL_MS = 24 * 60 * 60 * 1000;

function clearEntitlementCookie(res: NextResponse) {
  res.cookies.set(ENTITLEMENT_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
}

export async function GET() {
  const secret = process.env.ENTITLEMENT_SIGNING_SECRET;
  if (!secret) {
    return NextResponse.json({ isPro: false });
  }

  const cookieStore = await cookies();
  const rawToken = cookieStore.get(ENTITLEMENT_COOKIE_NAME)?.value;
  if (!rawToken) {
    return NextResponse.json({ isPro: false });
  }

  const nowMs = Date.now();
  const isProd = process.env.NODE_ENV === 'production';
  const payload = verifyEntitlementToken(rawToken, secret, nowMs, isProd);
  if (!payload) {
    const res = NextResponse.json({ isPro: false });
    clearEntitlementCookie(res);
    return res;
  }

  if (payload.plan === 'pass90' || payload.plan === 'dev') {
    if (nowMs > payload.expiresAt) {
      const res = NextResponse.json({ isPro: false });
      clearEntitlementCookie(res);
      return res;
    }
    return NextResponse.json({
      isPro: true,
      plan: payload.plan,
      expiresAt: payload.expiresAt,
    });
  }

  // Weekly plan: re-check subscription with Stripe every 24h or once past expiresAt
  const needsRecheck =
    nowMs - payload.checkedAt > RECHECK_INTERVAL_MS || nowMs > payload.expiresAt;

  if (!needsRecheck) {
    return NextResponse.json({
      isPro: true,
      plan: 'weekly',
      expiresAt: payload.expiresAt,
    });
  }

  const stripe = getStripe();
  if (stripe && payload.subscriptionId) {
    try {
      const sub = await stripe.subscriptions.retrieve(payload.subscriptionId);
      const periodEndMs = getSubscriptionPeriodEndMs(sub);

      if (
        (sub.status === 'active' || sub.status === 'trialing') &&
        periodEndMs &&
        periodEndMs > nowMs
      ) {
        const refreshedPayload: SignedEntitlementPayload = {
          ...payload,
          expiresAt: periodEndMs,
          checkedAt: nowMs,
          exp: tokenExpMsForPlan('weekly', periodEndMs),
        };
        const refreshedToken = signTypedToken(refreshedPayload, secret);
        const cookieAttrs = buildEntitlementCookieAttributes(
          'weekly',
          periodEndMs,
          nowMs,
          isProd,
        );
        const res = NextResponse.json({
          isPro: true,
          plan: 'weekly',
          expiresAt: periodEndMs,
        });
        res.cookies.set(cookieAttrs.name, refreshedToken, cookieAttrs);
        return res;
      }

      const res = NextResponse.json({ isPro: false });
      clearEntitlementCookie(res);
      return res;
    } catch {
      // If Stripe is temporarily unreachable, trust only while still within paid period end.
    }
  }

  if (nowMs <= payload.expiresAt) {
    return NextResponse.json({
      isPro: true,
      plan: 'weekly',
      expiresAt: payload.expiresAt,
    });
  }

  return NextResponse.json({ isPro: false });
}
