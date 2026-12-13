'use client';

import Link from 'next/link';
import { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  Download,
  FileCheck2,
  Gift,
  Layers,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import {
  ReadinessGaugeSvg,
  SectionEquipmentIcon,
} from '@/components/HvacGraphics';
import { SECTION_LABELS } from '@/data/regulatoryConstants';
import { ALL_SECTIONS, computeUniversalReadiness } from '@/lib/examEngine';
import { getMessages } from '@/lib/i18n/messages';
import { PRESET_SECTIONS } from '@/lib/storage';
import { computeStudyPlan } from '@/lib/studyPlanner';
import type { ExamSection, StudyGoalPreset } from '@/types/exam';

export function HomeDashboardClient() {
  const {
    state,
    locale,
    bankCounts,
    entitlement,
    myReferral,
    updateStudyGoal,
    exportProgress,
    importProgress,
    resetAllProgress,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const msg = getMessages(locale);
  const isEs = locale === 'es';

  const readiness = useMemo(
    () => computeUniversalReadiness(state.attempts, bankCounts),
    [state.attempts, bankCounts],
  );

  const studyPlan = useMemo(
    () =>
      computeStudyPlan({
        goal: state.studyGoal,
        attempts: state.attempts,
        mistakes: state.mistakes,
        bankCounts,
      }),
    [bankCounts, state.attempts, state.mistakes, state.studyGoal],
  );

  const mistakesCount = Object.keys(state.mistakes).length;
  const totalAttempts = state.attempts.length;

  const handlePresetChange = (preset: StudyGoalPreset) => {
    if (preset === 'custom') {
      updateStudyGoal({ preset: 'custom' });
      return;
    }
    updateStudyGoal({
      preset,
      targetSections: [...PRESET_SECTIONS[preset]],
    });
  };

  const handleToggleTargetSection = (sec: ExamSection) => {
    const current = state.studyGoal.targetSections;
    const exists = current.includes(sec);
    const next = exists
      ? current.filter((s) => s !== sec)
      : [...current, sec];
    if (next.length === 0) return;
    updateStudyGoal({
      preset: 'custom',
      targetSections: ALL_SECTIONS.filter((s) => next.includes(s)),
    });
  };

  const handleExport = () => {
    const json = exportProgress();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cert608-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupNotice(isEs ? 'Respaldo descargado.' : 'Backup downloaded.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      importProgress(text);
      setBackupNotice(isEs ? 'Progreso restaurado.' : 'Progress restored.');
    } catch {
      setBackupNotice(
        isEs
          ? 'Archivo inválido — se mantuvo tu progreso.'
          : 'Invalid backup file — existing progress kept.',
      );
    } finally {
      e.target.value = '';
    }
  };

  const planTargetHref =
    studyPlan.recommendedAction === 'diagnostic'
      ? '/exam?mode=diagnostic'
      : studyPlan.recommendedAction === 'mistakes'
        ? '/mistakes'
        : studyPlan.recommendedAction === 'mock_exam'
          ? `/exam?mode=${state.studyGoal.targetSections.length === 4 ? 'universal' : 'custom'}`
          : `/study?section=${studyPlan.weakestTargetSection}`;

  const primaryCtaLabel =
    totalAttempts === 0
      ? msg.home.startDiag
      : studyPlan.recommendedAction === 'mistakes'
        ? isEs
          ? `Repasar ${mistakesCount} Errores`
          : `Fix ${mistakesCount} Mistakes`
        : studyPlan.recommendedAction === 'mock_exam'
          ? isEs
            ? 'Tomar Examen Simulado'
            : 'Take Mock Exam'
          : isEs
            ? `Practicar ${msg.sectionLabels[studyPlan.weakestTargetSection]}`
            : `Practice ${msg.sectionLabels[studyPlan.weakestTargetSection]}`;

  const presetLabel =
    state.studyGoal.preset === 'universal'
      ? 'Universal'
      : state.studyGoal.preset === 'core_type1'
        ? 'Core + I'
        : state.studyGoal.preset === 'core_type2'
          ? 'Core + II'
          : state.studyGoal.preset === 'core_type3'
            ? 'Core + III'
            : isEs
              ? 'Personalizado'
              : 'Custom';

  return (
    <div className="space-y-5">
      {/* Band 1: Hero Readiness Gauge & Primary Action */}
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 sm:p-7">
        <div className="flex flex-col-reverse items-center justify-between gap-6 sm:flex-row">
          <div className="w-full max-w-lg space-y-4 text-center sm:text-left">
            <div className="space-y-1.5">
              <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                {msg.home.heroTitle}
              </h1>
              <p className="text-sm text-[var(--ink-secondary)]">
                {msg.home.heroDesc}
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
              <Link
                href={totalAttempts === 0 ? '/exam?mode=diagnostic' : planTargetHref}
                className="tactile-press inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-6 text-base font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] sm:w-auto"
              >
                <span>{primaryCtaLabel}</span>
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>
              <Link
                href="/reference"
                className="tactile-press inline-flex min-h-[54px] w-full items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--canvas)] px-5 text-sm font-semibold text-[var(--ink-primary)] hover-surface sm:w-auto"
              >
                {msg.home.openCheatSheet}
              </Link>
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-center">
            <ReadinessGaugeSvg
              value={readiness.overall}
              label={msg.home.universalReadiness}
              passMark={70}
              size={156}
            />
            <span className="-mt-1 text-[11px] font-medium text-[var(--ink-muted)]">
              {msg.home.readinessNote}
            </span>
          </div>
        </div>
      </section>

      {/* Band 2: 4 Visual Equipment Section Tiles */}
      <section
        aria-label="Exam sections"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        {ALL_SECTIONS.map((sec) => {
          const score = readiness.bySection[sec];
          const target = Math.min(25, bankCounts[sec]);
          const uniqueDone = new Set(
            state.attempts
              .filter((a) => a.section === sec)
              .map((a) => a.questionId),
          ).size;
          const isFocus =
            totalAttempts > 0 && sec === readiness.weakestSection && score < 70;

          return (
            <Link
              key={sec}
              href={`/study?section=${sec}`}
              className="tactile-press group flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 hover-surface"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <SectionEquipmentIcon section={sec} className="h-10 w-10 shrink-0" />
                  <span className="font-mono text-lg font-bold text-[var(--ink-primary)] tabular-nums">
                    {score}%
                  </span>
                </div>

                <div className="mt-3 flex items-baseline justify-between gap-1.5">
                  <h2 className="text-base font-bold text-[var(--ink-primary)] group-hover:text-[var(--accent)]">
                    {msg.sectionLabels[sec]}
                  </h2>
                  {isFocus && (
                    <span className="text-[11px] font-bold text-[var(--warning)]">
                      {isEs ? 'Enfoque' : 'Focus'}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  {msg.sectionTags[sec]}
                </p>
              </div>

              <div className="mt-3.5 space-y-1.5">
                <div
                  className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-soft)]"
                  role="progressbar"
                  aria-valuenow={score}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${SECTION_LABELS[sec]} readiness`}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      score >= 70 ? 'bg-[var(--success)]' : 'bg-[var(--accent)]'
                    }`}
                    style={{ width: `${Math.max(0, Math.min(100, score))}%` }}
                  />
                </div>
                <p className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                  {uniqueDone}/{target} {isEs ? 'hechas' : 'done'}
                </p>
              </div>
            </Link>
          );
        })}
      </section>

      {/* Band 3: Quick Actions (Mistakes Deck + Score Sheet & Team) */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                <h2 className="text-sm font-bold text-[var(--ink-primary)]">
                  {msg.home.mistakesDeck}
                </h2>
                <span className="rounded-full bg-[var(--surface-soft)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--ink-primary)] tabular-nums">
                  {mistakesCount === 0
                    ? isEs
                      ? '0'
                      : 'Clear'
                    : mistakesCount}
                </span>
              </div>
              <p className="text-xs text-[var(--ink-secondary)]">
                {msg.home.mistakesDeckDesc}
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
        </Link>

        <div className="flex min-h-[76px] items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4">
          <Link
            href="/reports"
            className="flex min-w-0 flex-1 items-center gap-3.5"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <FileCheck2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-[var(--ink-primary)]">
                {msg.home.reportsAndTeam}
              </h2>
              <p className="truncate text-xs text-[var(--ink-secondary)]">
                {msg.home.reportsAndTeamDesc}
              </p>
            </div>
          </Link>
          <Link
            href="/team"
            className="tactile-press inline-flex min-h-[40px] shrink-0 items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 text-xs font-semibold text-[var(--ink-primary)] hover-surface"
          >
            {isEs ? 'Taller' : 'Team'}
          </Link>
        </div>
      </section>

      {/* Collapsible Exam Goal & Date */}
      <details className="group rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 select-none">
          <div className="flex items-center gap-2.5">
            <Calendar className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
            <span className="text-sm font-bold text-[var(--ink-primary)]">
              {msg.home.planTitle}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent)]">
            <span className="font-mono tabular-nums">
              {presetLabel} ·{' '}
              {studyPlan.daysUntilExam !== null
                ? studyPlan.daysUntilExam === 0
                  ? msg.home.examToday
                  : `${studyPlan.daysUntilExam} ${msg.home.daysLeft}`
                : `${studyPlan.dailyQuestionTarget} ${msg.home.questionsPerDay}`}
            </span>
            <ChevronDown
              className="h-4 w-4 text-[var(--ink-muted)] transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </div>
        </summary>

        <div className="mt-4 grid grid-cols-1 gap-4 border-t border-[var(--border-hairline)] pt-4 md:grid-cols-2">
          <div>
            <p className="text-xs font-semibold text-[var(--ink-secondary)]">
              {msg.home.targetCert}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'universal', label: 'Universal' },
                  { id: 'core_type1', label: 'Core + I' },
                  { id: 'core_type2', label: 'Core + II' },
                  { id: 'core_type3', label: 'Core + III' },
                  { id: 'custom', label: isEs ? 'Retoma' : 'Custom' },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handlePresetChange(p.id)}
                  className={`tactile-press min-h-[42px] rounded-xl px-3 text-xs font-semibold ${
                    state.studyGoal.preset === p.id
                      ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                      : 'border border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink-secondary)] hover-surface'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            {state.studyGoal.preset === 'custom' && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {ALL_SECTIONS.map((sec) => {
                  const active = state.studyGoal.targetSections.includes(sec);
                  return (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => handleToggleTargetSection(sec)}
                      className={`tactile-press min-h-[38px] rounded-lg px-3 text-xs font-semibold ${
                        active
                          ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                          : 'border border-[var(--border-hairline)] text-[var(--ink-muted)]'
                      }`}
                    >
                      {SECTION_LABELS[sec]}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <label
                htmlFor="home-exam-date"
                className="block text-xs font-semibold text-[var(--ink-secondary)]"
              >
                {msg.home.examDate}
              </label>
              <input
                id="home-exam-date"
                type="date"
                value={state.studyGoal.examDateIso ?? ''}
                onChange={(e) =>
                  updateStudyGoal({
                    examDateIso: e.target.value ? e.target.value : null,
                  })
                }
                className="mt-1.5 min-h-[44px] rounded-xl border border-[var(--border-strong)] bg-[var(--canvas)] px-3 text-sm text-[var(--ink-primary)]"
              />
            </div>

            <Link
              href={planTargetHref}
              className="tactile-press inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
            >
              <span>{msg.home.startTargeted}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </details>

      {/* Collapsible Backup & Reset */}
      <details className="group rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 select-none">
          <span className="text-sm font-semibold text-[var(--ink-primary)]">
            {isEs ? 'Respaldo y Reinicio' : 'Backup & Reset'}
          </span>
          <ChevronDown
            className="h-4 w-4 text-[var(--ink-muted)] transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>

        <div className="mt-3 border-t border-[var(--border-hairline)] pt-3">
          {backupNotice && (
            <p role="status" className="mb-2.5 text-xs font-semibold text-[var(--accent)]">
              {backupNotice}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExport}
              className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] hover-surface"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{isEs ? 'Exportar' : 'Export Backup'}</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] hover-surface"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>{isEs ? 'Importar' : 'Import Backup'}</span>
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
                <span>{isEs ? 'Reiniciar' : 'Reset'}</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resetAllProgress();
                    setConfirmReset(false);
                    setBackupNotice(isEs ? 'Progreso reiniciado.' : 'Progress reset.');
                  }}
                  className="tactile-press min-h-[44px] rounded-xl bg-[var(--error)] px-3.5 text-xs font-semibold text-[var(--status-ink)]"
                >
                  {isEs ? 'Confirmar' : 'Confirm Reset'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="tactile-press min-h-[44px] rounded-xl border border-[var(--border-hairline)] px-3 text-xs font-medium text-[var(--ink-secondary)]"
                >
                  {isEs ? 'Cancelar' : 'Cancel'}
                </button>
              </div>
            )}
          </div>
        </div>
      </details>

      {entitlement.isPro && myReferral?.eligible && myReferral.code && (
        <Link
          href="/refer"
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] px-4 py-3 text-xs hover-surface"
        >
          <span className="flex items-center gap-2 font-semibold text-[var(--ink-primary)]">
            <Gift className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span>
              {isEs
                ? `Comparte tu código ${myReferral.code} y recibe $5 de reembolso por cada compañero`
                : `Share code ${myReferral.code}: give $5 off, get $5 cashback per classmate`}
            </span>
          </span>
          <span className="font-bold text-[var(--accent)]">
            {isEs ? 'Ver Recompensas →' : 'Open Referrals →'}
          </span>
        </Link>
      )}
    </div>
  );
}
