'use client';

import { useMemo, useState } from 'react';
import { CheckCircle2, Layers, Lock, Play } from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { QuestionCard } from '@/components/QuestionCard';
import { SECTION_LABELS } from '@/data/regulatoryConstants';
import { deterministicOptionOrder } from '@/lib/examEngine';
import type { OptionId } from '@/types/exam';

export default function MistakesPage() {
  const {
    hydrated,
    questionsById,
    entitlement,
    state,
    openPaywall,
    recordAttempt,
    toggleBookmark,
  } = useApp();

  const [reviewing, setReviewing] = useState(false);
  const [sessionId, setSessionId] = useState(() => crypto.randomUUID());
  const [reviewQueue, setReviewQueue] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, OptionId>>({});

  const activeItems = useMemo(() => {
    return Object.values(state.mistakes).sort((a, b) => b.updatedAt - a.updatedAt);
  }, [state.mistakes]);

  const startReviewSession = () => {
    const validIds = activeItems
      .map((item) => item.questionId)
      .filter((id) => Boolean(questionsById[id]));
    if (validIds.length === 0) return;
    setSessionId(crypto.randomUUID());
    setReviewQueue(validIds);
    setCurrentIndex(0);
    setAnswers({});
    setReviewing(true);
  };

  if (!hydrated) {
    return (
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-8 text-center text-sm text-[var(--ink-muted)]">
        Loading Mistakes Deck...
      </div>
    );
  }

  if (!entitlement.isPro) {
    return (
      <div className="space-y-5">
        <h1 className="text-xl font-bold text-[var(--ink-primary)] sm:text-2xl">
          Mistakes Deck
        </h1>
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--warning-soft)] text-[var(--warning)]">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold text-[var(--ink-primary)]">
                {activeItems.length === 0
                  ? 'No missed questions tracked yet'
                  : `${activeItems.length} missed question${activeItems.length === 1 ? '' : 's'} queued on this device`}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                Missed questions from your Free Diagnostic and Study sessions are already tracked automatically. Upgrade to Cert608 Pro to drill your Mistakes Deck until you answer each question right across 2 separate sessions.
              </p>
              <button
                type="button"
                onClick={openPaywall}
                className="tactile-press mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
              >
                Unlock Mistakes Deck with Pro
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (reviewing && reviewQueue.length > 0) {
    const qId = reviewQueue[Math.min(currentIndex, reviewQueue.length - 1)];
    const q = qId ? questionsById[qId] : undefined;

    if (!q) {
      return (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-6 text-center">
          <p className="text-sm font-medium text-[var(--ink-primary)]">
            Mistake review session finished.
          </p>
          <button
            type="button"
            onClick={() => setReviewing(false)}
            className="tactile-press mt-4 min-h-[44px] rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)]"
          >
            Back to Mistakes Deck
          </button>
        </div>
      );
    }

    const handleSelect = (optId: OptionId) => {
      if (answers[q.id]) return;
      setAnswers((prev) => ({ ...prev, [q.id]: optId }));
      recordAttempt({
        questionId: q.id,
        section: q.section,
        correct: optId === q.correctOptionId,
        sessionId,
        mode: 'mistakes',
        ts: Date.now(),
      });
    };

    const currentProgress = state.mistakes[q.id];

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-lg font-bold text-[var(--ink-primary)]">
              Mistakes Review Session
            </h1>
            <p className="text-xs text-[var(--ink-muted)]">
              Mastery status:{' '}
              {currentProgress
                ? `${currentProgress.consecutiveCorrectSessions}/2 sessions mastered`
                : 'Cleared from deck (2/2)'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setReviewing(false)}
            className="tactile-press min-h-[44px] rounded-xl border border-[var(--border-hairline)] px-4 text-xs font-semibold text-[var(--ink-primary)] hover-surface"
          >
            Exit Session
          </button>
        </div>

        <QuestionCard
          key={q.id}
          question={q}
          optionOrder={deterministicOptionOrder(sessionId, q.id)}
          selectedOptionId={answers[q.id]}
          onSelectOption={handleSelect}
          showFeedback={Boolean(answers[q.id])}
          isBookmarked={state.bookmarks.includes(q.id)}
          onToggleBookmark={() => toggleBookmark(q.id)}
          questionNumberLabel={`Review ${currentIndex + 1} of ${reviewQueue.length}`}
        />

        <div className="flex items-center justify-between">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            className="tactile-press min-h-[44px] rounded-xl border border-[var(--border-hairline)] px-4 text-sm font-medium text-[var(--ink-primary)] hover-surface disabled:opacity-45"
          >
            Previous
          </button>
          {currentIndex < reviewQueue.length - 1 ? (
            <button
              type="button"
              onClick={() => setCurrentIndex((i) => i + 1)}
              className="tactile-press min-h-[44px] rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)]"
            >
              Next Question
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setReviewing(false)}
              className="tactile-press min-h-[44px] rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)]"
            >
              Finish Review
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[var(--ink-primary)] sm:text-2xl">
            Mistakes Deck
          </h1>
          <p className="text-xs text-[var(--ink-secondary)] sm:text-sm">
            Items clear after answering correctly in 2 distinct sessions. Missing resets progress to 0/2.
          </p>
        </div>
        {activeItems.length > 0 && (
          <button
            type="button"
            onClick={startReviewSession}
            className="tactile-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>Review Mistakes ({activeItems.length})</span>
          </button>
        )}
      </div>

      {activeItems.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-8 text-center">
          <CheckCircle2
            className="mx-auto h-8 w-8 text-[var(--success)]"
            aria-hidden="true"
          />
          <h2 className="mt-3 text-base font-semibold text-[var(--ink-primary)]">
            Mistakes Deck is Clear
          </h2>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Missed questions from Study or Exam runs will automatically appear here for 2-session mastery.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {activeItems.map((item) => {
            const q = questionsById[item.questionId];
            if (!q) return null;
            return (
              <div
                key={item.questionId}
                className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-semibold text-[var(--ink-muted)]">
                      {q.id}
                    </span>
                    <span className="rounded-md bg-[var(--surface-soft)] px-2 py-0.5 font-medium text-[var(--ink-secondary)]">
                      {SECTION_LABELS[q.section]}
                    </span>
                    <span className="text-[var(--ink-muted)]">
                      Missed {item.wrongCount}×
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-medium text-[var(--ink-primary)]">
                    {q.stem}
                  </p>
                </div>

                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 font-mono text-xs font-bold text-[var(--accent)] tabular-nums">
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  {item.consecutiveCorrectSessions}/2 sessions
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
