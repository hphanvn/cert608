import { NextResponse } from 'next/server';
import { constantTimeEqualHex } from '@/lib/auth/signing';
import { getAppUrl } from '@/lib/billing/stripe';
import { jsonError } from '@/server/http/response';
import { getBackendStore } from '@/server/repositories';
import { runDailyReportDigest } from '@/server/services/dailyReportService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const cronSecret = process.env.CRON_SECRET?.trim();
    if (!cronSecret) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
    }

    const authHeader = req.headers.get('authorization') ?? '';
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : '';
    if (!token || !constantTimeEqualHex(token, cronSecret)) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
    }

    const recipientEmail = process.env.DAILY_REPORT_EMAIL?.trim();
    if (!recipientEmail) {
      return NextResponse.json({
        status: 'skipped',
        reason: 'no_recipient_configured',
      });
    }

    const signingSecret =
      process.env.ENTITLEMENT_SIGNING_SECRET?.trim() || cronSecret;
    const url = new URL(req.url);
    const force = url.searchParams.get('force') === '1';

    const result = await runDailyReportDigest({
      store: getBackendStore(),
      recipientEmail,
      appUrl: getAppUrl(req),
      signingSecret,
      force,
    });

    if (result.status === 'failed') {
      return NextResponse.json(result, { status: 502 });
    }

    return NextResponse.json(result);
  } catch (err) {
    return jsonError(err, req);
  }
}
