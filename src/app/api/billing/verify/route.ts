import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getStripe } from '@/lib/billing/stripe';
import { getBackendStore } from '@/server/repositories';
import { resolveRequestAuth } from '@/server/services/authService';
import { provisionStripeCheckoutSession } from '@/server/services/billingService';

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
    const session = await stripe.checkout.sessions.retrieve(
      parsed.data.sessionId,
      {
        expand: ['subscription'],
      },
    );

    let authUserId: string | null = null;
    try {
      const auth = await resolveRequestAuth(req, getBackendStore());
      authUserId = auth?.user.id ?? null;
    } catch {
      authUserId = null;
    }

    const result = await provisionStripeCheckoutSession({
      session,
      stripe,
      authenticatedUserId: authUserId,
    });

    if (!result.isPro) {
      return NextResponse.json({ isPro: false });
    }

    const res = NextResponse.json({
      isPro: true,
      plan: result.plan,
      expiresAt: result.expiresAt,
      provider: 'stripe',
      teamId: result.teamId,
    });
    if (result.cookieToken && result.cookieAttrs) {
      res.cookies.set(result.cookieAttrs.name, result.cookieToken, result.cookieAttrs);
    }
    return res;
  } catch (err) {
    console.error('Stripe session verification failed:', err);
    return NextResponse.json(
      { error: 'verification_failed' },
      { status: 500 },
    );
  }
}
