import { NextResponse } from 'next/server';
import {
  buildEntitlementCookieAttributes,
  ENTITLEMENT_COOKIE_NAME,
  signTypedToken,
  tokenExpMsForPlan,
} from '@/lib/auth/signing';
import { getStripe, getSubscriptionPeriodEndMs } from '@/lib/billing/stripe';
import {
  extractCookieFromRequest,
  resolveEffectiveEntitlement,
} from '@/server/services/authService';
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

export async function GET(req: Request) {
  const { entitlement, cookiePayload } = await resolveEffectiveEntitlement(req);

  // If authenticated DB entitlement or non-weekly cookie, return directly.
  if (!cookiePayload) {
    const res = NextResponse.json(entitlement, {
      headers: { 'Cache-Control': 'private, no-store' },
    });
    if (
      !entitlement.isPro &&
      extractCookieFromRequest(req, ENTITLEMENT_COOKIE_NAME)
    ) {
      clearEntitlementCookie(res);
    }
    return res;
  }

  const nowMs = Date.now();
  const isProd = process.env.NODE_ENV === 'production';

  if (cookiePayload.plan !== 'weekly') {
    if (nowMs > cookiePayload.expiresAt) {
      const res = NextResponse.json({ isPro: false });
      clearEntitlementCookie(res);
      return res;
    }
    return NextResponse.json(entitlement, {
      headers: { 'Cache-Control': 'private, no-store' },
    });
  }

  // Legacy grandfathered weekly plan: re-check subscription with Stripe every 24h
  const needsRecheck =
    nowMs - cookiePayload.checkedAt > RECHECK_INTERVAL_MS ||
    nowMs > cookiePayload.expiresAt;

  if (!needsRecheck) {
    return NextResponse.json(entitlement, {
      headers: { 'Cache-Control': 'private, no-store' },
    });
  }

  const secret = process.env.ENTITLEMENT_SIGNING_SECRET;
  const stripe = getStripe();
  if (stripe && secret && cookiePayload.subscriptionId) {
    try {
      const sub = await stripe.subscriptions.retrieve(
        cookiePayload.subscriptionId,
      );
      const periodEndMs = getSubscriptionPeriodEndMs(sub);

      if (
        (sub.status === 'active' || sub.status === 'trialing') &&
        periodEndMs &&
        periodEndMs > nowMs
      ) {
        const refreshedPayload: SignedEntitlementPayload = {
          ...cookiePayload,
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

  if (nowMs <= cookiePayload.expiresAt) {
    return NextResponse.json({
      isPro: true,
      plan: 'weekly',
      expiresAt: cookiePayload.expiresAt,
    });
  }

  return NextResponse.json({ isPro: false });
}
