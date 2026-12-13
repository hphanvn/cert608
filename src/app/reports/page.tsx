'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { Check, Copy, ExternalLink, FileCheck2, Printer } from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { DisclaimerBlock } from '@/components/DisclaimerBlock';
import {
  ReadinessGaugeSvg,
  SectionEquipmentIcon,
} from '@/components/HvacGraphics';
import { SECTION_LABELS } from '@/data/regulatoryConstants';
import { ALL_SECTIONS, summarizeReadiness } from '@/lib/examEngine';
import type { ReadinessReportRecord } from '@/types/exam';

export default function ReportsPage() {
  const { authUser, state, bankCounts, locale } = useApp();
  const [candidateName, setCandidateName] = useState(
    authUser?.displayName ?? '',
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdReport, setCreatedReport] =
    useState<ReadinessReportRecord | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const isEs = locale === 'es';
  const liveSummary = summarizeReadiness(
    state.attempts,
    state.examHistory,
    bankCounts,
  );

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidateName:
            candidateName.trim() || authUser?.displayName || 'HVAC Technician',
          deviceState: state,
        }),
      });
      const data = (await res.json()) as {
        report?: ReadinessReportRecord;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.report) {
        throw new Error(data.message || data.error || 'Failed to create report.');
      }
      setCreatedReport(data.report);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create report.');
    } finally {
      setBusy(false);
    }
  };

  const verifyUrl =
    createdReport && typeof window !== 'undefined'
      ? `${window.location.origin}/reports/${createdReport.reportCode}`
      : '';

  const activeSummary = createdReport?.summary ?? liveSummary;

  return (
    <div className="space-y-5">
      <div className="print:hidden">
        <h1 className="text-xl font-bold text-[var(--ink-primary)] sm:text-2xl">
          {isEs ? 'Reporte de Preparación' : 'Score Sheet'}
        </h1>
        <p className="mt-1 text-xs text-[var(--ink-secondary)] sm:text-sm">
          {isEs
            ? 'Hoja imprimible y enlace verificable para tu supervisor.'
            : 'Printable score sheet & verify link for your supervisor or instructor.'}
        </p>
      </div>

      {/* Generator Form */}
      <form
        onSubmit={handleGenerate}
        className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:p-5 print:hidden"
      >
        <label
          htmlFor="report-candidate-name"
          className="block text-xs font-bold text-[var(--ink-primary)]"
        >
          {isEs ? 'Nombre del Técnico' : 'Technician / Student Name'}
        </label>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input
            id="report-candidate-name"
            type="text"
            required
            value={candidateName}
            onChange={(e) => setCandidateName(e.target.value)}
            placeholder="Jordan Alvarez"
            className="min-h-[48px] flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--canvas)] px-3 text-sm text-[var(--ink-primary)]"
          />
          <button
            type="submit"
            disabled={busy}
            className="tactile-press inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
          >
            <FileCheck2 className="h-4 w-4" aria-hidden="true" />
            <span>
              {busy
                ? 'Creating...'
                : isEs
                  ? 'Crear Reporte'
                  : 'Create Verify Link'}
            </span>
          </button>
        </div>
        {error && (
          <p role="alert" className="mt-2 text-xs font-semibold text-[var(--error)]">
            {error}
          </p>
        )}
      </form>

      {/* Printable Report Sheet */}
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-hairline)] pb-5 sm:flex-row sm:items-center">
          <div>
            <p className="font-mono text-xs font-bold text-[var(--accent)]">
              CERT608 READINESS REPORT
            </p>
            <h2 className="mt-1 text-xl font-bold text-[var(--ink-primary)]">
              {createdReport?.candidateName ??
                (candidateName.trim() || 'Live Device Preview')}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
              {createdReport
                ? `Code: ${createdReport.reportCode} · ${
                    createdReport.source === 'verified_account'
                      ? 'Verified Account'
                      : 'Device Snapshot'
                  }`
                : 'Local preview — create a link to lock a shareable code.'}
            </p>

            <div className="mt-3 flex flex-wrap gap-2 print:hidden">
              {createdReport && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(verifyUrl);
                      setCopiedUrl(true);
                      window.setTimeout(() => setCopiedUrl(false), 1200);
                    }}
                    className="tactile-press inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 text-xs font-semibold text-[var(--ink-primary)]"
                  >
                    {copiedUrl ? (
                      <Check className="h-3.5 w-3.5 text-[var(--success)]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{copiedUrl ? 'Copied' : 'Copy Link'}</span>
                  </button>
                  <Link
                    href={`/reports/${createdReport.reportCode}`}
                    className="tactile-press inline-flex min-h-[42px] items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 text-xs font-semibold text-[var(--accent)]"
                  >
                    <span>Verify Page</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </>
              )}
              <button
                type="button"
                onClick={() => window.print()}
                className="tactile-press inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[var(--surface-soft)] px-3.5 text-xs font-semibold text-[var(--ink-primary)]"
              >
                <Printer className="h-4 w-4" aria-hidden="true" />
                <span>Print / PDF</span>
              </button>
            </div>
          </div>

          <div className="flex justify-center">
            <ReadinessGaugeSvg
              value={activeSummary.overall}
              label="Universal"
              passMark={70}
              size={140}
            />
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {ALL_SECTIONS.map((sec) => {
            const val = activeSummary.bySection[sec];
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

        <p className="mt-4 text-xs text-[var(--ink-muted)]">
          Total attempts: {activeSummary.totalAttempts}. Readiness estimate — not an official EPA score.
        </p>

        <div className="mt-4">
          <DisclaimerBlock compact />
        </div>
      </section>
    </div>
  );
}
