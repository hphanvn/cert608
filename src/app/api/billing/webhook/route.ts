import { NextResponse } from 'next/server';
import type Stripe from 'stripe';
import { getStripe } from '@/lib/billing/stripe';
import { isAppError } from '@/server/http/errors';
import { handleStripeWebhookEvent } from '@/server/services/billingService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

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

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    console.error('Stripe webhook signature verification failed:', err);
    return NextResponse.json({ error: 'invalid_signature' }, { status: 400 });
  }

  try {
    await handleStripeWebhookEvent({ event, stripe });
    return NextResponse.json({ received: true });
  } catch (err) {
    console.error('Stripe webhook processing failed:', err);
    if (isAppError(err)) {
      return NextResponse.json({ error: err.code }, { status: err.status });
    }
    return NextResponse.json(
      { error: 'webhook_processing_failed' },
      { status: 500 },
    );
  }
}
