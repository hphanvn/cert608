import { NextResponse } from 'next/server';
import {
  signReportUnsubToken,
  verifyReportUnsubToken,
} from '@/lib/auth/signing';
import { getAppUrl } from '@/lib/billing/stripe';
import { jsonError } from '@/server/http/response';
import { getBackendStore } from '@/server/repositories';
import { DAILY_REPORT_KEY } from '@/server/services/dailyReportService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

function getSigningSecret(): string {
  return (
    process.env.ENTITLEMENT_SIGNING_SECRET?.trim() ||
    process.env.CRON_SECRET?.trim() ||
    ''
  );
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function htmlResponse(body: string, status = 200): NextResponse {
  return new NextResponse(body, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const token = url.searchParams.get('token')?.trim() ?? '';
  const secret = getSigningSecret();
  const payload = secret ? verifyReportUnsubToken(token, secret) : null;

  if (!payload) {
    return htmlResponse(
      `<!doctype html><html lang="en"><body style="font-family:system-ui,sans-serif;padding:40px;max-width:480px;margin:0 auto;color:#0f172a;">
        <h1 style="font-size:20px;">Invalid or expired link</h1>
        <p style="color:#475569;font-size:14px;">This daily report link is invalid or has expired.</p>
      </body></html>`,
      400,
    );
  }

  const nowMs = Date.now();
  const isUnsub = payload.action === 'unsubscribe';

  try {
    const store = getBackendStore();
    await store.upsertAdminReportSubscription({
      reportKey: DAILY_REPORT_KEY,
      recipientEmail: payload.email,
      unsubscribedAt: isUnsub ? nowMs : null,
      nowMs,
    });
  } catch {
    return htmlResponse(
      `<!doctype html><html lang="en"><body style="font-family:system-ui,sans-serif;padding:40px;max-width:480px;margin:0 auto;color:#0f172a;">
        <h1 style="font-size:20px;">Temporarily unavailable</h1>
        <p style="color:#475569;font-size:14px;">We could not update your subscription right now. Please try again shortly.</p>
      </body></html>`,
      503,
    );
  }

  const nextAction = isUnsub ? 'resubscribe' : 'unsubscribe';
  const nextToken = signReportUnsubToken(
    {
      email: payload.email,
      action: nextAction,
      exp: nowMs + NINETY_DAYS_MS,
    },
    secret,
  );
  const nextUrl = `${getAppUrl(req)}/api/v1/reports/daily/unsubscribe?token=${encodeURIComponent(nextToken)}`;

  const heading = isUnsub
    ? 'Daily reports unsubscribed'
    : 'Daily reports re-enabled';
  const description = isUnsub
    ? `We stopped sending the daily Cert608 interest & sales report to ${escapeHtml(payload.email)}.`
    : `We will resume sending the daily Cert608 interest & sales report to ${escapeHtml(payload.email)}.`;
  const buttonLabel = isUnsub
    ? 'Resubscribe to daily reports'
    : 'Unsubscribe again';

  return htmlResponse(
    `<!doctype html><html lang="en"><body style="font-family:system-ui,sans-serif;padding:40px 20px;max-width:480px;margin:0 auto;color:#0f172a;">
      <div style="border:1px solid #e2e8f0;border-radius:12px;padding:24px;">
        <h1 style="margin:0 0 10px;font-size:20px;">${heading}</h1>
        <p style="margin:0 0 20px;color:#475569;font-size:14px;line-height:1.5;">${description}</p>
        <a href="${escapeHtml(nextUrl)}" style="display:inline-block;padding:10px 16px;background:#0f172a;color:#ffffff;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600;">${buttonLabel}</a>
      </div>
    </body></html>`,
    200,
  );
}

export async function POST(req: Request) {
  try {
    const url = new URL(req.url);
    const token = url.searchParams.get('token')?.trim() ?? '';
    const secret = getSigningSecret();
    const payload = secret ? verifyReportUnsubToken(token, secret) : null;

    if (!payload || payload.action !== 'unsubscribe') {
      return NextResponse.json({ error: 'invalid_token' }, { status: 400 });
    }

    const nowMs = Date.now();
    await getBackendStore().upsertAdminReportSubscription({
      reportKey: DAILY_REPORT_KEY,
      recipientEmail: payload.email,
      unsubscribedAt: nowMs,
      nowMs,
    });

    return NextResponse.json({ ok: true, unsubscribed: true });
  } catch (err) {
    return jsonError(err, req);
  }
}
