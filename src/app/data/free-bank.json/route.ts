import { NextResponse } from 'next/server';
import {
  getFreeQuestionsServer,
  getFreeSpanishTranslationsServer,
  getFullBankCountsServer,
} from '@/lib/questionRepository.server';

export const dynamic = 'force-static';

export async function GET() {
  const payload = {
    questions: getFreeQuestionsServer(),
    translationsEs: getFreeSpanishTranslationsServer(),
    bankCounts: getFullBankCountsServer(),
  };

  return NextResponse.json(payload, {
    headers: {
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
    },
  });
}
