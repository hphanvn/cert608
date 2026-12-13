import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { DisclaimerBlock } from '@/components/DisclaimerBlock';
import { SECTION_LABELS } from '@/data/regulatoryConstants';
import { ALL_SECTIONS } from '@/lib/examEngine';
import { getBackendStore } from '@/server/repositories';

export const dynamic = 'force-dynamic';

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
          Readiness Report Not Found
        </h1>
        <p className="mt-2 text-xs text-[var(--ink-secondary)]">
          No report matched code <span className="font-mono">{code}</span>.
        </p>
        <Link
          href="/reports"
          className="mt-4 inline-flex min-h-[44px] items-center rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-ink)]"
        >
          Back to Reports
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-6">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--success)]">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          <span>VERIFIED CERT608 READINESS RECORD · {report.reportCode}</span>
        </div>

        <h1 className="mt-2 text-2xl font-bold text-[var(--ink-primary)]">
          {report.candidateName}
        </h1>
        <p className="mt-1 text-xs text-[var(--ink-muted)]">
          Generated {new Date(report.createdAt).toLocaleString()} · Source:{' '}
          {report.source === 'verified_account'
            ? 'Verified Cloud Account'
            : 'Device Snapshot'}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-xl bg-[var(--surface-soft)] p-3 text-center">
            <p className="text-[11px] text-[var(--ink-muted)]">Universal</p>
            <p className="mt-0.5 font-mono text-2xl font-bold text-[var(--ink-primary)]">
              {report.summary.overall}%
            </p>
          </div>
          {ALL_SECTIONS.map((sec) => (
            <div key={sec} className="rounded-xl bg-[var(--canvas)] p-3 text-center">
              <p className="text-[11px] text-[var(--ink-muted)]">
                {SECTION_LABELS[sec]}
              </p>
              <p className="mt-0.5 font-mono text-xl font-bold text-[var(--ink-primary)]">
                {report.summary.bySection[sec]}%
              </p>
            </div>
          ))}
        </div>

        <p className="mt-4 text-xs text-[var(--ink-secondary)]">
          Total logged attempts: {report.summary.totalAttempts}. Weakest section:{' '}
          <strong>{SECTION_LABELS[report.summary.weakestSection]}</strong>.
        </p>

        <div className="mt-4">
          <DisclaimerBlock compact />
        </div>
      </section>
    </div>
  );
}
