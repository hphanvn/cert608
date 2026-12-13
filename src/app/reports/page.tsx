'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { Check, Copy, ExternalLink, FileCheck2, Printer } from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { DisclaimerBlock } from '@/components/DisclaimerBlock';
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

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <h1 className="text-xl font-bold text-[var(--ink-primary)] sm:text-2xl">
          {isEs
            ? 'Reporte Verificable de Preparación'
            : 'Verifiable Readiness Report'}
        </h1>
        <p className="mt-1 text-xs text-[var(--ink-secondary)] sm:text-sm">
          {isEs
            ? 'Genera una hoja imprimible o enlace verificable para tu supervisor o instructor.'
            : 'Generate a printable score sheet and shareable verification link for your service manager or instructor.'}
        </p>
      </div>

      {/* Generator Form */}
      <form
        onSubmit={handleGenerate}
        className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 print:hidden"
      >
        <label
          htmlFor="report-candidate-name"
          className="block text-xs font-semibold text-[var(--ink-primary)]"
        >
          {isEs ? 'Nombre del Técnico / Estudiante' : 'Technician / Student Name'}
        </label>
        <div className="mt-2 flex flex-wrap gap-2">
          <input
            id="report-candidate-name"
            type="text"
            required
            value={candidateName}
            onChange={(e) => setCandidateName(e.target.value)}
            placeholder="Jordan Alvarez"
            className="min-h-[44px] flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--canvas)] px-3 text-sm text-[var(--ink-primary)]"
          />
          <button
            type="submit"
            disabled={busy}
            className="tactile-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)]"
          >
            <FileCheck2 className="h-4 w-4" aria-hidden="true" />
            <span>
              {busy
                ? 'Generating...'
                : isEs
                  ? 'Crear Reporte Verificable'
                  : 'Create Verifiable Report'}
            </span>
          </button>
        </div>
        {error && (
          <p role="alert" className="mt-2 text-xs font-medium text-[var(--error)]">
            {error}
          </p>
        )}
      </form>

      {/* Printable Report Sheet */}
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
          <div>
            <p className="font-mono text-xs font-semibold text-[var(--accent)]">
              CERT608 READINESS SUMMARY
            </p>
            <h2 className="mt-1 text-xl font-bold text-[var(--ink-primary)]">
              {createdReport?.candidateName ??
                (candidateName.trim() || 'Live Device Preview')}
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              {createdReport
                ? `Report Code: ${createdReport.reportCode} · Source: ${
                    createdReport.source === 'verified_account'
                      ? 'Verified Cloud Account'
                      : 'Device Snapshot'
                  }`
                : 'Preview from local progress — click Create Verifiable Report to lock a shareable code.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2 print:hidden">
            {createdReport && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(verifyUrl);
                    setCopiedUrl(true);
                    window.setTimeout(() => setCopiedUrl(false), 1200);
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 text-xs font-semibold text-[var(--ink-primary)]"
                >
                  {copiedUrl ? (
                    <Check className="h-3.5 w-3.5 text-[var(--success)]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedUrl ? 'Link Copied' : 'Copy Verify Link'}</span>
                </button>
                <Link
                  href={`/reports/${createdReport.reportCode}`}
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-3 text-xs font-semibold text-[var(--accent)]"
                >
                  <span>Open Verify Page</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[var(--surface-soft)] px-3 text-xs font-semibold text-[var(--ink-primary)]"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Print / PDF</span>
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-xl bg-[var(--surface-soft)] p-3 text-center">
            <p className="text-[11px] text-[var(--ink-muted)]">Universal</p>
            <p className="mt-0.5 font-mono text-2xl font-bold text-[var(--ink-primary)]">
              {(createdReport?.summary ?? liveSummary).overall}%
            </p>
          </div>
          {ALL_SECTIONS.map((sec) => (
            <div key={sec} className="rounded-xl bg-[var(--canvas)] p-3 text-center">
              <p className="text-[11px] text-[var(--ink-muted)]">
                {SECTION_LABELS[sec]}
              </p>
              <p className="mt-0.5 font-mono text-xl font-bold text-[var(--ink-primary)]">
                {(createdReport?.summary ?? liveSummary).bySection[sec]}%
              </p>
            </div>
          ))}
        </div>

        <p className="mt-4 text-xs text-[var(--ink-muted)]">
          Total logged attempts: {(createdReport?.summary ?? liveSummary).totalAttempts}.
          Readiness estimate — not an official EPA examination score or pass guarantee.
        </p>

        <div className="mt-4">
          <DisclaimerBlock compact />
        </div>
      </section>
    </div>
  );
}
