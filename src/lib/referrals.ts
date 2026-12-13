import { sanitizeRefCode } from '@/lib/billing/checkoutParams';

export const REFERRAL_FRIEND_DISCOUNT_CENTS = 500;
export const REFERRAL_REWARD_CENTS = 500;
export const REFERRAL_ELIGIBLE_FRIEND_PLAN = 'pass90' as const;

export const REFERRAL_MAX_REDEMPTIONS = {
  pass90: 4,
  cram14: 2,
} as const;

export const REF_STORAGE_KEY = 'cert608_ref_v1';
export const REF_SESSION_KEY = 'cert608_ref';
export const REF_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const CLASSMATE_CODE_REGEX = /^CLASS-[A-HJ-NP-Z2-9]{6}$/;
export const DEFAULT_STRIPE_REFERRAL_COUPON_ID = 'cert608_classmate_5off';

interface StoredAttributionPayload {
  code: string;
  capturedAt: number;
}

export function normalizeReferralCode(
  raw: string | null | undefined,
): string | null {
  if (!raw) return null;
  const normalized = raw.trim().toUpperCase();
  return CLASSMATE_CODE_REGEX.test(normalized) ? normalized : null;
}

export function isClassmateReferralCode(
  raw: string | null | undefined,
): boolean {
  return normalizeReferralCode(raw) !== null;
}

export function maskEmailForReferralDisplay(email: string): string {
  const trimmed = email.trim().toLowerCase();
  const atIdx = trimmed.indexOf('@');
  if (atIdx <= 0) return '***';
  const local = trimmed.slice(0, atIdx);
  const domain = trimmed.slice(atIdx + 1);
  return `${local[0]}***@${domain}`;
}

export function formatUsdFromCents(cents: number): string {
  const dollars = cents / 100;
  return Number.isInteger(dollars) ? `$${dollars}` : `$${dollars.toFixed(2)}`;
}

export function saveStoredAttributionRef(
  code: string,
  nowMs: number = Date.now(),
): void {
  const safe = sanitizeRefCode(code);
  if (!safe || typeof window === 'undefined') return;
  const normalized = normalizeReferralCode(safe) ?? safe;

  try {
    const payload: StoredAttributionPayload = {
      code: normalized,
      capturedAt: nowMs,
    };
    window.localStorage.setItem(REF_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private browsing errors
  }

  try {
    window.sessionStorage.setItem(REF_SESSION_KEY, normalized);
  } catch {
    // Ignore sessionStorage errors
  }
}

export function loadStoredAttributionRef(
  nowMs: number = Date.now(),
): string | null {
  if (typeof window === 'undefined') return null;

  try {
    const raw = window.localStorage.getItem(REF_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredAttributionPayload>;
      if (
        typeof parsed?.code === 'string' &&
        typeof parsed?.capturedAt === 'number' &&
        Number.isFinite(parsed.capturedAt)
      ) {
        if (nowMs - parsed.capturedAt <= REF_TTL_MS) {
          const safe = sanitizeRefCode(parsed.code);
          if (safe) {
            return normalizeReferralCode(safe) ?? safe;
          }
        }
        window.localStorage.removeItem(REF_STORAGE_KEY);
      }
    }
  } catch {
    // Fall back to sessionStorage
  }

  try {
    const sessionRaw = window.sessionStorage.getItem(REF_SESSION_KEY);
    const safe = sanitizeRefCode(sessionRaw);
    if (safe) {
      return normalizeReferralCode(safe) ?? safe;
    }
  } catch {
    // Ignore sessionStorage errors
  }

  return null;
}

export function clearStoredAttributionRef(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(REF_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  try {
    window.sessionStorage.removeItem(REF_SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
}
