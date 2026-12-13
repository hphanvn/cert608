'use client';

import { useState } from 'react';
import { CheckCircle2, ExternalLink, ShieldCheck } from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { MYTHS_2027_CARDS } from '@/data/drills/myths2027';

export function Myths2027Drill() {
  const { locale, state, recordDrillResult } = useApp();
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const isEs = locale === 'es';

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
    <div className="space-y-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-[var(--ink-primary)]">
            {isEs
              ? 'Mitos Viejos vs. Reglas 2027'
              : 'Outdated Study Myth vs. 2027 Rule'}
          </h2>
          <p className="text-xs text-[var(--ink-secondary)]">
            {isEs
              ? 'Evita respuestas obsoletas de guías viejas antes de presentar tu examen.'
              : 'Clear out legacy traps from outdated flashcards before exam day.'}
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--success-soft)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--success)]">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {state.drillStats.mythsCompleted.length}/{MYTHS_2027_CARDS.length}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {MYTHS_2027_CARDS.map((card) => {
          const isOpen = Boolean(revealed[card.id]);
          const isDone = state.drillStats.mythsCompleted.includes(card.id);
          return (
            <div
              key={card.id}
              className="flex flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] p-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded bg-[var(--error-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--error)]">
                    {isEs ? 'Trampa Común' : 'Outdated Trap'}
                  </span>
                  {isDone && (
                    <CheckCircle2
                      className="h-4 w-4 text-[var(--success)]"
                      aria-hidden="true"
                    />
                  )}
                </div>
                <p className="mt-2 text-sm font-semibold text-[var(--ink-primary)]">
                  {card.myth[locale]}
                </p>

                {isOpen && (
                  <div className="mt-3 rounded-lg border border-[var(--success)] bg-[var(--success-soft)] p-3 text-xs text-[var(--ink-primary)]">
                    <p className="font-medium leading-relaxed">
                      {card.truth[locale]}
                    </p>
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
                  className="tactile-press mt-3 min-h-[42px] w-full rounded-lg bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
                >
                  {isEs ? 'Ver Regla Verificada 2027' : 'Reveal Verified 2027 Rule'}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
