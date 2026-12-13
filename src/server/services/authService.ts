import 'server-only';
import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import {
  constantTimeEqualHex,
  ENTITLEMENT_COOKIE_NAME,
  generateOpaqueToken,
  hashOpaqueToken,
  hashOtpCode,
  SESSION_COOKIE_NAME,
  SESSION_DURATION_MS,
  signTypedToken,
  verifyEntitlementToken,
  verifyOtpToken,
} from '@/lib/auth/signing';
import { sendOtpEmail } from '@/lib/billing/email';
import {
  checkRateLimit,
  getClientIp,
  isUpstashConfigured,
} from '@/lib/billing/rateLimit';
import { AppError } from '@/server/http/errors';
import { getBackendStore } from '@/server/repositories';
import type { BackendStore, StoredUser } from '@/server/repositories/types';
import type {
  AuthUser,
  Entitlement,
  SignedEntitlementPayload,
  SignedOtpPayload,
} from '@/types/exam';

const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

function getSigningSecret(): string {
  const secret = process.env.ENTITLEMENT_SIGNING_SECRET?.trim();
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new AppError(
        503,
        'auth_unavailable',
        'Signing secret is not configured.',
      );
    }
    // Local dev fallback when ENTITLEMENT_SIGNING_SECRET is not set in .env.local
    return 'cert608-dev-only-insecure-signing-secret-do-not-use-in-prod';
  }
  return secret;
}

export function toPublicUser(u: StoredUser): AuthUser {
  return {
    id: u.id,
    email: u.email,
    displayName: u.displayName,
    preferredLocale: u.preferredLocale,
  };
}

export function extractCookieFromRequest(
  req: Request,
  name: string,
): string | null {
  const cookieHeader = req.headers.get('cookie');
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) {
      const val = rest.join('=').trim();
      if (!val) return null;
      try {
        return decodeURIComponent(val);
      } catch {
        return val;
      }
    }
  }
  return null;
}

export function extractSessionTokenFromRequest(req: Request): string | null {
  const authHeader = req.headers.get('authorization')?.trim();
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }

  return extractCookieFromRequest(req, SESSION_COOKIE_NAME);
}

export async function resolveRequestAuth(
  req: Request,
  store: BackendStore = getBackendStore(),
): Promise<{ user: StoredUser; sessionId: string; tokenHash: string } | null> {
  const rawToken = extractSessionTokenFromRequest(req);
  if (!rawToken) return null;

  const tokenHash = hashOpaqueToken(rawToken);
  const nowMs = Date.now();
  const active = await store.getActiveSessionWithUser(tokenHash, nowMs);
  if (!active) return null;

  if (nowMs - active.session.lastSeenAt > 5 * 60 * 1000) {
    await store.touchSession(active.session.id, nowMs);
  }

  return {
    user: active.user,
    sessionId: active.session.id,
    tokenHash,
  };
}

export async function requireRequestAuth(
  req: Request,
  store: BackendStore = getBackendStore(),
): Promise<{ user: StoredUser; sessionId: string; tokenHash: string }> {
  const auth = await resolveRequestAuth(req, store);
  if (!auth) {
    throw new AppError(401, 'unauthorized', 'Authentication required.');
  }
  return auth;
}

