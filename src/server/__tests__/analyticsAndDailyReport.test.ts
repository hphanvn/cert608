import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { POST as postEvent } from '@/app/api/v1/events/route';
import { GET as getCronDailyReport } from '@/app/api/v1/cron/daily-report/route';
import {
  GET as getUnsubscribe,
  POST as postUnsubscribe,
} from '@/app/api/v1/reports/daily/unsubscribe/route';
import { signReportUnsubToken } from '@/lib/auth/signing';
import { resetDevRateLimitsForTests } from '@/lib/billing/rateLimit';
import { getMemoryStore, MemoryBackendStore } from '@/server/repositories/memoryStore';
import {
  getReportWindow,
  runDailyReportDigest,
} from '@/server/services/dailyReportService';

describe('Analytics events & daily email digest', () => {
  const originalCronSecret = process.env.CRON_SECRET;
  const originalDailyEmail = process.env.DAILY_REPORT_EMAIL;
  const originalSigningSecret = process.env.ENTITLEMENT_SIGNING_SECRET;

  beforeEach(() => {
    getMemoryStore().resetForTests();
    resetDevRateLimitsForTests();
    process.env.ENTITLEMENT_SIGNING_SECRET =
      'test-analytics-signing-secret-32-bytes';
    process.env.CRON_SECRET = 'test-cron-secret-value';
    process.env.DAILY_REPORT_EMAIL = 'owner@cert608.com';
  });

  afterEach(() => {
    process.env.CRON_SECRET = originalCronSecret;
    process.env.DAILY_REPORT_EMAIL = originalDailyEmail;
    process.env.ENTITLEMENT_SIGNING_SECRET = originalSigningSecret;
  });

  it('accepts valid client funnel events and rejects invalid/server-only events', async () => {
    const okRes = await postEvent(
      new Request('http://localhost:3000/api/v1/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event: 'diagnostic_started' }),
      }),
    );
    expect(okRes.status).toBe(204);

    const shareRes = await postEvent(
      new Request('http://localhost:3000/api/v1/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event: 'score_shared' }),
      }),
    );
    expect(shareRes.status).toBe(204);

    const copyRes = await postEvent(
      new Request('http://localhost:3000/api/v1/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event: 'referral_link_copied' }),
      }),
    );
    expect(copyRes.status).toBe(204);

    const serverOnlyRes = await postEvent(
      new Request('http://localhost:3000/api/v1/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event: 'checkout_started' }),
      }),
    );
    expect(serverOnlyRes.status).toBe(400);

    const badJsonRes = await postEvent(
      new Request('http://localhost:3000/api/v1/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{not-json',
      }),
    );
    expect(badJsonRes.status).toBe(400);
  });

  it('aggregates yesterday, 7-day, and all-time funnel & purchases excluding dev and revoked', async () => {
    const store = new MemoryBackendStore(null);
    const nowMs = Date.UTC(2026, 11, 13, 15, 0, 0); // 2026-12-13 15:00 UTC
    const window = getReportWindow(nowMs);
    expect(window.reportDay).toBe('2026-12-12');

    // Yesterday (2026-12-12)
    await store.incrementFunnelMetric('diagnostic_started', '2026-12-12', window.reportDayStartMs + 1000);
    await store.incrementFunnelMetric('diagnostic_started', '2026-12-12', window.reportDayStartMs + 2000);
    await store.incrementFunnelMetric('checkout_started', '2026-12-12', window.reportDayStartMs + 3000);
    // 5 days ago (within 7d window)
    await store.incrementFunnelMetric('diagnostic_started', '2026-12-08', nowMs - 5 * 86_400_000);
    // 20 days ago (all-time only)
    await store.incrementFunnelMetric('paywall_opened', '2026-11-20', nowMs - 23 * 86_400_000);

    await store.upsertEntitlement({
      userId: 'u1',
      email: 'buyer1@example.com',
      plan: 'pass90',
      provider: 'stripe',
      externalId: 'cs_1',
      startsAt: window.reportDayStartMs + 5000,
      expiresAt: nowMs + 89 * 86_400_000,
    });
    await store.upsertEntitlement({
      userId: 'u2',
      email: 'buyer2@example.com',
      plan: 'cram14',
      provider: 'stripe',
      externalId: 'cs_2',
      startsAt: nowMs - 4 * 86_400_000,
      expiresAt: nowMs + 10 * 86_400_000,
    });
    // Dev entitlement must be excluded
    await store.upsertEntitlement({
      userId: 'u3',
      email: 'dev@example.com',
      plan: 'dev',
      provider: 'dev',
      externalId: 'dev_1',
      startsAt: window.reportDayStartMs + 6000,
      expiresAt: nowMs + 86_400_000,
    });
    // Revoked entitlement must be excluded
    await store.upsertEntitlement({
      userId: 'u4',
      email: 'revoked@example.com',
      plan: 'team15',
      provider: 'stripe',
      externalId: 'cs_revoked',
      startsAt: window.reportDayStartMs + 7000,
      expiresAt: nowMs + 360 * 86_400_000,
    });
    await store.revokeEntitlementsByExternalOrSub({
      externalId: 'cs_revoked',
      reason: 'refund',
      nowMs,
    });
    // Redeemed team seat must count toward activePaidUsers, NOT as a new purchase
    await store.upsertEntitlement({
      userId: 'u5',
      email: 'seat@example.com',
      plan: 'team15',
      provider: 'team_seat',
      externalId: 'team1:u5',
      startsAt: window.reportDayStartMs + 8000,
      expiresAt: nowMs + 360 * 86_400_000,
    });

    const snapshot = await store.getDailyReportSnapshot({ ...window, nowMs });

    expect(snapshot.funnel.yesterday.diagnostic_started).toBe(2);
    expect(snapshot.funnel.yesterday.checkout_started).toBe(1);
    expect(snapshot.funnel.last7Days.diagnostic_started).toBe(3);
    expect(snapshot.funnel.allTime.paywall_opened).toBe(1);

    expect(snapshot.purchases.yesterday.pass90).toBe(1);
    expect(snapshot.purchases.yesterday.total).toBe(1);
    expect(snapshot.purchases.last7Days.total).toBe(2);
    expect(snapshot.purchases.allTime.total).toBe(2);
    expect(snapshot.activePaidUsers).toBe(3);
    expect(snapshot.referrals).toEqual({
      activeCodes: 0,
      conversionsYesterday: 0,
      conversions7d: 0,
      conversionsTotal: 0,
      refundedCentsTotal: 0,
    });
  });

  it('requires CRON_SECRET, sends once per day, and respects unsubscribe/resubscribe', async () => {
    const unauthRes = await getCronDailyReport(
      new Request('http://localhost:3000/api/v1/cron/daily-report'),
    );
    expect(unauthRes.status).toBe(401);

    const wrongRes = await getCronDailyReport(
      new Request('http://localhost:3000/api/v1/cron/daily-report', {
        headers: { Authorization: 'Bearer wrong-secret' },
      }),
    );
    expect(wrongRes.status).toBe(401);

    // First authorized run sends (simulated in test env without RESEND_API_KEY)
    const firstRes = await getCronDailyReport(
      new Request('http://localhost:3000/api/v1/cron/daily-report', {
        headers: { Authorization: 'Bearer test-cron-secret-value' },
      }),
    );
    expect(firstRes.status).toBe(200);
    const firstJson = (await firstRes.json()) as { status: string; reportDay: string };
    expect(firstJson.status).toBe('sent');

    // Second run same day skips as already_sent
    const secondRes = await getCronDailyReport(
      new Request('http://localhost:3000/api/v1/cron/daily-report', {
        headers: { Authorization: 'Bearer test-cron-secret-value' },
      }),
    );
    const secondJson = (await secondRes.json()) as { status: string; reason: string };
    expect(secondJson.status).toBe('skipped');
    expect(secondJson.reason).toBe('already_sent');

    // Unsubscribe via signed GET link
    const secret = process.env.ENTITLEMENT_SIGNING_SECRET!;
    const unsubToken = signReportUnsubToken(
      {
        email: 'owner@cert608.com',
        action: 'unsubscribe',
        exp: Date.now() + 60_000,
      },
      secret,
    );
    const unsubRes = await getUnsubscribe(
      new Request(
        `http://localhost:3000/api/v1/reports/daily/unsubscribe?token=${encodeURIComponent(unsubToken)}`,
      ),
    );
    expect(unsubRes.status).toBe(200);
    const html = await unsubRes.text();
    expect(html).toContain('Daily reports unsubscribed');

    // Extract resubscribe token from HTML
    const match = html.match(/token=([^"&]+)/);
    expect(match).not.toBeNull();
    const resubToken = decodeURIComponent(match![1]);

    // Next day's digest is skipped because user is unsubscribed
    const nextDayMs = Date.now() + 25 * 60 * 60 * 1000;
    const skippedUnsub = await runDailyReportDigest({
      store: getMemoryStore(),
      recipientEmail: 'owner@cert608.com',
      appUrl: 'http://localhost:3000',
      signingSecret: secret,
      nowMs: nextDayMs,
    });
    expect(skippedUnsub.status).toBe('skipped');
    if (skippedUnsub.status === 'skipped') {
      expect(skippedUnsub.reason).toBe('unsubscribed');
    }

    // Resubscribe re-enables daily reports
    const resubRes = await getUnsubscribe(
      new Request(
        `http://localhost:3000/api/v1/reports/daily/unsubscribe?token=${encodeURIComponent(resubToken)}`,
      ),
    );
    expect(resubRes.status).toBe(200);
    expect(await resubRes.text()).toContain('Daily reports re-enabled');

    const resumed = await runDailyReportDigest({
      store: getMemoryStore(),
      recipientEmail: 'owner@cert608.com',
      appUrl: 'http://localhost:3000',
      signingSecret: secret,
      nowMs: nextDayMs,
    });
    expect(resumed.status).toBe('sent');

    // Tampered token fails with 400; RFC 8058 POST works with valid token
    const badUnsub = await getUnsubscribe(
      new Request(
        'http://localhost:3000/api/v1/reports/daily/unsubscribe?token=tampered.token',
      ),
    );
    expect(badUnsub.status).toBe(400);

    const postUnsubRes = await postUnsubscribe(
      new Request(
        `http://localhost:3000/api/v1/reports/daily/unsubscribe?token=${encodeURIComponent(unsubToken)}`,
        { method: 'POST' },
      ),
    );
    expect(postUnsubRes.status).toBe(200);
    expect(await postUnsubRes.json()).toEqual({ ok: true, unsubscribed: true });
  });
});
