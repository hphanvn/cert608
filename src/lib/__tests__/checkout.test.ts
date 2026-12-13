import { describe, expect, it } from 'vitest';
import {
  LEGACY_WEEKLY_REFUND_TEXT,
  REFUND_POLICY_TEXT,
  REFUND_POLICY_TEXT_ES,
} from '@/data/regulatoryConstants';
import {
  buildStripeCheckoutSessionParams,
  CheckoutBodySchema,
  sanitizeRefCode,
} from '@/lib/billing/checkoutParams';

const BANNED_PUBLIC_TERMS = [
  'esco',
  'mainstream engineering',
  'skillcat',
  'rses',
  'official epa',
  'guaranteed pass',
] as const;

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

  it('builds Stripe Checkout params with allow_promotion_codes, ref metadata, submit disclosure, and safe cancel_url', () => {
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
    const submitMsg = (sessionParams.custom_text?.submit as { message: string } | undefined)?.message ?? '';
    expect(submitMsg).toContain('never auto-renews');
    expect(submitMsg).toContain('14 days if no seat codes have been redeemed');
    expect(submitMsg.length).toBeLessThanOrEqual(500);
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

  it('defaults cancel_url to /pricing, strips invalid ref values, and enforces non-refundable submit text on individual passes', () => {
    for (const plan of ['cram14', 'pass90'] as const) {
      const sessionParams = buildStripeCheckoutSessionParams({
        plan,
        priceId: `price_${plan}_live`,
        appUrl: 'https://www.cert608.com',
        ref: 'invalid space!',
      });

      expect(sessionParams.allow_promotion_codes).toBe(true);
      expect(sessionParams.metadata).toEqual({ plan });
      expect(sessionParams.cancel_url).toBe('https://www.cert608.com/pricing');

      const submitMsg = (sessionParams.custom_text?.submit as { message: string } | undefined)?.message ?? '';
      expect(submitMsg).toContain('never auto-renews');
      expect(submitMsg).toContain('non-refundable once unlocked');
      expect(submitMsg).toContain('within 7 days');
      expect(submitMsg.toLowerCase()).not.toContain('full refund if requested');
      expect(submitMsg.length).toBeLessThanOrEqual(500);
    }
  });
});

describe('refund policy copy & compliance', () => {
  it('closes the 7-day free-cram loophole while preserving billing/tech protection and Team Pass rules', () => {
    expect(REFUND_POLICY_TEXT).toContain('non-refundable');
    expect(REFUND_POLICY_TEXT).toContain('duplicate charges');
    expect(REFUND_POLICY_TEXT).toContain('billing errors');
    expect(REFUND_POLICY_TEXT).toContain('14 days if no seat codes have been redeemed');
    expect(REFUND_POLICY_TEXT).toContain('applicable law');
    expect(REFUND_POLICY_TEXT.toLowerCase()).not.toContain(
      'full refund if requested by email within 7 days',
    );
    expect(REFUND_POLICY_TEXT).not.toContain('Legacy Weekly');

    expect(REFUND_POLICY_TEXT_ES).toContain('no son reembolsables');
    expect(REFUND_POLICY_TEXT_ES).toContain('ley aplicable');
    expect(REFUND_POLICY_TEXT_ES).toContain('14 días');

    expect(LEGACY_WEEKLY_REFUND_TEXT).toContain('Legacy Weekly Cram Pass');
    expect(LEGACY_WEEKLY_REFUND_TEXT).toContain('partial weeks are not refunded');

    const combined = `${REFUND_POLICY_TEXT}\n${REFUND_POLICY_TEXT_ES}\n${LEGACY_WEEKLY_REFUND_TEXT}`.toLowerCase();
    for (const banned of BANNED_PUBLIC_TERMS) {
      expect(combined.includes(banned)).toBe(false);
    }
  });

  it('applies referral coupon discounts on pass90 and omits allow_promotion_codes', () => {
    const sessionParams = buildStripeCheckoutSessionParams({
      plan: 'pass90',
      priceId: 'price_pass90_live',
      appUrl: 'https://www.cert608.com',
      ref: 'CLASS-ABC234',
      referralCouponId: 'cert608_classmate_5off',
      appliedReferralCode: 'CLASS-ABC234',
    });

    expect(sessionParams.discounts).toEqual([{ coupon: 'cert608_classmate_5off' }]);
    expect(sessionParams.allow_promotion_codes).toBeUndefined();
    expect(sessionParams.metadata).toEqual({
      plan: 'pass90',
      ref: 'CLASS-ABC234',
      referralCode: 'CLASS-ABC234',
    });
  });
});