export async function resolveEffectiveEntitlement(
  req: Request,
  store?: BackendStore,
): Promise<{
  entitlement: Entitlement;
  user: StoredUser | null;
  cookiePayload: SignedEntitlementPayload | null;
}> {
  const nowMs = Date.now();
  const isProd = process.env.NODE_ENV === 'production';

  // 1. Check authenticated user's DB entitlements if a store is available
  let activeStore: BackendStore | null = store ?? null;
  if (!activeStore) {
    try {
      activeStore = getBackendStore();
    } catch {
      activeStore = null;
    }
  }

  let authUser: StoredUser | null = null;
  if (activeStore) {
    const auth = await resolveRequestAuth(req, activeStore);
    if (auth) {
      authUser = auth.user;
      const dbEnts = await activeStore.getActiveEntitlementsForUser(
        auth.user.id,
        nowMs,
      );
      for (const e of dbEnts) {
        if (isProd && e.plan === 'dev') continue;
        if (e.expiresAt <= nowMs) continue;
        let teamName: string | undefined;
        if (e.teamId) {
          const team = await activeStore.getTeamById(e.teamId);
          if (team && team.revokedAt !== null) {
            continue;
          }
          teamName = team?.name;
        }
        return {
          entitlement: {
            isPro: true,
            plan: e.plan,
            expiresAt: e.expiresAt,
            provider: e.provider,
            teamId: e.teamId ?? undefined,
            teamName,
          },
          user: authUser,
          cookiePayload: null,
        };
      }
    }
  }

  // 2. Fall back to signed guest entitlement cookie (supports zero-login web checkout)
  const secret = process.env.ENTITLEMENT_SIGNING_SECRET?.trim();
  if (!secret) {
    return { entitlement: { isPro: false }, user: authUser, cookiePayload: null };
  }

  let rawEntCookie = extractCookieFromRequest(req, ENTITLEMENT_COOKIE_NAME);
  if (!rawEntCookie) {
    try {
      const cookieStore = await cookies();
      rawEntCookie = cookieStore.get(ENTITLEMENT_COOKIE_NAME)?.value ?? null;
    } catch {
      rawEntCookie = null;
    }
  }
  if (!rawEntCookie) {
    return { entitlement: { isPro: false }, user: authUser, cookiePayload: null };
  }

  const payload = verifyEntitlementToken(rawEntCookie, secret, nowMs, isProd);
  if (!payload || nowMs > payload.expiresAt) {
    return { entitlement: { isPro: false }, user: authUser, cookiePayload: null };
  }

  if (authUser && payload.userId && payload.userId !== authUser.id) {
    return { entitlement: { isPro: false }, user: authUser, cookiePayload: null };
  }

  // Cross-check DB revocation if this entitlement was refunded or revoked
  if (activeStore && payload.provider && payload.externalId) {
    const dbRecord = await activeStore.getEntitlementByExternalId(
      payload.provider,
      payload.externalId,
    );
    if (dbRecord && dbRecord.revokedAt !== null) {
      return { entitlement: { isPro: false }, user: authUser, cookiePayload: null };
    }
  }

  if (activeStore && payload.teamId) {
    const team = await activeStore.getTeamById(payload.teamId);
    if (team && team.revokedAt !== null) {
      return { entitlement: { isPro: false }, user: authUser, cookiePayload: null };
    }
  }

  return {
    entitlement: {
      isPro: true,
      plan: payload.plan,
      expiresAt: payload.expiresAt,
      provider: payload.provider,
      teamId: payload.teamId,
    },
    user: authUser,
    cookiePayload: payload,
  };
}

export async function requestAccountOtp(params: {
  email: string;
  purpose: 'login' | 'restore';
  req: Request;
  store?: BackendStore;
  scheduleEmail?: (fn: () => Promise<void>) => void;
}): Promise<{ challengeToken: string; devCodePreview?: string }> {
  if (process.env.NODE_ENV === 'production' && !isUpstashConfigured()) {
    throw new AppError(
      503,
      'auth_unavailable',
      'Rate limiting is required in production.',
    );
  }

  const store = params.store ?? getBackendStore();
  const secret = getSigningSecret();
  const normalizedEmail = params.email.trim().toLowerCase();
  const ip = getClientIp(params.req);

  const ipLimit = await checkRateLimit({
    key: `otp:req:ip:${ip}`,
    limit: 20,
    windowSeconds: 3600,
  });
  const emailLimit = await checkRateLimit({
    key: `otp:req:email:${normalizedEmail}`,
    limit: 5,
    windowSeconds: 3600,
  });

  if (!ipLimit.allowed || !emailLimit.allowed) {
    throw new AppError(
      429,
      'rate_limited',
      'Too many verification requests. Please wait and try again.',
    );
  }

  const nowMs = Date.now();
  const exp = nowMs + OTP_TTL_MS;
  const nonce = crypto.randomUUID();
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  const codeHash = hashOtpCode(secret, normalizedEmail, code, exp, nonce);

  await store.createOtpChallenge({
    email: normalizedEmail,
    purpose: params.purpose,
    nonce,
    codeHash,
    expiresAt: exp,
  });

  const payload: SignedOtpPayload = {
    typ: 'otp',
    v: 1,
    email: normalizedEmail,
    purpose: params.purpose,
    exp,
    nonce,
    codeHash,
  };
  const challengeToken = signTypedToken(payload, secret);

  const sendTask = async () => {
    await sendOtpEmail({
      to: normalizedEmail,
      code,
      purpose: params.purpose,
    });
  };

  if (params.scheduleEmail) {
    params.scheduleEmail(sendTask);
  } else {
    await sendTask();
  }

  const devPreview =
    process.env.NODE_ENV !== 'production' && !process.env.RESEND_API_KEY?.trim()
      ? code
      : undefined;

  return { challengeToken, devCodePreview: devPreview };
}

