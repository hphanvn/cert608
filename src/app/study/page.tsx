'use client';

import { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight, Lock } from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { QuestionCard } from '@/components/QuestionCard';
import { SECTION_LABELS } from '@/data/regulatoryConstants';
import { ALL_SECTIONS, deterministicOptionOrder } from '@/lib/examEngine';
import { filterQuestionsClient } from '@/lib/questionRepository.client';
import type { ExamSection, OptionId, Question } from '@/types/exam';

type SectionFilter = ExamSection | 'all';

function StudyWorkspace() {
  const searchParams = useSearchParams();
  const initialSectionParam = searchParams.get('section');
  const initialSection: SectionFilter =
    initialSectionParam === 'core' ||
    initialSectionParam === 'type1' ||
    initialSectionParam === 'type2' ||
    initialSectionParam === 'type3'
      ? initialSectionParam
      : 'all';

  const idsParam = searchParams.get('ids');
  const initialReviewIds = useMemo(
    () => (idsParam ? idsParam.split(',').filter(Boolean) : null),
    [idsParam],
  );

  const {
    hydrated,
    questions,
    bankCounts,
    entitlement,
    state,
    openPaywall,
    recordAttempt,
    toggleBookmark,
  } = useApp();

  const [section, setSection] = useState<SectionFilter>(initialSection);
  const [onlyA2L, setOnlyA2L] = useState(false);
  const [onlyFieldRules, setOnlyFieldRules] = useState(false);
  const [onlyBookmarks, setOnlyBookmarks] = useState(false);
  const [sessionId] = useState(() => crypto.randomUUID());
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, OptionId>>({});

  const filteredQuestions = useMemo<Question[]>(() => {
    if (initialReviewIds && initialReviewIds.length > 0) {
      const reviewSet = new Set(initialReviewIds);
      return questions.filter((q) => reviewSet.has(q.id));
    }

    return filterQuestionsClient(questions, {
      section,
      onlyA2LOrNew: onlyA2L,
      examScope: onlyFieldRules ? 'field' : 'all',
      onlyBookmarkedIds: onlyBookmarks ? state.bookmarks : undefined,
    });
  }, [
    initialReviewIds,
    onlyA2L,
    onlyBookmarks,
    onlyFieldRules,
    questions,
    section,
    state.bookmarks,
  ]);

  const safeIndex = Math.min(
    currentIndex,
    Math.max(0, filteredQuestions.length - 1),
  );
  const currentQuestion = filteredQuestions[safeIndex];

  const activeOrder = useMemo(() => {
    if (!currentQuestion) return undefined;
    return deterministicOptionOrder(sessionId, currentQuestion.id);
  }, [currentQuestion, sessionId]);

  const lockedCountInSelected = useMemo(() => {
    if (entitlement.isPro) return 0;
    if (section === 'all') {
      const totalAll =
        bankCounts.core + bankCounts.type1 + bankCounts.type2 + bankCounts.type3;
      return Math.max(0, totalAll - questions.length);
    }
    const freeInSection = questions.filter((q) => q.section === section).length;
    return Math.max(0, bankCounts[section] - freeInSection);
  }, [bankCounts, entitlement.isPro, questions, section]);

  const handleSelectOption = (optionId: OptionId) => {
    if (!currentQuestion) return;
    if (answers[currentQuestion.id]) return;

    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optionId }));

    recordAttempt({
      questionId: currentQuestion.id,
      section: currentQuestion.section,
      correct: optionId === currentQuestion.correctOptionId,
      sessionId,
      mode: 'study',
      ts: Date.now(),
    });
  };

  const handleProFilterToggle = (which: 'a2l' | 'field') => {
    if (!entitlement.isPro) {
      openPaywall();
      return;
    }
    setCurrentIndex(0);
    if (which === 'a2l') {
      setOnlyA2L((v) => !v);
    } else {
      setOnlyFieldRules((v) => !v);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[var(--ink-primary)] sm:text-2xl">
            {initialReviewIds ? 'Review Missed Questions' : 'Study Mode'}
          </h1>
          <p className="text-xs text-[var(--ink-secondary)] sm:text-sm">
            {entitlement.isPro
              ? 'Full bank unlocked — instant rationales and eCFR links'
              : 'Free tier includes 10 preview questions per section (40 total)'}
          </p>
        </div>
        {!entitlement.isPro && lockedCountInSelected > 0 && (
          <button
            type="button"
            onClick={openPaywall}
            className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--accent-soft)] px-3.5 text-xs font-semibold text-[var(--accent)]"
          >
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Unlock {lockedCountInSelected} more Pro questions</span>
          </button>
        )}
      </div>

      {!initialReviewIds && (
        <div className="space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4">
          <div className="flex flex-wrap gap-2">
            {(['all', ...ALL_SECTIONS] as const).map((sec) => {
              const active = section === sec;
              return (
                <button
                  key={sec}
                  type="button"
                  onClick={() => {
                    setSection(sec);
                    setCurrentIndex(0);
                  }}
                  className={`tactile-press min-h-[44px] rounded-xl px-3.5 text-xs font-semibold sm:text-sm ${
                    active
                      ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                      : 'border border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink-secondary)] hover-surface'
                  }`}
                >
                  {sec === 'all' ? 'All Sections' : SECTION_LABELS[sec]}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setOnlyBookmarks((v) => !v);
                setCurrentIndex(0);
              }}
              className={`tactile-press inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium ${
                onlyBookmarks
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-hairline)] text-[var(--ink-secondary)] hover-surface'
              }`}
            >
              Bookmarked ({state.bookmarks.length})
            </button>

            <button
              type="button"
              onClick={() => handleProFilterToggle('a2l')}
              className={`tactile-press inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium ${
                onlyA2L
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-hairline)] text-[var(--ink-secondary)] hover-surface'
              }`}
            >
              {!entitlement.isPro && <Lock className="h-3 w-3" aria-hidden="true" />}
              <span>A2L &amp; New Rules</span>
            </button>

            <button
              type="button"
              onClick={() => handleProFilterToggle('field')}
              className={`tactile-press inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium ${
                onlyFieldRules
                  ? 'border-[var(--warning)] bg-[var(--warning-soft)] text-[var(--warning)]'
                  : 'border-[var(--border-hairline)] text-[var(--ink-secondary)] hover-surface'
              }`}
              title="AIM Act & Technology Transitions rules (not on the Section 608 exam)"
            >
              {!entitlement.isPro && <Lock className="h-3 w-3" aria-hidden="true" />}
              <span>Beyond the exam: 2026 field rules</span>
            </button>
          </div>
          {onlyFieldRules && (
            <p className="text-xs font-medium text-[var(--warning)]">
              Field Track — Not on the Section 608 exam (covers AIM Act 40 CFR Part 84 &amp; Technology Transitions).
            </p>
          )}
        </div>
      )}

      {!hydrated ? (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-8 text-center text-sm text-[var(--ink-muted)]">
          Loading question bank...
        </div>
      ) : !currentQuestion ? (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-8 text-center">
          <p className="text-sm font-medium text-[var(--ink-primary)]">
            No questions match your current filter.
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            {onlyFieldRules
              ? 'Field-rule questions are added during full bank expansion batches (Prompt 2).'
              : 'Try clearing your bookmark or topic filter.'}
          </p>
        </div>
      ) : (
        <>
          <QuestionCard
            key={currentQuestion.id}
            question={currentQuestion}
            optionOrder={activeOrder}
            selectedOptionId={answers[currentQuestion.id]}
            onSelectOption={handleSelectOption}
            showFeedback={Boolean(answers[currentQuestion.id])}
            isBookmarked={state.bookmarks.includes(currentQuestion.id)}
            onToggleBookmark={() => toggleBookmark(currentQuestion.id)}
            questionNumberLabel={`Question ${safeIndex + 1} of ${filteredQuestions.length}`}
            showPtButton
          />

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={safeIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--card)] px-4 text-sm font-medium text-[var(--ink-primary)] hover-surface disabled:opacity-45"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>Previous</span>
            </button>

            <span className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
              {safeIndex + 1} / {filteredQuestions.length}
            </span>

            <button
              type="button"
              disabled={safeIndex >= filteredQuestions.length - 1}
              onClick={() =>
                setCurrentIndex((i) =>
                  Math.min(filteredQuestions.length - 1, i + 1),
                )
              }
              className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-45"
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default function StudyPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-8 text-center text-sm text-[var(--ink-muted)]">
          Loading Study Mode...
        </div>
      }
    >
      <StudyWorkspace />
    </Suspense>
  );
}
