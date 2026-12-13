import type Stripe from 'stripe';
import { z } from 'zod';
import type { CheckoutPlanId } from '@/lib/billing/stripe';

export const REF_CODE_REGEX = /^[a-zA-Z0-9_-]{1,40}$/;

export const CheckoutBodySchema = z.object({
  plan: z.enum(['cram14', 'pass90', 'team15']),
  teamName: z.string().trim().max(80).optional(),
  ref: z.string().trim().regex(REF_CODE_REGEX).optional(),
  returnPath: z.enum(['/pricing', '/schools']).optional(),
});

export type CheckoutRequestBody = z.infer<typeof CheckoutBodySchema>;

export function sanitizeRefCode(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  return REF_CODE_REGEX.test(trimmed) ? trimmed : undefined;
}

/**
 * Builds deterministic Stripe Checkout Session creation parameters with
 * promotion codes enabled, optional cookieless referral metadata, and an
 * allowlisted cancel return path.
 */
export function buildStripeCheckoutSessionParams(params: {
  plan: CheckoutPlanId;
  priceId: string;
  appUrl: string;
  teamName?: string;
  ref?: string;
  returnPath?: '/pricing' | '/schools';
  prefillEmail?: string;
}): Stripe.Checkout.SessionCreateParams {
  const safeAppUrl = params.appUrl.replace(/\/+$/, '');
  const safeCancelPath = params.returnPath === '/schools' ? '/schools' : '/pricing';
  const safeRef = sanitizeRefCode(params.ref);
  const safeTeamName = params.teamName?.trim().slice(0, 80);

  return {
    mode: 'payment',
    line_items: [{ price: params.priceId, quantity: 1 }],
    allow_promotion_codes: true,
    customer_creation: 'always',
    ...(params.prefillEmail ? { customer_email: params.prefillEmail } : {}),
    metadata: {
      plan: params.plan,
      ...(safeTeamName ? { teamName: safeTeamName } : {}),
      ...(safeRef ? { ref: safeRef } : {}),
    },
    success_url: `${safeAppUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${safeAppUrl}${safeCancelPath}`,
  };
}
