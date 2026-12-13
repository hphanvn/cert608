import { NextResponse } from 'next/server';
import {
  buildEntitlementCookieAttributes,
  DEV_DURATION_MS,
  ENTITLEMENT_COOKIE_NAME,
  signTypedToken,
  tokenExpMsForPlan,
} from '@/lib/auth/signing';
import type { SignedEntitlementPayload } from '@/types/exam';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function isDevUnlockEnabled(): boolean {
  return (
    process.env.NODE_ENV !== 'production' &&
    process.env.NEXT_PUBLIC_ENABLE_DEMO_UNLOCK === 'true'
  );
}

export async function POST() {
  if (!isDevUnlockEnabled()) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }

  const secret = process.env.ENTITLEMENT_SIGNING_SECRET;
  if (!secret) {
    return NextResponse.json({ error: 'billing_unavailable' }, { status: 503 });
  }

  const nowMs = Date.now();
  const expiresAt = nowMs + DEV_DURATION_MS;
  const payload: SignedEntitlementPayload = {
    typ: 'ent',
    v: 1,
    isPro: true,
    plan: 'dev',
    expiresAt,
    checkedAt: nowMs,
    exp: tokenExpMsForPlan('dev', expiresAt),
  };

  const token = signTypedToken(payload, secret);
  const cookieAttrs = buildEntitlementCookieAttributes(
    'dev',
    expiresAt,
    nowMs,
    false,
  );

  const res = NextResponse.json({ isPro: true, plan: 'dev', expiresAt });
  res.cookies.set(cookieAttrs.name, token, cookieAttrs);
  return res;
}

export async function DELETE() {
  if (!isDevUnlockEnabled()) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }

  const res = NextResponse.json({ isPro: false });
  res.cookies.set(ENTITLEMENT_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: false,
    path: '/',
    maxAge: 0,
  });
  return res;
}
