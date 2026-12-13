import { describe, expect, it } from 'vitest';
import {
  constantTimeEqualHex,
  cookieMaxAgeSeconds,
  hashOtpCode,
  signTypedToken,
  tokenExpMsForPlan,
  verifyEntitlementToken,
  verifyOtpToken,
  WEEKLY_GRACE_WINDOW_MS,
} from '@/lib/auth/signing';
import type { SignedEntitlementPayload, SignedOtpPayload } from '@/types/exam';

const SECRET = 'test-signing-secret-with-plenty-of-entropy-123456';

describe('auth signing & typed tokens', () => {
  it('round-trips a valid entitlement token and preserves fields', () => {
    const now = 1_700_000_000_000;
    const expiresAt = now + 90 * 24 * 60 * 60 * 1000;
    const payload: SignedEntitlementPayload = {
      typ: 'ent',
      v: 1,
      isPro: true,
      plan: 'pass90',
      expiresAt,
      stripeCustomerId: 'cus_123',
      checkedAt: now,
      exp: tokenExpMsForPlan('pass90', expiresAt),
    };

    const token = signTypedToken(payload, SECRET);
    const verified = verifyEntitlementToken(token, SECRET, now + 1000, true);
    expect(verified).toEqual(payload);
  });

  it('rejects tampered payloads and malformed signatures without throwing', () => {
    const now = 1_700_000_000_000;
    const token = signTypedToken(
      {
        typ: 'ent',
        v: 1,
        isPro: true,
        plan: 'pass90',
        expiresAt: now + 60_000,
        checkedAt: now,
        exp: now + 60_000,
      },
      SECRET,
    );

    const [p, s] = token.split('.');
    const flipped = `${p}.x${s?.slice(1)}`;
    expect(verifyEntitlementToken(flipped, SECRET, now, true)).toBeNull();
    expect(verifyEntitlementToken(`${p}.short`, SECRET, now, true)).toBeNull();
    expect(verifyEntitlementToken('malformed-no-dot', SECRET, now, true)).toBeNull();
    expect(constantTimeEqualHex('abc', 'abcdef')).toBe(false);
    expect(constantTimeEqualHex('deadbeef', 'deadbeef')).toBe(true);
  });

  it('rejects expired tokens', () => {
    const now = 1_700_000_000_000;
    const token = signTypedToken(
      {
        typ: 'ent',
        v: 1,
        isPro: true,
        plan: 'pass90',
        expiresAt: now + 5000,
        checkedAt: now,
        exp: now + 5000,
      },
      SECRET,
    );
    expect(verifyEntitlementToken(token, SECRET, now + 10_000, true)).toBeNull();
  });

  it('prevents cross-type confusion between otp and ent tokens', () => {
    const now = 1_700_000_000_000;
    const exp = now + 600_000;
    const otpPayload: SignedOtpPayload = {
      typ: 'otp',
      v: 1,
      email: 'tech@example.com',
      exp,
      nonce: 'nonce-1',
      codeHash: hashOtpCode(SECRET, 'tech@example.com', '123456', exp, 'nonce-1'),
    };
    const otpToken = signTypedToken(otpPayload, SECRET);

    expect(verifyOtpToken(otpToken, SECRET, now + 1000)).toEqual(otpPayload);
    expect(verifyEntitlementToken(otpToken, SECRET, now + 1000, false)).toBeNull();

    const entToken = signTypedToken(
      {
        typ: 'ent',
        v: 1,
        isPro: true,
        plan: 'pass90',
        expiresAt: exp,
        checkedAt: now,
        exp,
      },
      SECRET,
    );
    expect(verifyOtpToken(entToken, SECRET, now + 1000)).toBeNull();
  });

  it('rejects plan: dev entitlement in production while allowing in dev', () => {
    const now = 1_700_000_000_000;
    const devToken = signTypedToken(
      {
        typ: 'ent',
        v: 1,
        isPro: true,
        plan: 'dev',
        expiresAt: now + 86_400_000,
        checkedAt: now,
        exp: now + 86_400_000,
      },
      SECRET,
    );

    expect(verifyEntitlementToken(devToken, SECRET, now + 1000, false)).not.toBeNull();
    expect(verifyEntitlementToken(devToken, SECRET, now + 1000, true)).toBeNull();
  });

  it('gives weekly cookies a 7-day renewal grace window past period end', () => {
    const now = 1_700_000_000_000;
    const periodEnd = now + 7 * 24 * 60 * 60 * 1000;
    expect(tokenExpMsForPlan('weekly', periodEnd)).toBe(
      periodEnd + WEEKLY_GRACE_WINDOW_MS,
    );
    expect(cookieMaxAgeSeconds('weekly', periodEnd, now)).toBe(14 * 24 * 60 * 60);
  });
});
