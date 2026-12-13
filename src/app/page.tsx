'use client';

import Link from 'next/link';
import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Download,
  FileText,
  Layers,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import {
  SECTION_DESCRIPTIONS,
  SECTION_LABELS,
} from '@/data/regulatoryConstants';
import { ALL_SECTIONS, computeUniversalReadiness } from '@/lib/examEngine';

export default function HomePage() {
  const {
    hydrated,
    state,
    bankCounts,
    dismissBankUpdateNotice,
    exportProgress,
    importProgress,
    resetAllProgress,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const readiness = useMemo(
    () => computeUniversalReadiness(state.attempts, bankCounts),
    [state.attempts, bankCounts],
  );

  const mistakesCount = Object.keys(state.mistakes).length;
  const totalAttempts = state.attempts.length;

  const handleExport = () => {
    const json = exportProgress();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cert608-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupNotice('Backup downloaded.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      importProgress(text);
      setBackupNotice('Study progress restored from backup.');
    } catch {
      setBackupNotice('Invalid backup file — existing progress was kept.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {hydrated && !state.bankUpdateNoticeDismissed && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--card)] px-4 py-2.5 text-xs text-[var(--ink-secondary)]">
          <p>
            Exams from Jan 1, 2027 use EPA&apos;s revised question bank.{' '}
            <Link
              href="/sources"
              className="font-semibold text-[var(--accent)] hover:underline"
            >
              Check with your testing organization
            </Link>
            .
          </p>
          <button
            type="button"
            onClick={dismissBankUpdateNotice}
            aria-label="Dismiss 2027 exam bank notice"
            className="tactile-press flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] hover-surface"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Hero / Primary Action + Readiness */}
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-xl space-y-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
              EPA Section 608 Exam Prep
            </h1>
            <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
              Drill Core, Type I, Type II, and Type III questions grounded in current 40 CFR Part 82 Subpart F regulations and 2027 A2L/A3 safety rules. No account required to start.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/exam?mode=diagnostic"
                className="tactile-press inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
              >
                <span>Start Free 20-Question Diagnostic</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/reference"
                className="tactile-press inline-flex min-h-[46px] items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--canvas)] px-4 text-sm font-medium text-[var(--ink-primary)] hover-surface"
              >
                Open Cheat Sheet
              </Link>
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-start rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-soft)] px-5 py-4 md:min-w-[220px] md:items-end">
            <span className="text-xs font-medium text-[var(--ink-muted)]">
              Universal Readiness
            </span>
            <span className="mt-1 font-mono text-4xl font-bold tracking-tight text-[var(--ink-primary)] tabular-nums">
              {readiness.overall}%
            </span>
            <span className="mt-1 text-[11px] text-[var(--ink-muted)] md:text-right">
              Readiness estimate — not a pass prediction
            </span>
          </div>
        </div>

        {/* Weakest section callout */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-soft)] px-4 py-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5">
            <AlertTriangle
              className="h-4 w-4 shrink-0 text-[var(--warning)]"
              aria-hidden="true"
            />
            <span className="text-[var(--ink-primary)]">
              {totalAttempts === 0 ? (
                <>
                  Take the 20-question diagnostic to measure your baseline across all four sections.
                </>
              ) : (
                <>
                  Bottleneck section: <strong>{SECTION_LABELS[readiness.weakestSection]}</strong>{' '}
                  ({readiness.bySection[readiness.weakestSection]}% readiness)
                </>
              )}
            </span>
          </div>
          <Link
            href={`/study?section=${readiness.weakestSection}`}
            className="font-semibold text-[var(--accent)] hover:underline"
          >
            Study {SECTION_LABELS[readiness.weakestSection]}
          </Link>
        </div>

        {/* Section readiness bars */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {ALL_SECTIONS.map((sec) => {
            const score = readiness.bySection[sec];
            const target = Math.min(25, bankCounts[sec]);
            const uniqueDone = new Set(
              state.attempts
                .filter((a) => a.section === sec)
                .map((a) => a.questionId),
            ).size;

            return (
              <Link
                key={sec}
                href={`/study?section=${sec}`}
                className="tactile-press group block rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] p-4 hover-surface"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-[var(--ink-primary)] group-hover:text-[var(--accent)]">
                    {SECTION_LABELS[sec]}
                  </span>
                  <span className="font-mono text-sm font-bold text-[var(--ink-primary)] tabular-nums">
                    {score}%
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)] line-clamp-1">
                  {SECTION_DESCRIPTIONS[sec]}
                </p>
                <div
                  className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-soft)]"
                  role="progressbar"
                  aria-valuenow={score}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${SECTION_LABELS[sec]} readiness`}
                >
                  <div
                    className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                    style={{ width: `${Math.max(0, Math.min(100, score))}%` }}
                  />
                </div>
                <p className="mt-2 font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                  {uniqueDone}/{target} coverage target · {bankCounts[sec]} questions in bank
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Primary navigation tiles */}
      <section aria-label="Study and exam modes" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Link
          href="/study"
          className="tactile-press flex min-h-[76px] items-center justify-between gap-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 hover-surface"
        >
          <div className="flex items-center gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
                Study by Section
              </h2>
              <p className="text-xs text-[var(--ink-secondary)]">
                Instant feedback, option rationales &amp; eCFR citations
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
        </Link>

        <Link
          href="/exam"
          className="tactile-press flex min-h-[76px] items-center justify-between gap-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 hover-surface"
        >
          <div className="flex items-center gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
                Mock Exam Simulator
              </h2>
              <p className="text-xs text-[var(--ink-secondary)]">
                20-Q Diagnostic (free), 25-Q Section &amp; 100-Q Universal
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
        </Link>

        <Link
          href="/mistakes"
          className="tactile-press flex min-h-[76px] items-center justify-between gap-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 hover-surface"
        >
          <div className="flex items-center gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--warning-soft)] text-[var(--warning)]">
              <Layers className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
                  Mistakes Deck
                </h2>
                <span className="rounded-full bg-[var(--surface-soft)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--ink-primary)] tabular-nums">
                  {mistakesCount}
                </span>
              </div>
              <p className="text-xs text-[var(--ink-secondary)]">
                Clear items by answering right across 2 separate sessions
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
        </Link>

        <Link
          href="/reference"
          className="tactile-press flex min-h-[76px] items-center justify-between gap-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 hover-surface"
        >
          <div className="flex items-center gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--success-soft)] text-[var(--success)]">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
                HVAC Cheat Sheet
              </h2>
              <p className="text-xs text-[var(--ink-secondary)]">
                Pressure classes, Table 1 vacuums, dual leak rules (Free)
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
        </Link>
      </section>

      {/* Local Backup & Reset */}
      <details className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4">
        <summary className="cursor-pointer select-none text-sm font-semibold text-[var(--ink-primary)]">
          Device Progress Backup &amp; Reset
        </summary>
        <p className="mt-2 text-xs text-[var(--ink-secondary)]">
          Your attempts, mistakes deck, and bookmarks stay only on this browser. Export a JSON file anytime to move progress to another device (Pro status must be restored separately with your checkout email).
        </p>

        {backupNotice && (
          <p role="status" className="mt-2 text-xs font-medium text-[var(--accent)]">
            {backupNotice}
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] hover-surface"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export JSON Backup</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] hover-surface"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Import JSON Backup</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] px-3.5 text-xs font-semibold text-[var(--error)] hover-surface"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset Progress</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  resetAllProgress();
                  setConfirmReset(false);
                  setBackupNotice('All local study progress reset.');
                }}
                className="tactile-press min-h-[44px] rounded-xl bg-[var(--error)] px-3.5 text-xs font-semibold text-white"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="tactile-press min-h-[44px] rounded-xl border border-[var(--border-hairline)] px-3 text-xs font-medium text-[var(--ink-secondary)]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </details>
    </div>
  );
}
