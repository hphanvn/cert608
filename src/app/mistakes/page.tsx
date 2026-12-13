'use client';

import { useMemo, useState } from 'react';
import { CheckCircle2, Lock, Play } from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { QuestionCard } from '@/components/QuestionCard';
import { SECTION_LABELS } from '@/data/regulatoryConstants';
import { deterministicOptionOrder } from '@/lib/examEngine';
import type { OptionId } from '@/types/exam';

function MasteryDots({ count }: { count: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--surface-soft)] px-2.5 py-1.5"
      aria-label={`${count} of 2 sessions mastered`}
      title={`${count}/2 sessions`}
    >
      {[0, 1].map((idx) => (
        <span
          key={idx}
          className={`h-2.5 w-2.5 rounded-full ${
            idx < count
              ? 'bg-[var(--success)]'
              : 'border border-[var(--border-strong)] bg-transparent'
          }`}
        />
      ))}
    </span>
  );
}

export default function MistakesPage() {
  const {
    hydrated,
    questionsById,
    entitlement,
    state,
    locale,
    openPaywall,
    recordAttempt,
    toggleBookmark,
  } = useApp();

  const [reviewing, setReviewing] = useState(false);
  const [sessionId, setSessionId] = useState(() => crypto.randomUUID());
  const [reviewQueue, setReviewQueue] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, OptionId>>({});

  const isEs = locale === 'es';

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
        {isEs ? 'Cargando errores...' : 'Loading Mistakes Deck...'}
      </div>
    );
  }

  if (!entitlement.isPro) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-bold text-[var(--ink-primary)] sm:text-2xl">
          {isEs ? 'Mazo de Errores' : 'Mistakes Deck'}
        </h1>
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 sm:p-6">
          <div className="flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--warning-soft)] text-[var(--warning)]">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold text-[var(--ink-primary)]">
                {activeItems.length === 0
                  ? isEs
                    ? 'Sin errores guardados aún'
                    : 'No missed questions yet'
                  : isEs
                    ? `${activeItems.length} errores listos para repasar`
                    : `${activeItems.length} missed question${activeItems.length === 1 ? '' : 's'} queued`}
              </h2>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                {isEs
                  ? 'Desbloquea Pro para repasar cada fallo hasta acertar 2 veces.'
                  : 'Upgrade to Pro to drill missed questions until you get each right twice.'}
              </p>
              <button
                type="button"
                onClick={openPaywall}
                className="tactile-press mt-4 inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
              >
                {isEs ? 'Desbloquear Pro' : 'Unlock with Pro'}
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
          <p className="text-sm font-semibold text-[var(--ink-primary)]">
            {isEs ? 'Repaso completado.' : 'Review finished.'}
          </p>
          <button
            type="button"
            onClick={() => setReviewing(false)}
            className="tactile-press mt-4 min-h-[48px] rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)]"
          >
            {isEs ? 'Volver' : 'Back to Deck'}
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
    const progressPercent = Math.round(((currentIndex + 1) / reviewQueue.length) * 100);

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-bold text-[var(--ink-primary)]">
              {isEs ? 'Repaso de Errores' : 'Mistakes Review'}
            </h1>
            <MasteryDots count={currentProgress ? currentProgress.consecutiveCorrectSessions : 2} />
          </div>
          <button
            type="button"
            onClick={() => setReviewing(false)}
            className="tactile-press min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--card)] px-4 text-xs font-semibold text-[var(--ink-primary)] hover-surface"
          >
            {isEs ? 'Salir' : 'Exit'}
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
          questionNumberLabel={`${currentIndex + 1} / ${reviewQueue.length}`}
          progressPercent={progressPercent}
          showPtButton
        />

        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            className="tactile-press min-h-[52px] flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--card)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover-surface disabled:opacity-45 sm:flex-initial sm:px-6"
          >
            {isEs ? 'Anterior' : 'Previous'}
          </button>
          {currentIndex < reviewQueue.length - 1 ? (
            <button
              type="button"
              onClick={() => setCurrentIndex((i) => i + 1)}
              className="tactile-press min-h-[52px] flex-1 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)] sm:flex-initial sm:px-6"
            >
              {isEs ? 'Siguiente' : 'Next'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setReviewing(false)}
              className="tactile-press min-h-[52px] flex-1 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)] sm:flex-initial sm:px-6"
            >
              {isEs ? 'Terminar' : 'Finish'}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[var(--ink-primary)] sm:text-2xl">
            {isEs ? 'Mazo de Errores' : 'Mistakes Deck'}
          </h1>
          <p className="text-xs text-[var(--ink-secondary)]">
            {isEs
              ? 'Acierta 2 sesiones seguidas para limpiar cada pregunta.'
              : 'Get each right twice across separate sessions to clear it.'}
          </p>
        </div>
        {activeItems.length > 0 && (
          <button
            type="button"
            onClick={startReviewSession}
            className="tactile-press inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] sm:w-auto"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>
              {isEs ? `Repasar (${activeItems.length})` : `Start Review (${activeItems.length})`}
            </span>
          </button>
        )}
      </div>

      {activeItems.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-8 text-center">
          <CheckCircle2
            className="mx-auto h-10 w-10 text-[var(--success)]"
            aria-hidden="true"
          />
          <h2 className="mt-3 text-base font-bold text-[var(--ink-primary)]">
            {isEs ? 'Todo Limpio' : 'All Clear'}
          </h2>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            {isEs
              ? 'Las preguntas que falles aparecerán aquí.'
              : 'Questions you miss in Practice or Exam appear here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {activeItems.map((item) => {
            const q = questionsById[item.questionId];
            if (!q) return null;
            return (
              <div
                key={item.questionId}
                className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-md bg-[var(--surface-soft)] px-2 py-0.5 font-semibold text-[var(--ink-secondary)]">
                      {SECTION_LABELS[q.section]}
                    </span>
                    <span className="font-mono text-[var(--ink-muted)]">
                      {item.wrongCount}× {isEs ? 'fallo' : 'missed'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-medium text-[var(--ink-primary)]">
                    {q.stem}
                  </p>
                </div>

                <MasteryDots count={item.consecutiveCorrectSessions} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
