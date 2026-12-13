import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { DisclaimerBlock } from '@/components/DisclaimerBlock';
import {
  ReadinessGaugeSvg,
  SectionEquipmentIcon,
} from '@/components/HvacGraphics';
import { SECTION_LABELS } from '@/data/regulatoryConstants';
import { ALL_SECTIONS } from '@/lib/examEngine';
import { getBackendStore } from '@/server/repositories';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Cert608 Practice Score Sheet',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function VerifyReportPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  let report = null;
  try {
    const store = getBackendStore();
    report = await store.getReadinessReportByCode(code);
  } catch {
    report = null;
  }

  if (!report) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-6 text-center">
        <h1 className="text-lg font-bold text-[var(--ink-primary)]">
          Report Not Found
        </h1>
        <p className="mt-2 text-xs text-[var(--ink-secondary)]">
          No report matched code <span className="font-mono">{code}</span>.
        </p>
        <Link
          href="/reports"
          className="tactile-press mt-4 inline-flex min-h-[48px] items-center rounded-xl bg-[var(--accent)] px-5 text-xs font-semibold text-[var(--accent-ink)]"
        >
          Back to Reports
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-hairline)] pb-5 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--success)]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>PRACTICE SCORE SHEET · {report.reportCode}</span>
            </div>
            <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
              Practice readiness snapshot recorded by Cert608 — NOT an official EPA Section 608 score or certification.
            </p>

            <h1 className="mt-2 text-2xl font-bold text-[var(--ink-primary)]">
              {report.candidateName}
            </h1>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              {new Date(report.createdAt).toLocaleString()} ·{' '}
              {report.source === 'verified_account'
                ? 'Verified Cloud Account'
                : 'Device Snapshot'}
            </p>
          </div>

          <ReadinessGaugeSvg
            value={report.summary.overall}
            label="Universal"
            passMark={70}
            size={140}
          />
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {ALL_SECTIONS.map((sec) => {
            const val = report.summary.bySection[sec];
            return (
              <div
                key={sec}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] p-3.5"
              >
                <div className="flex items-center justify-between">
                  <SectionEquipmentIcon section={sec} className="h-7 w-7" />
                  <span className="font-mono text-lg font-bold text-[var(--ink-primary)] tabular-nums">
                    {val}%
                  </span>
                </div>
                <p className="mt-2 text-xs font-bold text-[var(--ink-primary)]">
                  {SECTION_LABELS[sec]}
                </p>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-soft)]">
                  <div
                    className={`h-full rounded-full ${
                      val >= 70 ? 'bg-[var(--success)]' : 'bg-[var(--accent)]'
                    }`}
                    style={{ width: `${Math.max(0, Math.min(100, val))}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-4 text-xs text-[var(--ink-secondary)]">
          Total attempts: {report.summary.totalAttempts} · Weakest:{' '}
          <strong>{SECTION_LABELS[report.summary.weakestSection]}</strong>.
        </p>

        <div className="mt-4">
          <DisclaimerBlock compact />
        </div>
      </section>

      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:flex-row sm:items-center sm:p-5 print:hidden">
        <div className="space-y-0.5">
          <p className="text-xs font-bold text-[var(--ink-primary)] sm:text-sm">
            Training a crew, property team, or HVAC class?
          </p>
          <p className="text-xs text-[var(--ink-secondary)]">
            Track up to 15 technicians live by Core, Type I, II &amp; III for $199/year.
          </p>
        </div>
        <Link
          href="/schools?ref=report_verify"
          className="tactile-press inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
        >
          See 15-Seat Team Pass →
        </Link>
      </div>
    </div>
  );
}
