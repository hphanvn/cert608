import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAppUrl, getPlanPriceId, getStripe } from '@/lib/billing/stripe';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CheckoutBodySchema = z.object({
  plan: z.enum(['pass90', 'weekly']),
});

export async function POST(req: Request) {
  const stripe = getStripe();
  if (!stripe) {
    return NextResponse.json({ error: 'billing_unavailable' }, { status: 503 });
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

  const { plan } = parsed.data;
  const priceId = getPlanPriceId(plan);
  if (!priceId) {
    return NextResponse.json({ error: 'billing_unavailable' }, { status: 503 });
  }

  const appUrl = getAppUrl(req);

  try {
    const session = await stripe.checkout.sessions.create({
      mode: plan === 'pass90' ? 'payment' : 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      metadata: { plan },
      ...(plan === 'pass90'
        ? { customer_creation: 'always' as const }
        : { subscription_data: { metadata: { plan } } }),
      success_url: `${appUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/pricing`,
    });

    if (!session.url) {
      return NextResponse.json(
        { error: 'checkout_session_failed' },
        { status: 500 },
      );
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
