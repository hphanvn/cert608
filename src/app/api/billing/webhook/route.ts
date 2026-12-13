import { NextResponse } from 'next/server';
import { getStripe } from '@/lib/billing/stripe';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Note on stateless architecture:
 * Cert608 uses signed HttpOnly cookies without a database, so this webhook cannot
 * directly revoke an active browser cookie. Subscription cancellations or payment
 * failures are enforced via the 24-hour Stripe re-check in GET /api/billing/entitlement.
 */
export async function POST(req: Request) {
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !webhookSecret) {
    return NextResponse.json({ error: 'billing_unavailable' }, { status: 503 });
  }

  const signature = req.headers.get('stripe-signature');
  if (!signature) {
    return NextResponse.json({ error: 'missing_signature' }, { status: 400 });
  }

  const rawBody = await req.text();

  try {
    const event = stripe.webhooks.constructEvent(
      rawBody,
      signature,
      webhookSecret,
    );

    switch (event.type) {
      case 'checkout.session.completed':
      case 'customer.subscription.deleted':
      case 'invoice.payment_failed':
        console.info(`[Cert608 Webhook] ${event.type} (${event.id})`);
        break;
      default:
        break;
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error('Stripe webhook signature verification failed:', err);
    return NextResponse.json({ error: 'invalid_signature' }, { status: 400 });
  }
}
