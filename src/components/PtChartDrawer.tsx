'use client';

import { useState } from 'react';
import { Thermometer, X } from 'lucide-react';
import {
  lookupPressureAtTemp,
  PT_REFRIGERANT_LIST,
  PT_REFRIGERANTS,
  type PtRefrigerantId,
} from '@/data/ptChartData';
import type { Locale } from '@/types/exam';

export function PtChartDrawer({
  open,
  onClose,
  locale,
}: {
  open: boolean;
  onClose: () => void;
  locale: Locale;
}) {
  const [selectedRef, setSelectedRef] = useState<PtRefrigerantId>('R-410A');
  const [tempF, setTempF] = useState(75);

  if (!open) return null;

  const spec = PT_REFRIGERANTS[selectedRef];
  const pressure = lookupPressureAtTemp(selectedRef, tempF);
  const isEs = locale === 'es';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick P-T Chart Lookup"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 sm:items-center sm:p-4"
    >
      <div className="max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Thermometer className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
            <h2 className="text-base font-bold text-[var(--ink-primary)]">
              {isEs ? 'Tabla P-T Rápida' : 'Quick P-T Chart Lookup'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close P-T Chart"
            className="tactile-press flex h-11 w-11 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover-surface"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {PT_REFRIGERANT_LIST.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setSelectedRef(id)}
              className={`min-h-[38px] rounded-lg px-2.5 font-mono text-xs font-semibold ${
                selectedRef === id
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'border border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink-secondary)]'
              }`}
            >
              {id}
            </button>
          ))}
        </div>

        <div className="mt-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-soft)] p-3.5">
          <div className="flex items-center justify-between text-xs text-[var(--ink-secondary)]">
            <span>
              {spec.ashraeClass} · {spec.pressureClass104F} @ 104°F · {spec.oilType}
            </span>
            <span className="font-mono font-bold text-[var(--ink-primary)]">
              {tempF}°F
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={120}
            step={1}
            value={tempF}
            onChange={(e) => setTempF(Number(e.target.value))}
            className="mt-2 w-full accent-[var(--accent)]"
          />
          <div className="mt-2 grid grid-cols-2 gap-2 text-center">
            <div className="rounded-lg bg-[var(--card)] p-2">
              <p className="text-[11px] text-[var(--ink-muted)]">
                {spec.isBlendWithGlide ? 'Bubble (Liquid)' : 'Saturation'}
              </p>
              <p className="font-mono text-base font-bold text-[var(--ink-primary)] tabular-nums">
                {pressure.bubblePsig < 0
                  ? `${Math.abs(pressure.bubblePsig)} in Hg vac`
                  : `${pressure.bubblePsig} psig`}
              </p>
            </div>
            <div className="rounded-lg bg-[var(--card)] p-2">
              <p className="text-[11px] text-[var(--ink-muted)]">
                {spec.isBlendWithGlide ? 'Dew (Vapor)' : 'Vapor'}
              </p>
              <p className="font-mono text-base font-bold text-[var(--ink-primary)] tabular-nums">
                {pressure.dewPsig < 0
                  ? `${Math.abs(pressure.dewPsig)} in Hg vac`
                  : `${pressure.dewPsig} psig`}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
