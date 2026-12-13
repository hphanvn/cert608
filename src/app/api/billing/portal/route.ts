import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  ENTITLEMENT_COOKIE_NAME,
  verifyEntitlementToken,
} from '@/lib/auth/signing';
import { getAppUrl, getStripe } from '@/lib/billing/stripe';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const stripe = getStripe();
  const secret = process.env.ENTITLEMENT_SIGNING_SECRET;
  if (!stripe || !secret) {
    return NextResponse.json({ error: 'billing_unavailable' }, { status: 503 });
  }

  const cookieStore = await cookies();
  const rawToken = cookieStore.get(ENTITLEMENT_COOKIE_NAME)?.value;
  if (!rawToken) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const nowMs = Date.now();
  const payload = verifyEntitlementToken(
    rawToken,
    secret,
    nowMs,
    process.env.NODE_ENV === 'production',
  );
  if (!payload || nowMs > payload.expiresAt) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  if (!payload.stripeCustomerId) {
    return NextResponse.json({ error: 'no_customer' }, { status: 400 });
  }

  try {
    const portal = await stripe.billingPortal.sessions.create({
      customer: payload.stripeCustomerId,
      return_url: `${getAppUrl(req)}/pricing`,
    });
    return NextResponse.json({ portalUrl: portal.url });
  } catch (err) {
    console.error('Failed to create Billing Portal session:', err);
    return NextResponse.json(
      { error: 'portal_creation_failed' },
      { status: 500 },
    );
  }
}
