import { NextResponse } from 'next/server';
import {
  getAllQuestionsServer,
  getAllSpanishTranslationsServer,
  getFullBankCountsServer,
} from '@/lib/questionRepository.server';
import { resolveEffectiveEntitlement } from '@/server/services/authService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { entitlement } = await resolveEffectiveEntitlement(req);

  if (!entitlement.isPro || !entitlement.expiresAt || Date.now() > entitlement.expiresAt) {
    return NextResponse.json(
      { error: 'unauthorized' },
      { status: 401, headers: { 'Cache-Control': 'private, no-store' } },
    );
  }

  return NextResponse.json(
    {
      questions: getAllQuestionsServer(),
      translationsEs: getAllSpanishTranslationsServer(),
      bankCounts: getFullBankCountsServer(),
      expiresAt: entitlement.expiresAt,
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'private, no-store',
      },
    },
  );
}
