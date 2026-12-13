import crypto from 'node:crypto';
import type {
  EntitlementPlan,
  SignedEntitlementPayload,
  SignedOtpPayload,
  SignedReportUnsubPayload,
} from '@/types/exam';

export const ENTITLEMENT_COOKIE_NAME = 'cert608_entitlement';
export const SESSION_COOKIE_NAME = 'cert608_session';
export const WEEKLY_GRACE_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
export const CRAM14_DURATION_MS = 14 * 24 * 60 * 60 * 1000;
export const PASS90_DURATION_MS = 90 * 24 * 60 * 60 * 1000;
export const TEAM15_DURATION_MS = 365 * 24 * 60 * 60 * 1000;
export const DEV_DURATION_MS = 24 * 60 * 60 * 1000;
export const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

export type SignedTokenBase =
  | SignedEntitlementPayload
  | SignedOtpPayload
  | SignedReportUnsubPayload;

function computeSignature(dataB64: string, secret: string): Buffer {
  return crypto.createHmac('sha256', secret).update(dataB64).digest();
}

export function constantTimeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function generateOpaqueToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

export function hashOpaqueToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function signTypedToken<T extends SignedTokenBase>(
  payload: T,
  secret: string,
): string {
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url',
  );
  const sigB64 = computeSignature(payloadB64, secret).toString('base64url');
  return `${payloadB64}.${sigB64}`;
}

export function verifyTypedToken<T extends SignedTokenBase>(
  token: string,
  expectedTyp: T['typ'],
  secret: string,
  nowMs: number = Date.now(),
): T | null {
  if (!token || !secret) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  let sigBuf: Buffer;
  try {
    sigBuf = Buffer.from(sigB64, 'base64url');
  } catch {
    return null;
  }

  const expectedSigBuf = computeSignature(payloadB64, secret);
  if (sigBuf.length !== expectedSigBuf.length) {
    return null;
  }
  if (!crypto.timingSafeEqual(sigBuf, expectedSigBuf)) {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8'),
    );
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return null;
  }

  const record = parsed as Record<string, unknown>;
  if (record.v !== 1 || record.typ !== expectedTyp) {
    return null;
  }
  if (typeof record.exp !== 'number' || !Number.isFinite(record.exp)) {
    return null;
  }
  if (nowMs > record.exp) {
    return null;
  }

  return record as unknown as T;
}

const VALID_PLANS = new Set<EntitlementPlan>([
  'cram14',
  'pass90',
  'team15',
  'weekly',
  'dev',
]);

export function verifyEntitlementToken(
  token: string,
  secret: string,
  nowMs: number = Date.now(),
  isProduction: boolean = process.env.NODE_ENV === 'production',
): SignedEntitlementPayload | null {
  const payload = verifyTypedToken<SignedEntitlementPayload>(
    token,
    'ent',
    secret,
    nowMs,
  );
  if (!payload || payload.isPro !== true) {
    return null;
  }
  if (!VALID_PLANS.has(payload.plan)) {
    return null;
  }
  if (
    typeof payload.expiresAt !== 'number' ||
    !Number.isFinite(payload.expiresAt)
  ) {
    return null;
  }
  if (isProduction && payload.plan === 'dev') {
    return null;
  }
  return payload;
}

export function verifyOtpToken(
  token: string,
  secret: string,
  nowMs: number = Date.now(),
): SignedOtpPayload | null {
  const payload = verifyTypedToken<SignedOtpPayload>(
    token,
    'otp',
    secret,
    nowMs,
  );
  if (
    !payload ||
    typeof payload.email !== 'string' ||
    typeof payload.nonce !== 'string' ||
    typeof payload.codeHash !== 'string'
  ) {
    return null;
  }
  return payload;
}

export function hashOtpCode(
  secret: string,
  email: string,
  code: string,
  exp: number,
  nonce: string,
): string {
  const normalizedEmail = email.trim().toLowerCase();
  return crypto
    .createHmac('sha256', secret)
    .update(`otp:${normalizedEmail}:${code}:${exp}:${nonce}`)
    .digest('hex');
}

export function tokenExpMsForPlan(
  plan: EntitlementPlan,
  expiresAtMs: number,
): number {
  return plan === 'weekly'
    ? expiresAtMs + WEEKLY_GRACE_WINDOW_MS
    : expiresAtMs;
}

export function cookieMaxAgeSeconds(
  plan: EntitlementPlan,
  expiresAtMs: number,
  nowMs: number = Date.now(),
): number {
  const expMs = tokenExpMsForPlan(plan, expiresAtMs);
  return Math.max(0, Math.floor((expMs - nowMs) / 1000));
}

export function buildEntitlementCookieAttributes(
  plan: EntitlementPlan,
  expiresAtMs: number,
  nowMs: number = Date.now(),
  isProduction: boolean = process.env.NODE_ENV === 'production',
) {
  return {
    name: ENTITLEMENT_COOKIE_NAME,
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: isProduction,
    path: '/',
    maxAge: cookieMaxAgeSeconds(plan, expiresAtMs, nowMs),
  };
}

export function buildSessionCookieAttributes(
  expiresAtMs: number,
  nowMs: number = Date.now(),
  isProduction: boolean = process.env.NODE_ENV === 'production',
) {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: isProduction,
    path: '/',
    maxAge: Math.max(0, Math.floor((expiresAtMs - nowMs) / 1000)),
  };
}

export function signReportUnsubToken(
  payload: Omit<SignedReportUnsubPayload, 'typ' | 'v'>,
  secret: string,
): string {
  return signTypedToken<SignedReportUnsubPayload>(
    {
      typ: 'report_unsub',
      v: 1,
      email: payload.email.trim().toLowerCase(),
      action: payload.action,
      exp: payload.exp,
    },
    secret,
  );
}

export function verifyReportUnsubToken(
  token: string,
  secret: string,
  nowMs: number = Date.now(),
): SignedReportUnsubPayload | null {
  const payload = verifyTypedToken<SignedReportUnsubPayload>(
    token,
    'report_unsub',
    secret,
    nowMs,
  );
  if (!payload) return null;
  if (
    typeof payload.email !== 'string' ||
    !payload.email.trim() ||
    (payload.action !== 'unsubscribe' && payload.action !== 'resubscribe')
  ) {
    return null;
  }
  return payload;
}
