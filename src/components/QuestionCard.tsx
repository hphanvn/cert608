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
  Thermometer,
  XCircle,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { PtChartDrawer } from '@/components/PtChartDrawer';
import { SECTION_LABELS } from '@/data/regulatoryConstants';
import { getOrderedOptions } from '@/lib/examEngine';
import { localizeQuestion } from '@/lib/i18n/localizeQuestion';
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
  progressPercent?: number;
  showPtButton?: boolean;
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
  progressPercent,
  showPtButton = false,
}: QuestionCardProps) {
  const { locale, translationsEs } = useApp();
  const [rationalesOpen, setRationalesOpen] = useState(false);
  const [ptOpen, setPtOpen] = useState(false);

  const localized = useMemo(
    () => localizeQuestion(question, locale, translationsEs),
    [locale, question, translationsEs],
  );

  const orderedOptions = useMemo(
    () => getOrderedOptions(localized, optionOrder),
    [localized, optionOrder],
  );

  const isCorrect =
    showFeedback && selectedOptionId === localized.correctOptionId;
  const isEs = locale === 'es';

  const reportHref = `mailto:${encodeURIComponent(
    SUPPORT_EMAIL,
  )}?subject=${encodeURIComponent(`[Cert608] Issue with ${localized.id}`)}&body=${encodeURIComponent(
    `Question ID: ${localized.id}\nSection: ${SECTION_LABELS[localized.section]}\n\nDescribe the issue you spotted:\n`,
  )}`;

  const specialBadge =
    localized.examScope === 'field'
      ? {
          text: isEs ? 'Regla de campo' : 'Field Only',
          tone: 'bg-[var(--warning-soft)] text-[var(--warning)]',
        }
      : localized.isA2LOrNewRule
        ? {
            text: 'A2L 2027',
            tone: 'bg-[var(--accent-soft)] text-[var(--accent)]',
          }
        : null;

  return (
    <article className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)]">
      {typeof progressPercent === 'number' && (
        <div className="h-1.5 w-full bg-[var(--surface-soft)]">
          <div
            className="h-full bg-[var(--accent)] transition-all duration-300 ease-out"
            style={{ width: `${Math.max(0, Math.min(100, progressPercent))}%` }}
          />
        </div>
      )}

      <div className="p-4 sm:p-6">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {questionNumberLabel && (
              <span className="font-mono font-bold text-[var(--ink-primary)] tabular-nums">
                {questionNumberLabel}
              </span>
            )}
            <span className="rounded-md bg-[var(--surface-soft)] px-2 py-0.5 font-semibold text-[var(--ink-secondary)]">
              {SECTION_LABELS[localized.section]}
            </span>
            {specialBadge && (
              <span className={`rounded-md px-2 py-0.5 font-semibold ${specialBadge.tone}`}>
                {specialBadge.text}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1">
            {showPtButton && (
              <button
                type="button"
                onClick={() => setPtOpen(true)}
                className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] px-3 text-xs font-semibold text-[var(--ink-primary)] hover-surface"
              >
                <Thermometer className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                <span>P-T</span>
              </button>
            )}
            {onToggleFlag && (
              <button
                type="button"
                onClick={onToggleFlag}
                aria-pressed={isFlagged}
                className={`tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold ${
                  isFlagged
                    ? 'bg-[var(--warning-soft)] text-[var(--warning)]'
                    : 'text-[var(--ink-secondary)] hover-surface'
                }`}
              >
                <Flag className="h-4 w-4" aria-hidden="true" />
                <span>{isFlagged ? (isEs ? 'Marcada' : 'Flagged') : isEs ? 'Marcar' : 'Flag'}</span>
              </button>
            )}
            {onToggleBookmark && (
              <button
                type="button"
                onClick={onToggleBookmark}
                aria-pressed={isBookmarked}
                aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark question'}
                className={`tactile-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl px-2.5 text-xs font-medium ${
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

        <h2 className="mt-4 text-[17px] font-semibold leading-snug text-[var(--ink-primary)] sm:text-lg">
          {localized.stem}
        </h2>

        <div className="mt-4 space-y-2.5" role="radiogroup" aria-label="Answer choices">
          {orderedOptions.map((option, slotIdx) => {
            const displayLetter = DISPLAY_SLOTS[slotIdx] ?? option.id;
            const isSelected = selectedOptionId === option.id;
            const isThisCorrect = option.id === localized.correctOptionId;

            let optionStyle =
              'border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink-primary)] hover-surface';
            let badgeStyle =
              'bg-[var(--surface-soft)] text-[var(--ink-secondary)] border-[var(--border-hairline)]';

            if (showFeedback) {
              if (isThisCorrect) {
                optionStyle =
                  'border-[var(--success)] bg-[var(--success-soft)] text-[var(--ink-primary)]';
                badgeStyle =
                  'border-[var(--success)] bg-[var(--success)] text-[var(--status-ink)]';
              } else if (isSelected && !isThisCorrect) {
                optionStyle =
                  'border-[var(--error)] bg-[var(--error-soft)] text-[var(--ink-primary)]';
                badgeStyle =
                  'border-[var(--error)] bg-[var(--error)] text-[var(--status-ink)]';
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
                className={`tactile-press flex min-h-[58px] w-full items-center gap-3.5 rounded-xl border p-3.5 text-left ${optionStyle}`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border font-mono text-sm font-bold ${badgeStyle}`}
                >
                  {displayLetter}
                </span>
                <span className="flex-1 text-sm font-medium leading-snug sm:text-[15px]">
                  {option.text}
                </span>
                {showFeedback && isThisCorrect && (
                  <CheckCircle2
                    className="h-5 w-5 shrink-0 text-[var(--success)]"
                    aria-hidden="true"
                  />
                )}
                {showFeedback && isSelected && !isThisCorrect && (
                  <XCircle
                    className="h-5 w-5 shrink-0 text-[var(--error)]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div aria-live="polite" className="mt-4">
          {showFeedback && selectedOptionId && (
            <div className="space-y-3 rounded-xl bg-[var(--surface-soft)] p-4">
              <div className="flex items-center justify-between gap-2">
                <p
                  className={`inline-flex items-center gap-1.5 text-sm font-bold ${
                    isCorrect ? 'text-[var(--success)]' : 'text-[var(--error)]'
                  }`}
                >
                  {isCorrect ? (
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <XCircle className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {isCorrect
                      ? isEs
                        ? 'Correcto'
                        : 'Correct'
                      : isEs
                        ? 'Incorrecto'
                        : 'Not quite'}
                  </span>
                </p>
                <span className="font-mono text-xs text-[var(--ink-muted)]">
                  {localized.id}
                </span>
              </div>

              <p className="text-sm leading-relaxed text-[var(--ink-primary)]">
                {localized.explanation}
              </p>

              <div>
                <button
                  type="button"
                  onClick={() => setRationalesOpen((v) => !v)}
                  aria-expanded={rationalesOpen}
                  className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:underline"
                >
                  <span>
                    {isEs ? 'Por qué cada opción' : 'Why each choice?'}
                  </span>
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
                      const optCorrect = opt.id === localized.correctOptionId;
                      return (
                        <li key={opt.id} className="leading-relaxed">
                          <span
                            className={`mr-1.5 inline-block font-mono font-bold ${
                              optCorrect
                                ? 'text-[var(--success)]'
                                : 'text-[var(--ink-secondary)]'
                            }`}
                          >
                            {label} ({optCorrect ? (isEs ? 'Bien' : 'Right') : isEs ? 'Mal' : 'Wrong'}):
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
                  href={localized.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1 font-medium text-[var(--accent)] hover:underline"
                >
                  <span>{localized.sourceCitation}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </a>
                <div className="flex items-center gap-3 text-[var(--ink-muted)]">
                  <span className="font-mono text-[11px]">{localized.lastVerifiedDate}</span>
                  <a
                    href={reportHref}
                    className="inline-flex min-h-[40px] items-center gap-1 hover:text-[var(--ink-primary)]"
                  >
                    <MessageSquareWarning className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isEs ? 'Reportar' : 'Report'}</span>
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <PtChartDrawer open={ptOpen} onClose={() => setPtOpen(false)} locale={locale} />
    </article>
  );
}
