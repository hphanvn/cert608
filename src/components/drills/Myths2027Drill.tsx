'use client';

import { useState } from 'react';
import { CheckCircle2, ExternalLink } from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { MYTHS_2027_CARDS } from '@/data/drills/myths2027';

export function Myths2027Drill() {
  const { locale, state, recordDrillResult } = useApp();
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const isEs = locale === 'es';

  const doneCount = state.drillStats.mythsCompleted.length;
  const totalCount = MYTHS_2027_CARDS.length;
  const progressPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  const revealCard = (id: string) => {
    setRevealed((prev) => ({ ...prev, [id]: true }));
    recordDrillResult((prev) => ({
      ...prev,
      mythsCompleted: prev.mythsCompleted.includes(id)
        ? prev.mythsCompleted
        : [...prev.mythsCompleted, id],
    }));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--ink-primary)]">
            {isEs ? 'Mitos vs. Reglas 2027' : 'Old Myths vs. 2027 Rules'}
          </h2>
          <p className="text-xs text-[var(--ink-secondary)]">
            {isEs
              ? 'Toca para ver la regla actual.'
              : 'Tap each card to check the real 2027 rule.'}
          </p>
        </div>
        <span className="font-mono text-sm font-bold text-[var(--success)] tabular-nums">
          {doneCount}/{totalCount}
        </span>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-soft)]">
        <div
          className="h-full rounded-full bg-[var(--success)] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {MYTHS_2027_CARDS.map((card) => {
          const isOpen = Boolean(revealed[card.id]);
          const isDone = state.drillStats.mythsCompleted.includes(card.id);
          return (
            <div
              key={card.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-[var(--error-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--error)]">
                    {isEs ? 'Mito' : 'Myth'}
                  </span>
                  {isDone && (
                    <CheckCircle2
                      className="h-4 w-4 text-[var(--success)]"
                      aria-hidden="true"
                    />
                  )}
                </div>
                <p className="mt-2.5 text-sm font-bold leading-snug text-[var(--ink-primary)]">
                  {card.myth[locale]}
                </p>

                {isOpen && (
                  <div className="mt-3 rounded-xl bg-[var(--success-soft)] p-3.5 text-xs text-[var(--ink-primary)]">
                    <p className="font-bold text-[var(--success)]">
                      {isEs ? 'Regla 2027' : '2027 Fact'}
                    </p>
                    <p className="mt-1 leading-relaxed">{card.truth[locale]}</p>
                    <a
                      href={card.citationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 font-semibold text-[var(--accent)] hover:underline"
                    >
                      <span>{card.citation}</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                )}
              </div>

              {!isOpen && (
                <button
                  type="button"
                  onClick={() => revealCard(card.id)}
                  className="tactile-press mt-4 min-h-[48px] w-full rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
                >
                  {isEs ? 'Ver Regla 2027' : 'Show 2027 Rule'}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
