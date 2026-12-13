import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  ENTITLEMENT_COOKIE_NAME,
  verifyEntitlementToken,
} from '@/lib/auth/signing';
import {
  getAllQuestionsServer,
  getFullBankCountsServer,
} from '@/lib/questionRepository.server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const secret = process.env.ENTITLEMENT_SIGNING_SECRET;
  if (!secret) {
    return NextResponse.json({ error: 'billing_unavailable' }, { status: 503 });
  }

  const cookieStore = await cookies();
  const rawToken = cookieStore.get(ENTITLEMENT_COOKIE_NAME)?.value;
  if (!rawToken) {
    return NextResponse.json(
      { error: 'unauthorized' },
      { status: 401, headers: { 'Cache-Control': 'private, no-store' } },
    );
  }

  const nowMs = Date.now();
  const payload = verifyEntitlementToken(
    rawToken,
    secret,
    nowMs,
    process.env.NODE_ENV === 'production',
  );

  if (!payload || nowMs > payload.expiresAt) {
    return NextResponse.json(
      { error: 'unauthorized' },
      { status: 401, headers: { 'Cache-Control': 'private, no-store' } },
    );
  }

  return NextResponse.json(
    {
      questions: getAllQuestionsServer(),
      bankCounts: getFullBankCountsServer(),
      expiresAt: payload.expiresAt,
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'private, no-store',
      },
    },
  );
}
