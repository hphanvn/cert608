import 'server-only';
import { signReportUnsubToken } from '@/lib/auth/signing';
import { sendDailyReportEmail } from '@/lib/billing/email';
import type {
  BackendStore,
  DailyReportSnapshot,
} from '@/server/repositories/types';

export const DAILY_REPORT_KEY = 'daily_digest';
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const UNSUB_TOKEN_TTL_MS = 90 * ONE_DAY_MS;

export interface ReportWindow {
  reportDay: string;
  last7DaysStart: string;
  reportDayStartMs: number;
  reportDayEndMs: number;
  last7DaysStartMs: number;
}

export function getReportWindow(nowMs: number = Date.now()): ReportWindow {
  const nowDate = new Date(nowMs);
  const todayUtcStartMs = Date.UTC(
    nowDate.getUTCFullYear(),
    nowDate.getUTCMonth(),
    nowDate.getUTCDate(),
  );
  const reportDayStartMs = todayUtcStartMs - ONE_DAY_MS;
  const reportDayEndMs = todayUtcStartMs;
  const last7DaysStartMs = reportDayStartMs - 6 * ONE_DAY_MS;

  return {
    reportDay: new Date(reportDayStartMs).toISOString().slice(0, 10),
    last7DaysStart: new Date(last7DaysStartMs).toISOString().slice(0, 10),
    reportDayStartMs,
    reportDayEndMs,
    last7DaysStartMs,
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatConversion(purchased: number, checkouts: number): string {
  if (checkouts <= 0) return '—';
  return `${Math.round((purchased / checkouts) * 100)}%`;
}

export function renderDailyReportEmail(params: {
  snapshot: DailyReportSnapshot;
  appUrl: string;
  unsubscribeUrl: string;
}): { subject: string; text: string; html: string } {
  const { snapshot, appUrl, unsubscribeUrl } = params;
  const {
    reportDay,
    funnel,
    purchases,
    activePaidUsers,
    users,
    teams,
    reports,
    referrals,
  } = snapshot;
  const refundedDollars = `$${(referrals.refundedCentsTotal / 100).toFixed(0)}`;

  const subject = `Cert608 Daily Report (${reportDay}): ${purchases.yesterday.total} bought · ${funnel.yesterday.checkout_started} checkouts · ${funnel.yesterday.diagnostic_started} diagnostics`;

  const funnelRows: Array<{
    label: string;
    y: number;
    d7: number;
    all: number;
  }> = [
    {
      label: 'Diagnostics Started',
      y: funnel.yesterday.diagnostic_started,
      d7: funnel.last7Days.diagnostic_started,
      all: funnel.allTime.diagnostic_started,
    },
    {
      label: 'Diagnostics Completed',
      y: funnel.yesterday.diagnostic_completed,
      d7: funnel.last7Days.diagnostic_completed,
      all: funnel.allTime.diagnostic_completed,
    },
    {
      label: 'Paywall Opened',
      y: funnel.yesterday.paywall_opened,
      d7: funnel.last7Days.paywall_opened,
      all: funnel.allTime.paywall_opened,
    },
    {
      label: 'Pricing Page Viewed',
      y: funnel.yesterday.pricing_viewed,
      d7: funnel.last7Days.pricing_viewed,
      all: funnel.allTime.pricing_viewed,
    },
    {
      label: 'Score Shared',
      y: funnel.yesterday.score_shared,
      d7: funnel.last7Days.score_shared,
      all: funnel.allTime.score_shared,
    },
    {
      label: 'Referral Link Copied',
      y: funnel.yesterday.referral_link_copied,
      d7: funnel.last7Days.referral_link_copied,
      all: funnel.allTime.referral_link_copied,
    },
    {
      label: 'Checkouts Started',
      y: funnel.yesterday.checkout_started,
      d7: funnel.last7Days.checkout_started,
      all: funnel.allTime.checkout_started,
    },
    {
      label: 'Purchases Completed',
      y: purchases.yesterday.total,
      d7: purchases.last7Days.total,
      all: purchases.allTime.total,
    },
  ];

  const planRows: Array<{
    label: string;
    y: number;
    d7: number;
    all: number;
  }> = [
    {
      label: '14-Day Cram Pass',
      y: purchases.yesterday.cram14,
      d7: purchases.last7Days.cram14,
      all: purchases.allTime.cram14,
    },
    {
      label: '90-Day Exam Pass',
      y: purchases.yesterday.pass90,
      d7: purchases.last7Days.pass90,
      all: purchases.allTime.pass90,
    },
    {
      label: 'Shop / School Team (15 seats)',
      y: purchases.yesterday.team15,
      d7: purchases.last7Days.team15,
      all: purchases.allTime.team15,
    },
    {
      label: 'Weekly Cram Pass',
      y: purchases.yesterday.weekly,
      d7: purchases.last7Days.weekly,
      all: purchases.allTime.weekly,
    },
    {
      label: 'Total Purchases',
      y: purchases.yesterday.total,
      d7: purchases.last7Days.total,
      all: purchases.allTime.total,
    },
  ];

  const convYesterday = formatConversion(
    purchases.yesterday.total,
    funnel.yesterday.checkout_started,
  );
  const conv7Days = formatConversion(
    purchases.last7Days.total,
    funnel.last7Days.checkout_started,
  );
  const convAll = formatConversion(
    purchases.allTime.total,
    funnel.allTime.checkout_started,
  );

  const text = [
    `Cert608 Daily Interest & Sales Report — ${reportDay} (UTC)`,
    '',
    'INTEREST FUNNEL (Yesterday / 7d / All-Time)',
    ...funnelRows.map((r) => `- ${r.label}: ${r.y} / ${r.d7} / ${r.all}`),
    `- Checkout -> Purchase Conversion: ${convYesterday} / ${conv7Days} / ${convAll}`,
    '',
    'PURCHASES BY PLAN (Yesterday / 7d / All-Time)',
    ...planRows.map((r) => `- ${r.label}: ${r.y} / ${r.d7} / ${r.all}`),
    `- Active Pro Users (non-expired): ${activePaidUsers}`,
    '',
    'ACCOUNTS, TEAMS & REPORTS',
    `- Users: +${users.yesterday} yesterday / +${users.last7Days} (7d) / ${users.total} total`,
    `- Teams: +${teams.yesterday} yesterday / ${teams.total} active teams (${teams.seatsUsed} seats used)`,
    `- Readiness Reports: +${reports.yesterday} yesterday / ${reports.total} total`,
    `- Classmate Referrals: +${referrals.conversionsYesterday} yesterday / +${referrals.conversions7d} (7d) / ${referrals.conversionsTotal} total (${referrals.activeCodes} active codes · ${refundedDollars} cashback refunded)`,
    '',
    'DASHBOARDS',
    `- App: ${appUrl}`,
    '- Vercel Web Analytics (visitors & referrers): https://vercel.com/dashboard',
    '- Stripe Dashboard (revenue & abandoned checkouts): https://dashboard.stripe.com',
    '- Google Search Console: https://search.google.com/search-console',
    '',
    `Unsubscribe from daily reports: ${unsubscribeUrl}`,
  ].join('\n');

  const renderRowsHtml = (
    rows: Array<{ label: string; y: number; d7: number; all: number }>,
    boldLast = false,
  ) =>
    rows
      .map((r, idx) => {
        const isBold = boldLast && idx === rows.length - 1;
        const weight = isBold ? 'font-weight:700;background:#f8fafc;' : '';
        return `<tr style="${weight}">
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${escapeHtml(r.label)}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:right;font-variant-numeric:tabular-nums;">${r.y}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:right;font-variant-numeric:tabular-nums;">${r.d7}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:right;font-variant-numeric:tabular-nums;">${r.all}</td>
        </tr>`;
      })
      .join('');

  const html = `<!doctype html>
<html lang="en">
<body style="margin:0;padding:20px;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
  <div style="max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
    <div style="padding:20px 24px;background:#0f172a;color:#ffffff;">
      <div style="font-size:12px;letter-spacing:0.06em;text-transform:uppercase;color:#94a3b8;">Cert608 Daily Digest</div>
      <h1 style="margin:4px 0 0;font-size:20px;font-weight:700;">Interest &amp; Sales Report · ${escapeHtml(reportDay)} (UTC)</h1>
    </div>

    <div style="padding:20px 24px;">
      <h2 style="margin:0 0 10px;font-size:15px;color:#0f172a;">Interest Funnel</h2>
      <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:20px;">
        <thead>
          <tr style="background:#f8fafc;color:#475569;text-align:left;">
            <th style="padding:8px 10px;border-bottom:2px solid #cbd5e1;">Metric</th>
            <th style="padding:8px 10px;border-bottom:2px solid #cbd5e1;text-align:right;">Yesterday</th>
            <th style="padding:8px 10px;border-bottom:2px solid #cbd5e1;text-align:right;">7 Days</th>
            <th style="padding:8px 10px;border-bottom:2px solid #cbd5e1;text-align:right;">All-Time</th>
          </tr>
        </thead>
        <tbody>
          ${renderRowsHtml(funnelRows)}
          <tr style="background:#f8fafc;font-weight:600;">
            <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;">Checkout &rarr; Purchase</td>
            <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:right;">${escapeHtml(convYesterday)}</td>
            <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:right;">${escapeHtml(conv7Days)}</td>
            <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:right;">${escapeHtml(convAll)}</td>
          </tr>
        </tbody>
      </table>

      <h2 style="margin:0 0 10px;font-size:15px;color:#0f172a;">Purchases by Plan</h2>
      <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:16px;">
        <thead>
          <tr style="background:#f8fafc;color:#475569;text-align:left;">
            <th style="padding:8px 10px;border-bottom:2px solid #cbd5e1;">Plan</th>
            <th style="padding:8px 10px;border-bottom:2px solid #cbd5e1;text-align:right;">Yesterday</th>
            <th style="padding:8px 10px;border-bottom:2px solid #cbd5e1;text-align:right;">7 Days</th>
            <th style="padding:8px 10px;border-bottom:2px solid #cbd5e1;text-align:right;">All-Time</th>
          </tr>
        </thead>
        <tbody>
          ${renderRowsHtml(planRows, true)}
        </tbody>
      </table>

      <p style="margin:0 0 18px;font-size:13px;color:#334155;">
        <strong>Active Pro Users:</strong> ${activePaidUsers} &nbsp;·&nbsp;
        <strong>Users:</strong> +${users.yesterday} yesterday (${users.total} total) &nbsp;·&nbsp;
        <strong>Teams:</strong> ${teams.total} (${teams.seatsUsed} seats) &nbsp;·&nbsp;
        <strong>Reports:</strong> +${reports.yesterday} yesterday (${reports.total} total) &nbsp;·&nbsp;
        <strong>Referrals:</strong> +${referrals.conversionsYesterday} yesterday (${referrals.conversionsTotal} total · ${escapeHtml(refundedDollars)} refunded)
      </p>

      <div style="padding:12px 14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:12px;color:#475569;">
        <strong>Dashboards:</strong>
        <a href="https://vercel.com/dashboard" style="color:#0284c7;text-decoration:none;">Vercel Web Analytics</a> ·
        <a href="https://dashboard.stripe.com" style="color:#0284c7;text-decoration:none;">Stripe</a> ·
        <a href="https://search.google.com/search-console" style="color:#0284c7;text-decoration:none;">Search Console</a>
      </div>

      <p style="margin:18px 0 0;font-size:12px;color:#64748b;">
        Don&rsquo;t want these daily emails?
        <a href="${escapeHtml(unsubscribeUrl)}" style="color:#0284c7;">Unsubscribe with one click</a>.
      </p>
    </div>
  </div>
</body>
</html>`;

  return { subject, text, html };
}

export type DailyReportRunResult =
  | {
      status: 'sent';
      reportDay: string;
      simulated?: boolean;
      snapshot: DailyReportSnapshot;
    }
  | {
      status: 'skipped';
      reason: 'unsubscribed' | 'already_sent';
      reportDay: string;
    }
  | {
      status: 'failed';
      reason: 'email_delivery_failed';
      reportDay: string;
    };

export async function runDailyReportDigest(params: {
  store: BackendStore;
  recipientEmail: string;
  appUrl: string;
  signingSecret: string;
  nowMs?: number;
  force?: boolean;
}): Promise<DailyReportRunResult> {
  const nowMs = params.nowMs ?? Date.now();
  const normalizedEmail = params.recipientEmail.trim().toLowerCase();
  const window = getReportWindow(nowMs);

  const existing = await params.store.getAdminReportSubscription(DAILY_REPORT_KEY);
  if (
    !params.force &&
    existing &&
    existing.recipientEmail === normalizedEmail &&
    existing.unsubscribedAt !== null
  ) {
    return {
      status: 'skipped',
      reason: 'unsubscribed',
      reportDay: window.reportDay,
    };
  }

  if (!params.force && existing && existing.lastSentDay === window.reportDay) {
    return {
      status: 'skipped',
      reason: 'already_sent',
      reportDay: window.reportDay,
    };
  }

  const snapshot = await params.store.getDailyReportSnapshot({
    ...window,
    nowMs,
  });

  const baseUrl = params.appUrl.trim().replace(/\/+$/, '');
  const unsubToken = signReportUnsubToken(
    {
      email: normalizedEmail,
      action: 'unsubscribe',
      exp: nowMs + UNSUB_TOKEN_TTL_MS,
    },
    params.signingSecret,
  );
  const unsubscribeUrl = `${baseUrl}/api/v1/reports/daily/unsubscribe?token=${encodeURIComponent(unsubToken)}`;

  const rendered = renderDailyReportEmail({
    snapshot,
    appUrl: baseUrl,
    unsubscribeUrl,
  });

  const emailResult = await sendDailyReportEmail({
    to: normalizedEmail,
    subject: rendered.subject,
    text: rendered.text,
    html: rendered.html,
    unsubscribeUrl,
  });

  if (!emailResult.sent) {
    return {
      status: 'failed',
      reason: 'email_delivery_failed',
      reportDay: window.reportDay,
    };
  }

  await params.store.upsertAdminReportSubscription({
    reportKey: DAILY_REPORT_KEY,
    recipientEmail: normalizedEmail,
    unsubscribedAt: null,
    lastSentDay: window.reportDay,
    nowMs,
  });

  return {
    status: 'sent',
    reportDay: window.reportDay,
    simulated: emailResult.simulated,
    snapshot,
  };
}
