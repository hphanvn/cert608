import { describe, expect, it } from 'vitest';
import {
  buildStripeCheckoutSessionParams,
  CheckoutBodySchema,
  sanitizeRefCode,
} from '@/lib/billing/checkoutParams';

describe('checkoutParams', () => {
  it('sanitizes valid referral codes and rejects unsafe characters', () => {
    expect(sanitizeRefCode('noe20')).toBe('noe20');
    expect(sanitizeRefCode('school_spring-2027')).toBe('school_spring-2027');
    expect(sanitizeRefCode('  johnstone_tx  ')).toBe('johnstone_tx');
    expect(sanitizeRefCode('bad/path?x=1')).toBeUndefined();
    expect(sanitizeRefCode('<script>')).toBeUndefined();
    expect(sanitizeRefCode('a'.repeat(41))).toBeUndefined();
    expect(sanitizeRefCode('')).toBeUndefined();
  });

  it('validates checkout body schema with allowlisted returnPath and ref', () => {
    const valid = CheckoutBodySchema.safeParse({
      plan: 'team15',
      teamName: 'Metro HVAC College',
      ref: 'hvac_school_1',
      returnPath: '/schools',
    });
    expect(valid.success).toBe(true);

    const badReturn = CheckoutBodySchema.safeParse({
      plan: 'pass90',
      returnPath: 'https://evil.example.com',
    });
    expect(badReturn.success).toBe(false);

    const badRef = CheckoutBodySchema.safeParse({
      plan: 'cram14',
      ref: '../admin',
    });
    expect(badRef.success).toBe(false);
  });

  it('builds Stripe Checkout params with allow_promotion_codes, ref metadata, and safe cancel_url', () => {
    const sessionParams = buildStripeCheckoutSessionParams({
      plan: 'team15',
      priceId: 'price_team15_live',
      appUrl: 'https://www.cert608.com/',
      teamName: 'Dallas Maintenance Group',
      ref: 'multifamily_tx',
      returnPath: '/schools',
      prefillEmail: 'director@example.com',
    });

    expect(sessionParams.mode).toBe('payment');
    expect(sessionParams.allow_promotion_codes).toBe(true);
    expect(sessionParams.customer_creation).toBe('always');
    expect(sessionParams.customer_email).toBe('director@example.com');
    expect(sessionParams.metadata).toEqual({
      plan: 'team15',
      teamName: 'Dallas Maintenance Group',
      ref: 'multifamily_tx',
    });
    expect(sessionParams.success_url).toBe(
      'https://www.cert608.com/checkout/success?session_id={CHECKOUT_SESSION_ID}',
    );
    expect(sessionParams.cancel_url).toBe('https://www.cert608.com/schools');
  });

  it('defaults cancel_url to /pricing and strips invalid ref values', () => {
    const sessionParams = buildStripeCheckoutSessionParams({
      plan: 'cram14',
      priceId: 'price_cram14_live',
      appUrl: 'https://www.cert608.com',
      ref: 'invalid space!',
    });

    expect(sessionParams.allow_promotion_codes).toBe(true);
    expect(sessionParams.metadata).toEqual({ plan: 'cram14' });
    expect(sessionParams.cancel_url).toBe('https://www.cert608.com/pricing');
  });
});
