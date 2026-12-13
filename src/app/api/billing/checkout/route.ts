import { NextResponse } from 'next/server';
import { utcDayString } from '@/lib/analytics/events';
import {
  buildStripeCheckoutSessionParams,
  CheckoutBodySchema,
} from '@/lib/billing/checkoutParams';
import { checkRateLimit, getClientIp } from '@/lib/billing/rateLimit';
import { getAppUrl, getPlanPriceId, getStripe } from '@/lib/billing/stripe';
import { isClassmateReferralCode } from '@/lib/referrals';
import { getBackendStore } from '@/server/repositories';
import { resolveRequestAuth } from '@/server/services/authService';
import {
  ensureReferralCouponId,
  validateReferralCodeForUser,
} from '@/server/services/referralService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const stripe = getStripe();
  if (!stripe) {
    return NextResponse.json({ error: 'billing_unavailable' }, { status: 503 });
  }

  try {
    const ip = getClientIp(req);
    const rl = await checkRateLimit({
      key: `billing:checkout:ip:${ip}`,
      limit: 30,
      windowSeconds: 3600,
    });
    if ((rl.configured || process.env.NODE_ENV !== 'production') && !rl.allowed) {
      return NextResponse.json(
        { error: 'rate_limited', message: 'Too many checkout attempts. Try again later.' },
        { status: 429 },
      );
    }
  } catch {
    // Rate limiter failure must not block checkout
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 });
  }

  const parsed = CheckoutBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_plan' }, { status: 400 });
  }

  const { plan, teamName, ref, returnPath } = parsed.data;
  const priceId = getPlanPriceId(plan);
  if (!priceId) {
    return NextResponse.json({ error: 'billing_unavailable' }, { status: 503 });
  }

  let prefillEmail: string | undefined;
  let authUserId: string | null = null;
  let store = null;
  try {
    store = getBackendStore();
    const auth = await resolveRequestAuth(req, store);
    prefillEmail = auth?.user.email;
    authUserId = auth?.user.id ?? null;
  } catch {
    // Guest checkout remains supported without DB or auth
  }

  let referralCouponId: string | undefined;
  let appliedReferralCode: string | undefined;
  if (plan === 'pass90' && ref && isClassmateReferralCode(ref) && store) {
    try {
      const validation = await validateReferralCodeForUser({
        code: ref,
        buyerEmail: prefillEmail ?? null,
        buyerUserId: authUserId,
        store,
      });
      if (validation.valid && validation.code) {
        referralCouponId = await ensureReferralCouponId(stripe);
        appliedReferralCode = validation.code;
      }
    } catch (err) {
      console.warn('Referral coupon lookup failed (falling back to standard checkout):', err);
      referralCouponId = undefined;
      appliedReferralCode = undefined;
    }
  }

  const appUrl = getAppUrl(req);

  try {
    const session = await stripe.checkout.sessions.create(
      buildStripeCheckoutSessionParams({
        plan,
        priceId,
        appUrl,
        teamName,
        ref,
        returnPath,
        prefillEmail,
        referralCouponId,
        appliedReferralCode,
      }),
    );

    if (!session.url) {
      return NextResponse.json(
        { error: 'checkout_session_failed' },
        { status: 500 },
      );
    }

    try {
      const nowMs = Date.now();
      await getBackendStore().incrementFunnelMetric(
        'checkout_started',
        utcDayString(nowMs),
        nowMs,
      );
    } catch {
      // Analytics failure must never block checkout
    }

    return NextResponse.json({ checkoutUrl: session.url });
  } catch (err) {
    console.error('Stripe checkout creation failed:', err);
    return NextResponse.json(
      { error: 'checkout_session_failed' },
      { status: 500 },
    );
  }
}
