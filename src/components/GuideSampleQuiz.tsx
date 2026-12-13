'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, CheckCircle2, ExternalLink, XCircle } from 'lucide-react';
import type { OptionId, Question } from '@/types/exam';

interface GuideSampleQuizProps {
  questions: Question[];
  sectionLabel: string;
  ctaHref: string;
  ctaLabel: string;
}

export function GuideSampleQuiz({
  questions,
  sectionLabel,
  ctaHref,
  ctaLabel,
}: GuideSampleQuizProps) {
  const [answers, setAnswers] = useState<Record<string, OptionId>>({});

  if (questions.length === 0) return null;

  const answeredCount = Object.keys(answers).length;
  const correctCount = questions.filter(
    (q) => answers[q.id] === q.correctOptionId,
  ).length;

  return (
    <section
      aria-label={`Free ${sectionLabel} sample practice questions`}
      className="space-y-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--ink-primary)] sm:text-xl">
            Try {questions.length} Free {sectionLabel} Practice Questions
          </h2>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
            Instant regulatory explanations with direct eCFR / EPA.gov citations. No signup required.
          </p>
        </div>
        {answeredCount > 0 && (
          <span className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 font-mono text-xs font-bold text-[var(--accent)] tabular-nums">
            {correctCount}/{answeredCount} correct
          </span>
        )}
      </div>

      <div className="space-y-4">
        {questions.map((q, idx) => {
          const selected = answers[q.id];
          const answered = Boolean(selected);
          const isCorrect = selected === q.correctOptionId;

          return (
            <div
              key={q.id}
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] p-4"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
                <span className="font-mono font-bold text-[var(--ink-primary)]">
                  Q{idx + 1} · {q.topic}
                </span>
                {q.isA2LOrNewRule && (
                  <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 font-semibold text-[var(--accent)]">
                    A2L 2027
                  </span>
                )}
              </div>

              <p className="mt-2 text-sm font-semibold leading-snug text-[var(--ink-primary)] sm:text-base">
                {q.stem}
              </p>

              <div className="mt-3 space-y-2">
                {q.options.map((opt) => {
                  const isThisSelected = selected === opt.id;
                  const isThisCorrect = opt.id === q.correctOptionId;

                  let style =
                    'border-[var(--border-hairline)] bg-[var(--card)] text-[var(--ink-primary)] hover-surface';
                  if (answered) {
                    if (isThisCorrect) {
                      style =
                        'border-[var(--success)] bg-[var(--success-soft)] text-[var(--ink-primary)]';
                    } else if (isThisSelected && !isThisCorrect) {
                      style =
                        'border-[var(--error)] bg-[var(--error-soft)] text-[var(--ink-primary)]';
                    }
                  }

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={answered}
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))
                      }
                      className={`tactile-press flex min-h-[48px] w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs sm:text-sm ${style}`}
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--surface-soft)] font-mono text-xs font-bold">
                        {opt.id}
                      </span>
                      <span className="flex-1 font-medium">{opt.text}</span>
                      {answered && isThisCorrect && (
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-[var(--success)]"
                          aria-hidden="true"
                        />
                      )}
                      {answered && isThisSelected && !isThisCorrect && (
                        <XCircle
                          className="h-4 w-4 shrink-0 text-[var(--error)]"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div aria-live="polite">
                {answered && (
                  <div className="mt-3 space-y-2 rounded-xl bg-[var(--surface-soft)] p-3.5 text-xs">
                    <p
                      className={`font-bold ${
                        isCorrect ? 'text-[var(--success)]' : 'text-[var(--error)]'
                      }`}
                    >
                      {isCorrect ? 'Correct' : 'Not quite'}
                    </p>
                    <p className="leading-relaxed text-[var(--ink-primary)]">
                      {q.explanation}
                    </p>
                    <a
                      href={q.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[var(--accent)] hover:underline"
                    >
                      <span>{q.sourceCitation}</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--accent-soft)] p-4">
        <p className="text-xs font-semibold text-[var(--ink-primary)] sm:text-sm">
          Ready for the full 20-question readiness check across all 4 sections?
        </p>
        <Link
          href={ctaHref}
          className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] sm:text-sm"
        >
          <span>{ctaLabel}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
