import crypto from 'node:crypto';
import { after, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  buildEntitlementCookieAttributes,
  constantTimeEqualHex,
  hashOtpCode,
  signTypedToken,
  tokenExpMsForPlan,
  verifyOtpToken,
} from '@/lib/auth/signing';
import { sendRestoreCodeEmail } from '@/lib/billing/email';
import {
  checkRateLimit,
  getClientIp,
  isUpstashConfigured,
} from '@/lib/billing/rateLimit';
import { findValidPurchaseByEmail, getStripe } from '@/lib/billing/stripe';
import type { SignedEntitlementPayload, SignedOtpPayload } from '@/types/exam';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const OTP_TTL_MS = 10 * 60 * 1000;

const RequestActionSchema = z.object({
  action: z.literal('request'),
  email: z.string().trim().email(),
});

const VerifyActionSchema = z.object({
  action: z.literal('verify'),
  email: z.string().trim().email(),
  code: z.string().trim().regex(/^\d{6}$/),
  challengeToken: z.string().trim().min(1),
});

const RestoreBodySchema = z.discriminatedUnion('action', [
  RequestActionSchema,
  VerifyActionSchema,
]);

export async function POST(req: Request) {
  const stripe = getStripe();
  const secret = process.env.ENTITLEMENT_SIGNING_SECRET;
  if (!stripe || !secret) {
    return NextResponse.json({ error: 'billing_unavailable' }, { status: 503 });
  }

  if (process.env.NODE_ENV === 'production' && !isUpstashConfigured()) {
    return NextResponse.json({ error: 'restore_unavailable' }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 });
  }

  const parsed = RestoreBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 });
  }

  const data = parsed.data;
  const normalizedEmail = data.email.trim().toLowerCase();

  if (data.action === 'request') {
    const clientIp = getClientIp(req);
    const ipLimit = await checkRateLimit({
      key: `restore:req:ip:${clientIp}`,
      limit: 20,
      windowSeconds: 3600,
    });
    const emailLimit = await checkRateLimit({
      key: `restore:req:email:${normalizedEmail}`,
      limit: 3,
      windowSeconds: 3600,
    });

    if (!ipLimit.allowed || !emailLimit.allowed) {
      return NextResponse.json(
        { error: 'rate_limited', message: 'Too many requests. Try again later.' },
        { status: 429 },
      );
    }

    const nowMs = Date.now();
    const exp = nowMs + OTP_TTL_MS;
    const nonce = crypto.randomUUID();

    let purchase = null;
    try {
      purchase = await findValidPurchaseByEmail(stripe, data.email, nowMs);
    } catch (err) {
      console.error('Restore purchase lookup failed:', err);
      return NextResponse.json(
        { error: 'restore_lookup_failed' },
        { status: 500 },
      );
    }

    let codeHash: string;
    if (purchase) {
      const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
      codeHash = hashOtpCode(secret, normalizedEmail, code, exp, nonce);
      // Send outside critical response path so response timing never leaks customer existence.
      after(async () => {
        await sendRestoreCodeEmail({ to: normalizedEmail, code });
      });
    } else {
      codeHash = crypto.randomBytes(32).toString('hex');
    }

    const otpPayload: SignedOtpPayload = {
      typ: 'otp',
      v: 1,
      email: normalizedEmail,
      exp,
      nonce,
      codeHash,
    };

    const challengeToken = signTypedToken(otpPayload, secret);
    return NextResponse.json({ challengeToken });
  }

  // Step 2: verify
  const nowMs = Date.now();
  const otpPayload = verifyOtpToken(data.challengeToken, secret, nowMs);
  if (!otpPayload || otpPayload.email !== normalizedEmail) {
    return NextResponse.json(
      { error: 'invalid_or_expired_code', message: 'Verification code is invalid or expired.' },
      { status: 401 },
    );
  }

  const verifyLimit = await checkRateLimit({
    key: `restore:verify:${otpPayload.nonce}`,
    limit: 5,
    windowSeconds: 600,
  });
  if (!verifyLimit.allowed) {
    return NextResponse.json(
      { error: 'rate_limited', message: 'Too many code attempts. Request a new code.' },
      { status: 429 },
    );
  }

  const recomputed = hashOtpCode(
    secret,
    normalizedEmail,
    data.code.trim(),
    otpPayload.exp,
    otpPayload.nonce,
  );
  if (!constantTimeEqualHex(recomputed, otpPayload.codeHash)) {
    return NextResponse.json(
      { error: 'invalid_code', message: 'Incorrect verification code.' },
      { status: 401 },
    );
  }

  try {
    const purchase = await findValidPurchaseByEmail(stripe, data.email, nowMs);
    if (!purchase || nowMs > purchase.expiresAt) {
      return NextResponse.json(
        { error: 'no_active_purchase', message: 'No active Pro purchase found for this email.' },
        { status: 404 },
      );
    }

    const entitlementPayload: SignedEntitlementPayload = {
      typ: 'ent',
      v: 1,
      isPro: true,
      plan: purchase.plan,
      expiresAt: purchase.expiresAt,
      stripeCustomerId: purchase.stripeCustomerId,
      subscriptionId: purchase.subscriptionId,
      checkedAt: nowMs,
      exp: tokenExpMsForPlan(purchase.plan, purchase.expiresAt),
    };

    const token = signTypedToken(entitlementPayload, secret);
    const cookieAttrs = buildEntitlementCookieAttributes(
      purchase.plan,
      purchase.expiresAt,
      nowMs,
      process.env.NODE_ENV === 'production',
    );

    const res = NextResponse.json({
      isPro: true,
      plan: purchase.plan,
      expiresAt: purchase.expiresAt,
    });
    res.cookies.set(cookieAttrs.name, token, cookieAttrs);
    return res;
  } catch (err) {
    console.error('Restore purchase verification failed:', err);
    return NextResponse.json(
      { error: 'restore_verification_failed' },
      { status: 500 },
    );
  }
}
