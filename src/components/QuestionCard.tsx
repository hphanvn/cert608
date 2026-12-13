'use client';

import { useMemo, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Flag,
  MessageSquareWarning,
  XCircle,
} from 'lucide-react';
import { SECTION_LABELS } from '@/data/regulatoryConstants';
import { getOrderedOptions } from '@/lib/examEngine';
import type { OptionId, Question } from '@/types/exam';

const DISPLAY_SLOTS: readonly OptionId[] = ['A', 'B', 'C', 'D'];
const SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || 'support@cert608.com';

interface QuestionCardProps {
  question: Question;
  optionOrder?: readonly OptionId[];
  selectedOptionId?: OptionId;
  onSelectOption: (optionId: OptionId) => void;
  showFeedback: boolean;
  isBookmarked?: boolean;
  onToggleBookmark?: () => void;
  isFlagged?: boolean;
  onToggleFlag?: () => void;
  questionNumberLabel?: string;
}

export function QuestionCard({
  question,
  optionOrder,
  selectedOptionId,
  onSelectOption,
  showFeedback,
  isBookmarked = false,
  onToggleBookmark,
  isFlagged = false,
  onToggleFlag,
  questionNumberLabel,
}: QuestionCardProps) {
  const [rationalesOpen, setRationalesOpen] = useState(false);

  const orderedOptions = useMemo(
    () => getOrderedOptions(question, optionOrder),
    [question, optionOrder],
  );

  const isCorrect =
    showFeedback && selectedOptionId === question.correctOptionId;

  const reportHref = `mailto:${encodeURIComponent(
    SUPPORT_EMAIL,
  )}?subject=${encodeURIComponent(`[Cert608] Issue with ${question.id}`)}&body=${encodeURIComponent(
    `Question ID: ${question.id}\nSection: ${SECTION_LABELS[question.section]}\n\nDescribe the issue you spotted:\n`,
  )}`;

  return (
    <article className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {questionNumberLabel && (
            <span className="font-mono font-semibold text-[var(--ink-primary)] tabular-nums">
              {questionNumberLabel}
            </span>
          )}
          <span className="rounded-md bg-[var(--surface-soft)] px-2 py-0.5 font-medium text-[var(--ink-secondary)]">
            {SECTION_LABELS[question.section]}
          </span>
          <span className="text-[var(--ink-muted)]">{question.topic}</span>
          {question.examScope === 'field' && (
            <span className="rounded-md bg-[var(--warning-soft)] px-2 py-0.5 font-semibold text-[var(--warning)]">
              Not on Section 608 exam
            </span>
          )}
          {question.isA2LOrNewRule && (
            <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 font-medium text-[var(--accent)]">
              A2L / New Rule
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          {onToggleFlag && (
            <button
              type="button"
              onClick={onToggleFlag}
              aria-pressed={isFlagged}
              className={`tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium ${
                isFlagged
                  ? 'bg-[var(--warning-soft)] text-[var(--warning)]'
                  : 'text-[var(--ink-secondary)] hover-surface'
              }`}
            >
              <Flag className="h-4 w-4" aria-hidden="true" />
              <span>{isFlagged ? 'Flagged' : 'Flag'}</span>
            </button>
          )}
          {onToggleBookmark && (
            <button
              type="button"
              onClick={onToggleBookmark}
              aria-pressed={isBookmarked}
              aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark question'}
              className={`tactile-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg px-2.5 text-xs font-medium ${
                isBookmarked
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'text-[var(--ink-secondary)] hover-surface'
              }`}
            >
              <Bookmark
                className="h-4 w-4"
                fill={isBookmarked ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
            </button>
          )}
        </div>
      </header>

      <h2 className="mt-4 text-base font-semibold leading-relaxed text-[var(--ink-primary)] sm:text-lg">
        {question.stem}
      </h2>

      <div className="mt-4 space-y-2.5" role="radiogroup" aria-label="Answer choices">
        {orderedOptions.map((option, slotIdx) => {
          const displayLetter = DISPLAY_SLOTS[slotIdx] ?? option.id;
          const isSelected = selectedOptionId === option.id;
          const isThisCorrect = option.id === question.correctOptionId;

          let optionStyle =
            'border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink-primary)] hover-surface';
          let badgeStyle =
            'bg-[var(--surface-soft)] text-[var(--ink-secondary)] border-[var(--border-hairline)]';

          if (showFeedback) {
            if (isThisCorrect) {
              optionStyle =
                'border-[var(--success)] bg-[var(--success-soft)] text-[var(--ink-primary)]';
              badgeStyle =
                'border-[var(--success)] bg-[var(--success)] text-white';
            } else if (isSelected && !isThisCorrect) {
              optionStyle =
                'border-[var(--error)] bg-[var(--error-soft)] text-[var(--ink-primary)]';
              badgeStyle =
                'border-[var(--error)] bg-[var(--error)] text-white';
            }
          } else if (isSelected) {
            optionStyle =
              'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--ink-primary)]';
            badgeStyle =
              'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]';
          }

          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelectOption(option.id)}
              className={`tactile-press flex min-h-[52px] w-full items-start gap-3 rounded-xl border p-3.5 text-left ${optionStyle}`}
            >
              <span
                className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-bold ${badgeStyle}`}
              >
                {displayLetter}
              </span>
              <span className="flex-1 text-sm leading-relaxed sm:text-[15px]">
                {option.text}
              </span>
              {showFeedback && isThisCorrect && (
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-[var(--success)]"
                  aria-hidden="true"
                />
              )}
              {showFeedback && isSelected && !isThisCorrect && (
                <XCircle
                  className="mt-0.5 h-5 w-5 shrink-0 text-[var(--error)]"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      <div aria-live="polite" className="mt-4">
        {showFeedback && selectedOptionId && (
          <div className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-soft)] p-4">
            <div className="flex items-center justify-between gap-2">
              <p
                className={`text-sm font-bold ${
                  isCorrect ? 'text-[var(--success)]' : 'text-[var(--error)]'
                }`}
              >
                {isCorrect ? 'Correct answer' : 'Incorrect — review explanation below'}
              </p>
              <span className="font-mono text-xs text-[var(--ink-muted)]">
                {question.id}
              </span>
            </div>

            <p className="text-sm leading-relaxed text-[var(--ink-primary)]">
              {question.explanation}
            </p>

            <div>
              <button
                type="button"
                onClick={() => setRationalesOpen((v) => !v)}
                aria-expanded={rationalesOpen}
                className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:underline"
              >
                <span>Why each choice is right or wrong</span>
                {rationalesOpen ? (
                  <ChevronUp className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              {rationalesOpen && (
                <ul className="mt-2 space-y-2 border-t border-[var(--border-hairline)] pt-2.5 text-xs">
                  {orderedOptions.map((opt, idx) => {
                    const label = DISPLAY_SLOTS[idx] ?? opt.id;
                    const optCorrect = opt.id === question.correctOptionId;
                    return (
                      <li key={opt.id} className="leading-relaxed">
                        <span
                          className={`mr-1.5 inline-block font-mono font-bold ${
                            optCorrect
                              ? 'text-[var(--success)]'
                              : 'text-[var(--ink-secondary)]'
                          }`}
                        >
                          {label} ({optCorrect ? 'Right' : 'Wrong'}):
                        </span>
                        <span className="text-[var(--ink-secondary)]">
                          {opt.rationale}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2.5 text-xs">
              <a
                href={question.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1 font-medium text-[var(--accent)] hover:underline"
              >
                <span>Source: {question.sourceCitation}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
              <a
                href={reportHref}
                className="inline-flex min-h-[44px] items-center gap-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                <MessageSquareWarning className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Report issue</span>
              </a>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
