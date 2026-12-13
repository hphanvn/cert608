'use client';

import Link from 'next/link';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Grid,
  Lock,
  Play,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { QuestionCard } from '@/components/QuestionCard';
import { SECTION_LABELS } from '@/data/regulatoryConstants';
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
  { label: '30 min', seconds: 30 * 60 },
  { label: '1 hour', seconds: 60 * 60 },
  { label: '2 hours', seconds: 2 * 60 * 60 },
  { label: '3 hours', seconds: 3 * 60 * 60 },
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
    state,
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
  const [nowMs, setNowMs] = useState(() => Date.now());
  const autoSubmittedSessionRef = useRef<string | null>(null);

  const draft = state.activeExamDraft;

  // Validate saved draft against currently accessible questions (e.g., if Pro expired)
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

  // Live timer countdown + auto-submit when remaining hits 0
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
  };

  const handleFinalizeExam = (activeDraft: ActiveExamDraft) => {
    autoSubmittedSessionRef.current = activeDraft.sessionId;
    const result = submitExam(activeDraft);
    setLatestResult(result);
    setConfirmSubmitOpen(false);
    setNavigatorOpen(false);
  };

  // RESULTS SCREEN
  if (latestResult && !draft) {
    const missedIdsParam = encodeURIComponent(latestResult.missedQuestionIds.join(','));
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold ${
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
              <h1 className="mt-2.5 text-2xl font-bold text-[var(--ink-primary)]">
                {latestResult.mode === 'diagnostic'
                  ? 'Free 20-Question Diagnostic Results'
                  : latestResult.mode === 'section'
                    ? 'Section Mock Exam Results'
                    : latestResult.mode === 'custom'
                      ? 'Custom Retake Mock Results'
                      : 'Universal Mock Exam Results'}
              </h1>
              {latestResult.mode === 'diagnostic' && (
                <p className="mt-1 text-xs text-[var(--ink-muted)]">
                  Practice indicator, not a pass prediction.
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setLatestResult(null)}
              className="tactile-press min-h-[44px] rounded-xl border border-[var(--border-strong)] bg-[var(--canvas)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover-surface"
            >
              Back to Exam Setup
            </button>
          </div>

          {/* Earned Certifications */}
          <div className="mt-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-soft)] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-primary)]">
              <Award className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              <span>Certifications this score would earn (requires Core + Type)</span>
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
              <p className="mt-1.5 text-xs text-[var(--ink-secondary)]">
                No certifications earned on this attempt (Core must meet its 70% pass mark to earn any Type certification).
              </p>
            )}
          </div>

          {/* Section Breakdown */}
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {latestResult.sectionGrades.map((sg) => (
              <div
                key={sg.section}
                className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] p-4"
              >
                <div>
                  <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
                    {SECTION_LABELS[sg.section]}
                  </h2>
                  <p className="text-xs text-[var(--ink-muted)]">
                    Pass mark: {sg.passMark}/{sg.total} (70% rule)
                  </p>
                </div>
                <div className="text-right">
                  <span className="font-mono text-lg font-bold text-[var(--ink-primary)] tabular-nums">
                    {sg.correct}/{sg.total}
                  </span>
                  <p
                    className={`text-xs font-semibold ${
                      sg.passed ? 'text-[var(--success)]' : 'text-[var(--error)]'
                    }`}
                  >
                    {sg.passed ? 'Pass' : 'Fail'}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Action CTA for missed review */}
          {latestResult.missedQuestionIds.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href={`/study?ids=${missedIdsParam}`}
                className="tactile-press inline-flex min-h-[46px] items-center justify-center rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
              >
                Review Missed Questions ({latestResult.missedQuestionIds.length})
              </Link>
              <Link
                href="/mistakes"
                className="tactile-press inline-flex min-h-[46px] items-center justify-center rounded-xl border border-[var(--border-hairline)] px-4 text-sm font-medium text-[var(--ink-primary)] hover-surface"
              >
                Open Mistakes Deck
              </Link>
            </div>
          )}
        </div>

        {/* Topic accuracy breakdown */}
        <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5">
          <h2 className="text-base font-bold text-[var(--ink-primary)]">
            Topic Accuracy Breakdown
          </h2>
          <div className="mt-3 divide-y divide-[var(--border-hairline)] text-sm">
            {latestResult.topicBreakdown.map((item) => {
              const pct = Math.round((item.correct / item.total) * 100);
              return (
                <div
                  key={item.topic}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <span className="text-[var(--ink-primary)]">{item.topic}</span>
                  <span className="font-mono text-xs font-semibold text-[var(--ink-secondary)] tabular-nums">
                    {item.correct}/{item.total} ({pct}%)
                  </span>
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

    const previewBadges =
      draft.mode !== 'diagnostic'
        ? draft.sections
            .map((sec) => {
              const actual = draft.questionIds.filter(
                (id) => questionsById[id]?.section === sec,
              ).length;
              return actual < 25 ? `${SECTION_LABELS[sec]}: ${actual}/25` : null;
            })
            .filter(Boolean)
        : [];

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
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] px-4 py-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-sm font-bold text-[var(--ink-primary)]">
              {draft.mode === 'diagnostic'
                ? '20-Q Diagnostic'
                : draft.mode === 'section'
                  ? `${SECTION_LABELS[draft.sections[0] ?? 'core']} Mock`
                  : draft.mode === 'custom'
                    ? `Custom Retake (${draft.sections.map((s) => SECTION_LABELS[s]).join(' + ')})`
                    : 'Universal Mock'}
            </span>
            {draft.mode === 'diagnostic' && (
              <span className="rounded-md bg-[var(--surface-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-muted)]">
                Practice indicator, not a pass prediction
              </span>
            )}
            {previewBadges.length > 0 && (
              <span className="rounded-md bg-[var(--warning-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--warning)]">
                Preview pool: {previewBadges.join(' · ')} questions
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {remainingSec !== null && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-mono text-xs font-bold tabular-nums ${
                  remainingSec <= 120
                    ? 'bg-[var(--error-soft)] text-[var(--error)]'
                    : 'bg-[var(--surface-soft)] text-[var(--ink-primary)]'
                }`}
              >
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {formatTimer(remainingSec)}
              </span>
            )}
            <button
              type="button"
              onClick={() => setNavigatorOpen(true)}
              className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 text-xs font-semibold text-[var(--ink-primary)] hover-surface"
            >
              <Grid className="h-4 w-4" aria-hidden="true" />
              <span>
                {answeredCount}/{draft.questionIds.length}
              </span>
            </button>
            <button
              type="button"
              onClick={requestSubmit}
              className="tactile-press min-h-[44px] rounded-xl bg-[var(--accent)] px-3.5 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
            >
              Finish
            </button>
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
            questionNumberLabel={`Question ${safeIdx + 1} of ${draft.questionIds.length}`}
          />
        )}

        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={safeIdx === 0}
            onClick={() => setIndex(safeIdx - 1)}
            className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--card)] px-4 text-sm font-medium text-[var(--ink-primary)] hover-surface disabled:opacity-45"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Previous</span>
          </button>

          {safeIdx < draft.questionIds.length - 1 ? (
            <button
              type="button"
              onClick={() => setIndex(safeIdx + 1)}
              className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={requestSubmit}
              className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
            >
              <span>Submit Exam</span>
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
                    Question Navigator
                  </h2>
                  <p className="text-xs text-[var(--ink-muted)]">
                    {answeredCount} answered · {unansweredCount} remaining · {flaggedCount} flagged
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setNavigatorOpen(false)}
                  aria-label="Close navigator"
                  className="tactile-press flex h-11 w-11 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover-surface"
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
                      className={`tactile-press relative flex min-h-[44px] items-center justify-center rounded-lg border font-mono text-xs font-semibold tabular-nums ${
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
                  className="tactile-press min-h-[44px] rounded-xl border border-[var(--border-hairline)] px-4 text-xs font-semibold text-[var(--error)] hover-surface"
                >
                  Abandon Exam
                </button>
                <button
                  type="button"
                  onClick={requestSubmit}
                  className="tactile-press min-h-[44px] rounded-xl bg-[var(--accent)] px-5 text-xs font-semibold text-[var(--accent-ink)]"
                >
                  Submit Exam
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          >
            <div className="w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 shadow-xl">
              <h2
                id="confirm-submit-title"
                className="text-lg font-bold text-[var(--ink-primary)]"
              >
                Submit Exam Now?
              </h2>
              <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                You have{' '}
                <strong className="text-[var(--ink-primary)]">{unansweredCount} unanswered</strong>{' '}
                and{' '}
                <strong className="text-[var(--ink-primary)]">{flaggedCount} flagged</strong>{' '}
                question(s). Unanswered questions count as wrong.
              </p>
              <div className="mt-5 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmSubmitOpen(false)}
                  className="tactile-press min-h-[44px] flex-1 rounded-xl border border-[var(--border-hairline)] px-4 text-sm font-medium text-[var(--ink-primary)] hover-surface"
                >
                  Keep Reviewing
                </button>
                <button
                  type="button"
                  onClick={() => handleFinalizeExam(draft)}
                  className="tactile-press min-h-[44px] flex-1 rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)]"
                >
                  Submit Now
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // EXAM SETUP SCREEN
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[var(--ink-primary)] sm:text-2xl">
          Mock Exam Simulator
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Draws exclusively from official Section 608 exam-scope questions with shuffled choices and strict 70% grading.
        </p>
      </div>

      {draftClearedNotice && (
        <div
          role="status"
          className="rounded-xl border border-[var(--border-hairline)] bg-[var(--warning-soft)] p-4 text-xs font-medium text-[var(--warning)]"
        >
          Your previous exam draft contained Pro questions that are no longer unlocked and was cleared cleanly.
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => handleModeSelect('diagnostic')}
          className={`tactile-press rounded-2xl border p-5 text-left ${
            selectedMode === 'diagnostic'
              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
              : 'border-[var(--border-hairline)] bg-[var(--card)] hover-surface'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-[var(--ink-primary)]">
              Free 20-Q Diagnostic
            </span>
            <span className="rounded-md bg-[var(--success-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--success)]">
              Free
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
            5 free questions per section (20 total). Practice indicator, not a pass prediction.
          </p>
        </button>

        <button
          type="button"
          onClick={() => handleModeSelect('section')}
          className={`tactile-press rounded-2xl border p-5 text-left ${
            selectedMode === 'section'
              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
              : 'border-[var(--border-hairline)] bg-[var(--card)] hover-surface'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-[var(--ink-primary)]">
              Single Section Mock
            </span>
            {!entitlement.isPro && (
              <Lock className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />
            )}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
            Up to 25 exam-scope questions in Core, Type I, Type II, or Type III. Pass mark: 70%.
          </p>
        </button>

        <button
          type="button"
          onClick={() => handleModeSelect('custom')}
          className={`tactile-press rounded-2xl border p-5 text-left ${
            selectedMode === 'custom'
              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
              : 'border-[var(--border-hairline)] bg-[var(--card)] hover-surface'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-[var(--ink-primary)]">
              Custom Retake Mock
            </span>
            {!entitlement.isPro && (
              <Lock className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />
            )}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
            Pick only the sections you need to pass (e.g., Core + Type II or Type II + III).
          </p>
        </button>

        <button
          type="button"
          onClick={() => handleModeSelect('universal')}
          className={`tactile-press rounded-2xl border p-5 text-left ${
            selectedMode === 'universal'
              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
              : 'border-[var(--border-hairline)] bg-[var(--card)] hover-surface'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-[var(--ink-primary)]">
              Universal Mock Exam
            </span>
            {!entitlement.isPro && (
              <Lock className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />
            )}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
            Up to 100 questions (25/section). Passes only if all 4 sections meet 70% independently.
          </p>
        </button>
      </div>

      {selectedMode === 'custom' && (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4">
          <p className="text-xs font-semibold text-[var(--ink-primary)]">
            Select Sections for Custom Retake (25 Qs each)
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {ALL_SECTIONS.map((sec) => {
              const active = customSections.includes(sec);
              return (
                <button
                  key={sec}
                  type="button"
                  onClick={() => handleToggleCustomSection(sec)}
                  className={`tactile-press min-h-[44px] rounded-xl px-4 text-sm font-medium ${
                    active
                      ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                      : 'border border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink-secondary)] hover-surface'
                  }`}
                >
                  {SECTION_LABELS[sec]}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {selectedMode === 'section' && (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4">
          <p className="text-xs font-semibold text-[var(--ink-primary)]">
            Select Section
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {ALL_SECTIONS.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setSelectedSection(sec)}
                className={`tactile-press min-h-[44px] rounded-xl px-4 text-sm font-medium ${
                  selectedSection === sec
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'border border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink-secondary)] hover-surface'
                }`}
              >
                {SECTION_LABELS[sec]}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:p-5">
        <p className="text-xs font-semibold text-[var(--ink-primary)]">
          Timer Preset (EPA sets no federal time limit; certifying organizations set their own)
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {TIMER_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => setDurationSec(preset.seconds)}
              className={`tactile-press min-h-[44px] rounded-xl px-3.5 text-xs font-semibold sm:text-sm ${
                durationSec === preset.seconds
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'border border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink-secondary)] hover-surface'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={!hydrated || questions.length === 0}
          onClick={handleStartExam}
          className="tactile-press mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-50 sm:w-auto"
        >
          <Play className="h-4 w-4" aria-hidden="true" />
          <span>Start Exam</span>
        </button>
      </div>
    </div>
  );
}

export default function ExamPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-8 text-center text-sm text-[var(--ink-muted)]">
          Loading Exam Simulator...
        </div>
      }
    >
      <ExamWorkspace />
    </Suspense>
  );
}
