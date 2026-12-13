import { NextResponse } from 'next/server';
import { getAppUrl, getStripe } from '@/lib/billing/stripe';
import { getBackendStore } from '@/server/repositories';
import { resolveEffectiveEntitlement } from '@/server/services/authService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const stripe = getStripe();
  const secret = process.env.ENTITLEMENT_SIGNING_SECRET;
  if (!stripe || !secret) {
    return NextResponse.json({ error: 'billing_unavailable' }, { status: 503 });
  }

  const { entitlement, user, cookiePayload } =
    await resolveEffectiveEntitlement(req);
  if (!entitlement.isPro) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  let stripeCustomerId = cookiePayload?.stripeCustomerId;
  if (!stripeCustomerId && user) {
    try {
      const ents = await getBackendStore().getActiveEntitlementsForUser(
        user.id,
        Date.now(),
      );
      stripeCustomerId =
        ents.find((e) => e.stripeCustomerId)?.stripeCustomerId ?? undefined;
    } catch {
      // Ignore store lookup failures
    }
  }

  if (!stripeCustomerId) {
    return NextResponse.json({ error: 'no_customer' }, { status: 400 });
  }

  try {
    const portal = await stripe.billingPortal.sessions.create({
      customer: stripeCustomerId,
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