export async function verifyAccountOtp(params: {
  email: string;
  code: string;
  challengeToken: string;
  clientType?: 'web' | 'ios' | 'android';
  deviceLabel?: string | null;
  store?: BackendStore;
}): Promise<{
  user: AuthUser;
  sessionToken: string;
  sessionExpiresAt: number;
  entitlement: Entitlement;
}> {
  if (process.env.NODE_ENV === 'production' && !isUpstashConfigured()) {
    throw new AppError(
      503,
      'auth_unavailable',
      'Rate limiting is required in production.',
    );
  }

  const store = params.store ?? getBackendStore();
  const secret = getSigningSecret();
  const normalizedEmail = params.email.trim().toLowerCase();
  const nowMs = Date.now();

  const otpPayload = verifyOtpToken(params.challengeToken, secret, nowMs);
  if (!otpPayload || otpPayload.email !== normalizedEmail) {
    throw new AppError(
      401,
      'invalid_or_expired_code',
      'Verification code is invalid or expired.',
    );
  }

  const verifyLimit = await checkRateLimit({
    key: `otp:verify:${otpPayload.nonce}`,
    limit: MAX_OTP_ATTEMPTS,
    windowSeconds: 600,
  });
  if (!verifyLimit.allowed) {
    throw new AppError(
      429,
      'rate_limited',
      'Too many failed attempts. Request a new code.',
    );
  }

  const challenge = await store.getOtpChallengeByNonce(otpPayload.nonce);
  if (
    !challenge ||
    challenge.consumedAt !== null ||
    challenge.expiresAt <= nowMs ||
    challenge.attemptsCount >= MAX_OTP_ATTEMPTS
  ) {
    throw new AppError(
      401,
      'invalid_or_expired_code',
      'Verification code has expired or already been used.',
    );
  }

  const recomputed = hashOtpCode(
    secret,
    normalizedEmail,
    params.code.trim(),
    otpPayload.exp,
    otpPayload.nonce,
  );

  if (
    !constantTimeEqualHex(recomputed, otpPayload.codeHash) ||
    !constantTimeEqualHex(recomputed, challenge.codeHash)
  ) {
    await store.incrementOtpAttempts(otpPayload.nonce);
    throw new AppError(401, 'invalid_code', 'Incorrect verification code.');
  }

  const consumed = await store.consumeOtpChallenge(otpPayload.nonce, nowMs);
  if (!consumed) {
    throw new AppError(
      401,
      'invalid_or_expired_code',
      'Verification code has already been used.',
    );
  }

  const user = await store.upsertUserByEmail(normalizedEmail);
  await store.linkEmailEntitlementsToUser(normalizedEmail, user.id);

  const sessionToken = generateOpaqueToken();
  const tokenHash = hashOpaqueToken(sessionToken);
  const sessionExpiresAt = nowMs + SESSION_DURATION_MS;

  await store.createSession({
    userId: user.id,
    tokenHash,
    clientType: params.clientType ?? 'web',
    deviceLabel: params.deviceLabel ?? null,
    expiresAt: sessionExpiresAt,
    nowMs,
  });

  const activeEnts = await store.getActiveEntitlementsForUser(user.id, nowMs);
  const isProd = process.env.NODE_ENV === 'production';
  const best = activeEnts.find(
    (e) => !(isProd && e.plan === 'dev') && e.expiresAt > nowMs,
  );

  let entitlement: Entitlement = { isPro: false };
  if (best) {
    let teamName: string | undefined;
    if (best.teamId) {
      const team = await store.getTeamById(best.teamId);
      teamName = team?.name;
    }
    entitlement = {
      isPro: true,
      plan: best.plan,
      expiresAt: best.expiresAt,
      provider: best.provider,
      teamId: best.teamId ?? undefined,
      teamName,
    };
  }

  return {
    user: toPublicUser(user),
    sessionToken,
    sessionExpiresAt,
    entitlement,
  };
}
