'use client';

import Link from 'next/link';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Award,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Gift,
  Grid,
  Lock,
  Play,
  Share2,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import {
  ReadinessGaugeSvg,
  SectionEquipmentIcon,
} from '@/components/HvacGraphics';
import { QuestionCard } from '@/components/QuestionCard';
import { SECTION_LABELS } from '@/data/regulatoryConstants';
import { trackFunnelEvent } from '@/lib/analytics/events';
import {
  ALL_SECTIONS,
  buildExamDraft,
  computeRemainingSeconds,
} from '@/lib/examEngine';
import type {
  ActiveExamDraft,
  ExamMode,
  ExamResult,
  ExamSection,
  OptionId,
} from '@/types/exam';

const TIMER_PRESETS = [
  { label: 'Untimed', seconds: null },
  { label: '30m', seconds: 30 * 60 },
  { label: '1h', seconds: 60 * 60 },
  { label: '2h', seconds: 2 * 60 * 60 },
  { label: '3h', seconds: 3 * 60 * 60 },
] as const;

function formatTimer(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function ExamWorkspace() {
  const searchParams = useSearchParams();
  const modeParam = searchParams.get('mode');
  const initialMode: ExamMode =
    modeParam === 'section' ||
    modeParam === 'custom' ||
    modeParam === 'universal'
      ? modeParam
      : 'diagnostic';

  const {
    hydrated,
    questions,
    questionsById,
    entitlement,
    myReferral,
    state,
    locale,
    openPaywall,
    saveExamDraft,
    submitExam,
    toggleBookmark,
  } = useApp();

  const [selectedMode, setSelectedMode] = useState<ExamMode>(initialMode);
  const [selectedSection, setSelectedSection] = useState<ExamSection>('core');
  const [customSections, setCustomSections] = useState<ExamSection[]>(() =>
    state.studyGoal.targetSections.length > 0
      ? state.studyGoal.targetSections
      : ['core', 'type2'],
  );
  const [durationSec, setDurationSec] = useState<number | null>(
    initialMode === 'universal' ? 7200 : null,
  );
  const [navigatorOpen, setNavigatorOpen] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [latestResult, setLatestResult] = useState<ExamResult | null>(null);
  const [draftClearedNotice, setDraftClearedNotice] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const autoSubmittedSessionRef = useRef<string | null>(null);

  const isEs = locale === 'es';
  const draft = state.activeExamDraft;

  const draftMissingQuestion = useMemo(() => {
    if (!hydrated || !draft || questions.length === 0) return false;
    return draft.questionIds.some((id) => !questionsById[id]);
  }, [draft, hydrated, questions.length, questionsById]);

  useEffect(() => {
    if (!draftMissingQuestion) return;
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      saveExamDraft(null);
      setDraftClearedNotice(true);
    });
    return () => {
      active = false;
    };
  }, [draftMissingQuestion, saveExamDraft]);

  useEffect(() => {
    if (!draft || draft.durationSec === null) return;
    const id = window.setInterval(() => {
      const currentNow = Date.now();
      setNowMs(currentNow);
      const rem = computeRemainingSeconds(
        draft.startedAt,
        draft.durationSec,
        currentNow,
      );
      if (
        rem === 0 &&
        autoSubmittedSessionRef.current !== draft.sessionId
      ) {
        autoSubmittedSessionRef.current = draft.sessionId;
        const result = submitExam(draft);
        if (draft.mode === 'diagnostic') {
          trackFunnelEvent('diagnostic_completed');
        }
        setLatestResult(result);
        setConfirmSubmitOpen(false);
        setNavigatorOpen(false);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [draft, submitExam]);

  const handleModeSelect = (nextMode: ExamMode) => {
    if (
      (nextMode === 'section' ||
        nextMode === 'custom' ||
        nextMode === 'universal') &&
      !entitlement.isPro
    ) {
      openPaywall();
      return;
    }
    setSelectedMode(nextMode);
    setDurationSec(nextMode === 'universal' ? 7200 : null);
  };

  const handleToggleCustomSection = (sec: ExamSection) => {
    setCustomSections((prev) => {
      const exists = prev.includes(sec);
      const next = exists ? prev.filter((s) => s !== sec) : [...prev, sec];
      return next.length === 0 ? prev : ALL_SECTIONS.filter((s) => next.includes(s));
    });
  };

  const handleStartExam = () => {
    if (
      (selectedMode === 'section' ||
        selectedMode === 'custom' ||
        selectedMode === 'universal') &&
      !entitlement.isPro
    ) {
      openPaywall();
      return;
    }
    const newDraft = buildExamDraft({
      mode: selectedMode,
      section: selectedSection,
      sections: selectedMode === 'custom' ? customSections : undefined,
      allQuestions: questions,
      durationSec,
    });
    if (newDraft.questionIds.length === 0) return;
    setLatestResult(null);
    setDraftClearedNotice(false);
    saveExamDraft(newDraft);
    if (selectedMode === 'diagnostic') {
      trackFunnelEvent('diagnostic_started');
    }
  };

  const handleFinalizeExam = (activeDraft: ActiveExamDraft) => {
    autoSubmittedSessionRef.current = activeDraft.sessionId;
    const result = submitExam(activeDraft);
    if (activeDraft.mode === 'diagnostic') {
      trackFunnelEvent('diagnostic_completed');
    }
    setLatestResult(result);
    setConfirmSubmitOpen(false);
    setNavigatorOpen(false);
  };

  // RESULTS SCREEN
  if (latestResult && !draft) {
    const missedIdsParam = encodeURIComponent(latestResult.missedQuestionIds.join(','));
    const totalCorrect = latestResult.sectionGrades.reduce((s, g) => s + g.correct, 0);
    const totalQuestions = latestResult.sectionGrades.reduce((s, g) => s + g.total, 0);
    const overallPct =
      totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
    const failedSections = latestResult.sectionGrades
      .filter((g) => !g.passed)
      .map((g) => SECTION_LABELS[g.section]);
    const missedCount = latestResult.missedQuestionIds.length;

    return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 sm:p-7">
          <div className="flex flex-col-reverse items-center justify-between gap-6 sm:flex-row">
            <div className="w-full space-y-3 text-center sm:text-left">
              <span
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold ${
                  latestResult.passed
                    ? 'bg-[var(--success-soft)] text-[var(--success)]'
                    : 'bg-[var(--error-soft)] text-[var(--error)]'
                }`}
              >
                {latestResult.passed ? (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{latestResult.passed ? 'PASSED' : 'NOT PASSED'}</span>
              </span>

              <h1 className="text-2xl font-bold text-[var(--ink-primary)]">
                {latestResult.mode === 'diagnostic'
                  ? isEs
                    ? 'Resultado Quiz Rápido (20 Q)'
                    : 'Quick Check Results'
                  : latestResult.mode === 'section'
                    ? isEs
                      ? 'Resultado de Sección'
                      : 'Section Exam Results'
                    : latestResult.mode === 'custom'
                      ? isEs
                        ? 'Resultado Retoma'
                        : 'Retake Exam Results'
                      : isEs
                        ? 'Resultado Universal'
                        : 'Universal Exam Results'}
              </h1>

              <p className="font-mono text-sm font-semibold text-[var(--ink-secondary)] tabular-nums">
                {totalCorrect}/{totalQuestions} {isEs ? 'correctas' : 'correct'} · 70%{' '}
                {isEs ? 'mínimo por sección' : 'per section to pass'}
              </p>

              <div className="flex flex-wrap justify-center gap-2.5 pt-1 sm:justify-start">
                {latestResult.missedQuestionIds.length > 0 && (
                  <Link
                    href={`/study?ids=${missedIdsParam}`}
                    className="tactile-press inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
                  >
                    {isEs
                      ? `Repasar Errores (${latestResult.missedQuestionIds.length})`
                      : `Review Missed (${latestResult.missedQuestionIds.length})`}
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => setLatestResult(null)}
                  className="tactile-press min-h-[48px] rounded-xl border border-[var(--border-strong)] bg-[var(--canvas)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover-surface"
                >
                  {isEs ? 'Nuevo Examen' : 'New Exam'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const examModeLabel =
                      latestResult.mode === 'diagnostic'
                        ? isEs
                          ? 'Quiz Rápido (20 Q)'
                          : 'Quick Check (20 Q)'
                        : latestResult.mode === 'section'
                          ? isEs
                            ? 'Examen de Sección'
                            : 'Section Mock Exam'
                          : latestResult.mode === 'custom'
                            ? isEs
                              ? 'Examen de Retoma'
                              : 'Retake Mock Exam'
                            : isEs
                              ? 'Simulacro Universal (100 Q)'
                              : 'Universal 100-Q Mock';
                    const sectionSummary = latestResult.sectionGrades
                      .map(
                        (sg) =>
                          `${SECTION_LABELS[sg.section]} ${sg.correct}/${sg.total}`,
                      )
                      .join(' · ');
                    const refTag = myReferral?.code ?? 'share_diag';
                    const shareUrl = `https://www.cert608.com/exam?mode=diagnostic&ref=${encodeURIComponent(refTag)}`;
                    const referralNote = myReferral?.code
                      ? isEs
                        ? ` Usa mi enlace para $5 menos en el Pase de 90 días: ${shareUrl}`
                        : ` Get $5 off the 90-Day Pass with my link: ${shareUrl}`
                      : ` ${shareUrl}`;
                    const shareText = isEs
                      ? `Saqué ${totalCorrect}/${totalQuestions} (${overallPct}%) en el ${examModeLabel} EPA 608 (2027) de Cert608 (${sectionSummary}). Pruébalo gratis sin registro.${referralNote}`
                      : `I scored ${totalCorrect}/${totalQuestions} (${overallPct}%) on the ${examModeLabel} (2027 EPA 608) on Cert608 (${sectionSummary}). Try the free 20-Q quiz with no signup.${referralNote}`;
                    trackFunnelEvent('score_shared');
                    try {
                      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
                        await navigator.share({
                          title: 'Cert608 EPA 608 Score',
                          text: shareText,
                          url: shareUrl,
                        });
                        return;
                      }
                      await navigator.clipboard?.writeText(shareText);
                      setShareCopied(true);
                      window.setTimeout(() => setShareCopied(false), 1800);
                    } catch {
                      // Ignore user-cancelled share sheet
                    }
                  }}
                  className="tactile-press inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover-surface"
                >
                  {shareCopied ? (
                    <Check className="h-4 w-4 text-[var(--success)]" aria-hidden="true" />
                  ) : (
                    <Share2 className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                  )}
                  <span>
                    {shareCopied
                      ? isEs
                        ? 'Enlace Copiado'
                        : 'Link Copied'
                      : isEs
                        ? 'Compartir Puntaje'
                        : 'Share Score'}
                  </span>
                </button>
              </div>
            </div>

            <ReadinessGaugeSvg
              value={overallPct}
              label={`${totalCorrect}/${totalQuestions}`}
              passMark={70}
              size={148}
            />
          </div>

          {/* Earned Certifications */}
          <div className="mt-5 rounded-xl bg-[var(--surface-soft)] p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--ink-primary)]">
              <Award className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              <span>
                {isEs
                  ? 'Certificaciones ganadas (Core + Tipo)'
                  : 'Certifications Earned (Core + Type)'}
              </span>
            </div>
            {latestResult.earnedCertifications.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {latestResult.earnedCertifications.map((cert) => (
                  <span
                    key={cert}
                    className="rounded-lg bg-[var(--success-soft)] px-3 py-1 text-xs font-bold text-[var(--success)]"
                  >
                    {cert}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                {isEs
                  ? 'Core debe alcanzar 70% para ganar cualquier Tipo.'
                  : 'Core must reach 70% to earn any Type certification.'}
              </p>
            )}
          </div>

          {entitlement.isPro && myReferral?.eligible && myReferral.code && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] px-4 py-2.5 text-xs">
              <div className="flex items-center gap-2 text-[var(--ink-secondary)]">
                <Gift className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                <span>
                  {isEs
                    ? `Tu código ${myReferral.code}: da $5 a tus compañeros y recibe $5 de reembolso.`
                    : `Classmate Cashback (${myReferral.code}): give $5 off, get $5 refunded per friend.`}
                </span>
              </div>
              <Link
                href="/refer"
                className="font-bold text-[var(--accent)] hover:underline"
              >
                {isEs ? 'Ver Recompensas →' : 'Open Referrals →'}
              </Link>
            </div>
          )}
        </div>

        {!entitlement.isPro && (
          <div className="rounded-2xl border-2 border-[var(--accent)] bg-[var(--accent-soft)] p-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                  {isEs ? 'Siguiente Paso Recomendado' : 'Recommended Next Step'}
                </p>
                <h2 className="text-base font-bold text-[var(--ink-primary)] sm:text-lg">
                  {failedSections.length > 0
                    ? isEs
                      ? `Refuerza ${failedSections.join(', ')} antes del examen real`
                      : `Lock in ${failedSections.join(', ')} before test day`
                    : isEs
                      ? 'Buen inicio — ahora entrena con el banco completo de 640 preguntas'
                      : 'Strong start — now train on the full 640-question 2027 bank'}
                </h2>
                <p className="text-xs leading-relaxed text-[var(--ink-secondary)] sm:text-sm">
                  {isEs
                    ? `Este quiz solo cubre 20 preguntas de muestra${missedCount > 0 ? ` (${missedCount} errores guardados en tu Mazo de Errores)` : ''}. Desbloquea las 640 preguntas EN/ES actualizadas a A2L 2027, Audio Cram para la van, Tabla 1 Speed Drill y simulacros de 100 preguntas. Un solo pago desde $12.99 (sin suscripciones).`
                    : `This quiz only samples 20 preview questions${missedCount > 0 ? ` (${missedCount} missed questions saved to your Mistakes Deck)` : ''}. Unlock all 640 EN + ES questions updated for the Jan 1, 2027 A2L bank, Mistakes Deck mastery, Van Audio Cram, Table 1 Speed Drill, and offline study — one-time pass from $12.99 (no subscription, less than a retest fee).`}
                </p>
              </div>
              <button
                type="button"
                onClick={openPaywall}
                className="tactile-press min-h-[48px] shrink-0 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
              >
                {isEs
                  ? 'Desbloquear Banco (640 Q) — $12.99'
                  : 'Unlock Full 640-Q Bank — From $12.99'}
              </button>
            </div>
          </div>
        )}

        {/* Section Breakdown */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {latestResult.sectionGrades.map((sg) => {
            const pct = sg.total > 0 ? Math.round((sg.correct / sg.total) * 100) : 0;
            return (
              <div
                key={sg.section}
                className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <SectionEquipmentIcon section={sg.section} className="h-8 w-8 shrink-0" />
                    <div>
                      <h2 className="text-sm font-bold text-[var(--ink-primary)]">
                        {SECTION_LABELS[sg.section]}
                      </h2>
                      <p className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                        {sg.correct}/{sg.total} ({pct}%)
                      </p>
                    </div>
                  </div>
                  <span
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                      sg.passed
                        ? 'bg-[var(--success-soft)] text-[var(--success)]'
                        : 'bg-[var(--error-soft)] text-[var(--error)]'
                    }`}
                  >
                    {sg.passed ? 'PASS' : 'FAIL'}
                  </span>
                </div>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-soft)]">
                  <div
                    className={`h-full rounded-full ${
                      sg.passed ? 'bg-[var(--success)]' : 'bg-[var(--error)]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Topic accuracy bars */}
        <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5">
          <h2 className="text-base font-bold text-[var(--ink-primary)]">
            {isEs ? 'Por Tema' : 'By Topic'}
          </h2>
          <div className="mt-3 space-y-3 text-xs">
            {latestResult.topicBreakdown.map((item) => {
              const pct = Math.round((item.correct / item.total) * 100);
              return (
                <div key={item.topic} className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[var(--ink-primary)]">
                      {item.topic}
                    </span>
                    <span className="font-mono font-bold text-[var(--ink-secondary)] tabular-nums">
                      {item.correct}/{item.total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-soft)]">
                    <div
                      className={`h-full rounded-full ${
                        pct >= 70 ? 'bg-[var(--success)]' : 'bg-[var(--warning)]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // ACTIVE EXAM INTERFACE
  if (draft && !draftMissingQuestion) {
    const safeIdx = Math.min(draft.currentIndex, draft.questionIds.length - 1);
    const currentId = draft.questionIds[safeIdx];
    const currentQ = currentId ? questionsById[currentId] : undefined;
    const remainingSec = computeRemainingSeconds(
      draft.startedAt,
      draft.durationSec,
      nowMs,
    );
    const answeredCount = Object.keys(draft.answers).length;
    const unansweredCount = draft.questionIds.length - answeredCount;
    const flaggedCount = draft.flagged.length;
    const progressPercent = Math.round(((safeIdx + 1) / draft.questionIds.length) * 100);

    const setIndex = (idx: number) => {
      saveExamDraft({
        ...draft,
        currentIndex: Math.max(0, Math.min(draft.questionIds.length - 1, idx)),
      });
    };

    const handleAnswer = (optId: OptionId) => {
      if (!currentQ) return;
      saveExamDraft({
        ...draft,
        answers: {
          ...draft.answers,
          [currentQ.id]: optId,
        },
      });
    };

    const handleToggleFlag = () => {
      if (!currentQ) return;
      const exists = draft.flagged.includes(currentQ.id);
      saveExamDraft({
        ...draft,
        flagged: exists
          ? draft.flagged.filter((id) => id !== currentQ.id)
          : [...draft.flagged, currentQ.id],
      });
    };

    const requestSubmit = () => {
      if (unansweredCount > 0 || flaggedCount > 0) {
        setConfirmSubmitOpen(true);
      } else {
        handleFinalizeExam(draft);
      }
    };

    return (
      <div className="space-y-4">
        {/* Single-row Exam HUD */}
        <div className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)]">
          <div className="h-1.5 w-full bg-[var(--surface-soft)]">
            <div
              className="h-full bg-[var(--accent)] transition-all duration-300 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <span className="text-sm font-bold text-[var(--ink-primary)]">
              {draft.mode === 'diagnostic'
                ? '20-Q Quiz'
                : draft.mode === 'section'
                  ? `${SECTION_LABELS[draft.sections[0] ?? 'core']} Exam`
                  : draft.mode === 'custom'
                    ? draft.sections.map((s) => SECTION_LABELS[s]).join(' + ')
                    : 'Universal 100-Q'}
            </span>

            <div className="flex items-center gap-2">
              {remainingSec !== null && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-mono text-sm font-bold tabular-nums ${
                    remainingSec <= 120
                      ? 'bg-[var(--error-soft)] text-[var(--error)]'
                      : 'bg-[var(--surface-soft)] text-[var(--ink-primary)]'
                  }`}
                >
                  <Clock className="h-4 w-4" aria-hidden="true" />
                  {formatTimer(remainingSec)}
                </span>
              )}
              <button
                type="button"
                onClick={() => setNavigatorOpen(true)}
                className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 font-mono text-xs font-bold text-[var(--ink-primary)] hover-surface tabular-nums"
              >
                <Grid className="h-4 w-4" aria-hidden="true" />
                <span>
                  {answeredCount}/{draft.questionIds.length}
                </span>
              </button>
              <button
                type="button"
                onClick={requestSubmit}
                className="tactile-press min-h-[44px] rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
              >
                {isEs ? 'Terminar' : 'Finish'}
              </button>
            </div>
          </div>
        </div>

        {currentQ && (
          <QuestionCard
            key={currentQ.id}
            question={currentQ}
            optionOrder={draft.optionOrder[currentQ.id]}
            selectedOptionId={draft.answers[currentQ.id]}
            onSelectOption={handleAnswer}
            showFeedback={false}
            isBookmarked={state.bookmarks.includes(currentQ.id)}
            onToggleBookmark={() => toggleBookmark(currentQ.id)}
            isFlagged={draft.flagged.includes(currentQ.id)}
            onToggleFlag={handleToggleFlag}
            questionNumberLabel={`${safeIdx + 1} / ${draft.questionIds.length}`}
          />
        )}

        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={safeIdx === 0}
            onClick={() => setIndex(safeIdx - 1)}
            className="tactile-press inline-flex min-h-[52px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--card)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover-surface disabled:opacity-45 sm:flex-initial sm:px-6"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            <span>{isEs ? 'Anterior' : 'Previous'}</span>
          </button>

          {safeIdx < draft.questionIds.length - 1 ? (
            <button
              type="button"
              onClick={() => setIndex(safeIdx + 1)}
              className="tactile-press inline-flex min-h-[52px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] sm:flex-initial sm:px-6"
            >
              <span>{isEs ? 'Siguiente' : 'Next'}</span>
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={requestSubmit}
              className="tactile-press inline-flex min-h-[52px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] sm:flex-initial sm:px-6"
            >
              <span>{isEs ? 'Enviar Examen' : 'Submit Exam'}</span>
            </button>
          )}
        </div>

        {/* Question Navigator Drawer */}
        {navigatorOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Question navigator"
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 sm:items-center sm:p-4"
          >
            <div className="max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 sm:rounded-2xl">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-[var(--ink-primary)]">
                    {isEs ? 'Mapa de Preguntas' : 'Question Grid'}
                  </h2>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] font-medium text-[var(--ink-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[var(--accent)]" />
                      {isEs ? 'Actual' : 'Current'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[var(--accent-soft)] border border-[var(--border-strong)]" />
                      {answeredCount} {isEs ? 'hechas' : 'done'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Flag className="h-3 w-3 text-[var(--warning)]" fill="currentColor" aria-hidden="true" />
                      {flaggedCount} {isEs ? 'marcadas' : 'flagged'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setNavigatorOpen(false)}
                  aria-label="Close navigator"
                  className="tactile-press flex h-11 w-11 items-center justify-center rounded-xl text-[var(--ink-secondary)] hover-surface"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-6">
                {draft.questionIds.map((qId, idx) => {
                  const answered = Boolean(draft.answers[qId]);
                  const flagged = draft.flagged.includes(qId);
                  const active = idx === safeIdx;
                  return (
                    <button
                      key={qId}
                      type="button"
                      onClick={() => {
                        setIndex(idx);
                        setNavigatorOpen(false);
                      }}
                      className={`tactile-press relative flex min-h-[48px] items-center justify-center rounded-xl border font-mono text-sm font-bold tabular-nums ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                          : answered
                            ? 'border-[var(--border-strong)] bg-[var(--accent-soft)] text-[var(--ink-primary)]'
                            : 'border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink-secondary)]'
                      }`}
                    >
                      <span>{idx + 1}</span>
                      {flagged && (
                        <Flag
                          className="absolute right-1 top-1 h-2.5 w-2.5 text-[var(--warning)]"
                          fill="currentColor"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 flex justify-between gap-3 border-t border-[var(--border-hairline)] pt-4">
                <button
                  type="button"
                  onClick={() => {
                    saveExamDraft(null);
                    setNavigatorOpen(false);
                  }}
                  className="tactile-press min-h-[48px] rounded-xl border border-[var(--border-hairline)] px-4 text-xs font-semibold text-[var(--error)] hover-surface"
                >
                  {isEs ? 'Salir sin guardar' : 'Quit Exam'}
                </button>
                <button
                  type="button"
                  onClick={requestSubmit}
                  className="tactile-press min-h-[48px] rounded-xl bg-[var(--accent)] px-5 text-xs font-semibold text-[var(--accent-ink)]"
                >
                  {isEs ? 'Enviar Examen' : 'Submit Exam'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Submit confirmation dialog */}
        {confirmSubmitOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-submit-title"
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 sm:items-center sm:p-4"
          >
            <div className="w-full max-w-md rounded-t-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 shadow-xl sm:rounded-2xl">
              <h2
                id="confirm-submit-title"
                className="text-lg font-bold text-[var(--ink-primary)]"
              >
                {isEs ? '¿Enviar examen ahora?' : 'Submit Exam Now?'}
              </h2>
              <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                {unansweredCount} {isEs ? 'sin responder' : 'unanswered'} · {flaggedCount}{' '}
                {isEs ? 'marcadas' : 'flagged'}.
              </p>
              <div className="mt-5 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmSubmitOpen(false)}
                  className="tactile-press min-h-[48px] flex-1 rounded-xl border border-[var(--border-hairline)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover-surface"
                >
                  {isEs ? 'Seguir' : 'Keep Going'}
                </button>
                <button
                  type="button"
                  onClick={() => handleFinalizeExam(draft)}
                  className="tactile-press min-h-[48px] flex-1 rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)]"
                >
                  {isEs ? 'Enviar' : 'Submit'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  const modeCards = [
    {
      id: 'diagnostic' as const,
      count: '20 Q',
      title: isEs ? 'Quiz Rápido' : 'Quick Check',
      desc: isEs ? '5 por sección · Gratis' : '5 per section · Free',
      free: true,
    },
    {
      id: 'section' as const,
      count: '25 Q',
      title: isEs ? '1 Sección' : '1 Section',
      desc: isEs ? 'Meta 70% (18/25)' : '70% pass (18/25)',
      free: false,
    },
    {
      id: 'custom' as const,
      count: isEs ? 'Mix' : 'Pick',
      title: isEs ? 'Retoma' : 'Retake Mix',
      desc: isEs ? 'Elige tus secciones' : 'Pick your sections',
      free: false,
    },
    {
      id: 'universal' as const,
      count: '100 Q',
      title: 'Universal',
      desc: isEs ? '4 secciones · 25 c/u' : 'All 4 sections · 25 ea',
      free: false,
    },
  ];

  // EXAM SETUP SCREEN
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[var(--ink-primary)] sm:text-2xl">
          {isEs ? 'Simulador de Examen' : 'Mock Exam'}
        </h1>
        <p className="mt-1 text-xs text-[var(--ink-secondary)] sm:text-sm">
          {isEs
            ? '70% mínimo por sección · Sin ayuda en vivo'
            : '70% pass mark per section · Real test rules'}
        </p>
      </div>

      {draftClearedNotice && (
        <div
          role="status"
          className="rounded-xl border border-[var(--border-hairline)] bg-[var(--warning-soft)] p-4 text-xs font-medium text-[var(--warning)]"
        >
          Your previous Pro exam draft was cleared.
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {modeCards.map((mc) => {
          const active = selectedMode === mc.id;
          return (
            <button
              key={mc.id}
              type="button"
              onClick={() => handleModeSelect(mc.id)}
              className={`tactile-press flex flex-col justify-between rounded-2xl border p-4 text-left sm:p-5 ${
                active
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                  : 'border-[var(--border-hairline)] bg-[var(--card)] hover-surface'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-mono text-2xl font-bold tracking-tight text-[var(--ink-primary)] tabular-nums">
                  {mc.count}
                </span>
                {mc.free ? (
                  <span className="rounded-md bg-[var(--success-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--success)]">
                    {isEs ? 'Gratis' : 'Free'}
                  </span>
                ) : (
                  !entitlement.isPro && (
                    <Lock className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />
                  )
                )}
              </div>
              <div className="mt-3">
                <p className="text-sm font-bold text-[var(--ink-primary)]">
                  {mc.title}
                </p>
                <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                  {mc.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {selectedMode === 'custom' && (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4">
          <p className="text-xs font-bold text-[var(--ink-primary)]">
            {isEs ? 'Elige secciones (25 Q c/u)' : 'Pick Sections (25 Q each)'}
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {ALL_SECTIONS.map((sec) => {
              const active = customSections.includes(sec);
              return (
                <button
                  key={sec}
                  type="button"
                  onClick={() => handleToggleCustomSection(sec)}
                  className={`tactile-press inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold ${
                    active
                      ? 'border-2 border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink-secondary)] hover-surface'
                  }`}
                >
                  <SectionEquipmentIcon section={sec} className="h-5 w-5 shrink-0" />
                  <span>{SECTION_LABELS[sec]}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {selectedMode === 'section' && (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4">
          <p className="text-xs font-bold text-[var(--ink-primary)]">
            {isEs ? 'Elige 1 Sección' : 'Pick 1 Section'}
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {ALL_SECTIONS.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setSelectedSection(sec)}
                className={`tactile-press inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold ${
                  selectedSection === sec
                    ? 'border-2 border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink-secondary)] hover-surface'
                }`}
              >
                <SectionEquipmentIcon section={sec} className="h-5 w-5 shrink-0" />
                <span>{SECTION_LABELS[sec]}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:flex-row sm:items-center sm:p-5">
        <div>
          <p className="text-xs font-bold text-[var(--ink-primary)]">
            {isEs ? 'Temporizador' : 'Timer'}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {TIMER_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setDurationSec(preset.seconds)}
                className={`tactile-press min-h-[42px] rounded-xl px-3.5 text-xs font-semibold ${
                  durationSec === preset.seconds
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'border border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink-secondary)] hover-surface'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          disabled={!hydrated || questions.length === 0}
          onClick={handleStartExam}
          className="tactile-press inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-6 text-base font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-50 sm:w-auto"
        >
          <Play className="h-5 w-5" aria-hidden="true" />
          <span>{isEs ? 'Iniciar Examen' : 'Start Exam'}</span>
        </button>
      </div>
    </div>
  );
}

export function ExamWorkspaceClient() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-8 text-center text-sm text-[var(--ink-muted)]">
          Loading...
        </div>
      }
    >
      <ExamWorkspace />
    </Suspense>
  );
}
