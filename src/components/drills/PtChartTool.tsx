'use client';

import { useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { ManifoldGaugeSvg } from '@/components/HvacGraphics';
import {
  FIELD_SAFETY_DISCLAIMER,
  FIELD_SAFETY_DISCLAIMER_ES,
} from '@/data/regulatoryConstants';
import {
  checkNonCondensables,
  lookupPressureAtTemp,
  PT_CHALLENGES,
  PT_REFRIGERANT_LIST,
  PT_REFRIGERANTS,
  type PtRefrigerantId,
} from '@/data/ptChartData';

const TEMP_PRESETS = [40, 75, 104] as const;

export function PtChartTool() {
  const { locale, state, recordDrillResult } = useApp();
  const [selectedRef, setSelectedRef] = useState<PtRefrigerantId>('R-454B');
  const [tempF, setTempF] = useState(75);
  const [staticPsig, setStaticPsig] = useState('202');
  const [challengeAnswers, setChallengeAnswers] = useState<
    Record<string, string>
  >({});

  const isEs = locale === 'es';
  const spec = PT_REFRIGERANTS[selectedRef];
  const pt = lookupPressureAtTemp(selectedRef, tempF);
  const glideDelta = Number(Math.abs(pt.bubblePsig - pt.dewPsig).toFixed(1));
  const parsedStatic = Number.parseFloat(staticPsig);
  const ncResult = Number.isFinite(parsedStatic)
    ? checkNonCondensables({
        refrigerantId: selectedRef,
        ambientTempF: tempF,
        measuredStaticPsig: parsedStatic,
      })
    : null;

  const handleAnswerChallenge = (
    challengeId: string,
    choiceId: string,
    correctId: string,
  ) => {
    setChallengeAnswers((prev) => ({ ...prev, [challengeId]: choiceId }));
    if (choiceId === correctId) {
      recordDrillResult((prev) => ({
        ...prev,
        ptChallengesSolved: prev.ptChallengesSolved.includes(challengeId)
          ? prev.ptChallengesSolved
          : [...prev.ptChallengesSolved, challengeId],
      }));
    }
  };

  return (
    <div className="space-y-5">
      {/* Interactive Manifold Gauge & Controls */}
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-[var(--ink-primary)]">
            {isEs ? 'Manómetro P-T y Glide' : 'P-T Manifold Gauge'}
          </h2>
          <span className="rounded-lg bg-[var(--surface-soft)] px-2.5 py-1 font-mono text-xs font-bold text-[var(--ink-secondary)]">
            {spec.ashraeClass} · {spec.pressureClass104F} · {spec.oilType}
          </span>
        </div>

        {/* Refrigerant Chips */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {PT_REFRIGERANT_LIST.map((id) => {
            const refSpec = PT_REFRIGERANTS[id];
            const active = selectedRef === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSelectedRef(id)}
                className={`tactile-press inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-3 font-mono text-xs font-bold ${
                  active
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'border border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink-secondary)] hover-surface'
                }`}
              >
                <span>{id}</span>
                <span className={active ? 'opacity-80' : 'text-[var(--ink-muted)]'}>
                  {refSpec.ashraeClass}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-5 grid grid-cols-1 items-center gap-6 md:grid-cols-2">
          <ManifoldGaugeSvg
            tempF={tempF}
            bubblePsig={pt.bubblePsig}
            dewPsig={pt.dewPsig}
            isBlendWithGlide={spec.isBlendWithGlide}
            refrigerant={selectedRef}
          />

          <div className="space-y-4">
            {/* Temperature Slider + Presets */}
            <div className="rounded-xl bg-[var(--surface-soft)] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--ink-primary)]">
                  {isEs ? 'Temperatura' : 'Temperature'}
                </span>
                <span className="font-mono text-xl font-bold text-[var(--ink-primary)] tabular-nums">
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
                aria-label="Saturation temperature in Fahrenheit"
                className="field-slider mt-3"
              />
              <div className="mt-3 flex gap-2">
                {TEMP_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setTempF(preset)}
                    className={`tactile-press min-h-[38px] flex-1 rounded-lg font-mono text-xs font-bold ${
                      tempF === preset
                        ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                        : 'border border-[var(--border-hairline)] bg-[var(--card)] text-[var(--ink-secondary)]'
                    }`}
                  >
                    {preset}°F
                  </button>
                ))}
              </div>
            </div>

            {/* Bubble / Dew / Glide Readouts */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-[var(--surface-soft)] p-2.5">
                <p className="text-[11px] font-semibold text-[var(--ink-muted)]">
                  {spec.isBlendWithGlide ? 'Bubble' : 'Sat.'}
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold text-[var(--ink-primary)] tabular-nums">
                  {pt.bubblePsig < 0
                    ? `${Math.abs(pt.bubblePsig)}" vac`
                    : `${pt.bubblePsig}`}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--surface-soft)] p-2.5">
                <p className="text-[11px] font-semibold text-[var(--ink-muted)]">
                  Dew
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold text-[var(--ink-primary)] tabular-nums">
                  {pt.dewPsig < 0
                    ? `${Math.abs(pt.dewPsig)}" vac`
                    : `${pt.dewPsig}`}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--surface-soft)] p-2.5">
                <p className="text-[11px] font-semibold text-[var(--ink-muted)]">
                  Glide
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold text-[var(--accent)] tabular-nums">
                  {spec.isBlendWithGlide ? `${glideDelta} psi` : '0 psi'}
                </p>
              </div>
            </div>

            {/* Tank Air Checker */}
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] p-3.5">
              <p className="text-xs font-bold text-[var(--ink-primary)]">
                {isEs ? 'Detector de Aire en Tanque' : 'Tank Air Checker'}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2.5">
                <input
                  type="number"
                  value={staticPsig}
                  onChange={(e) => setStaticPsig(e.target.value)}
                  aria-label="Measured static psig"
                  className="min-h-[44px] w-24 rounded-xl border border-[var(--border-strong)] bg-[var(--card)] px-3 font-mono text-sm font-bold text-[var(--ink-primary)]"
                />
                <span className="text-xs font-medium text-[var(--ink-muted)]">
                  psig @ {tempF}°F
                </span>
                {ncResult && (
                  <span
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                      ncResult.likelyNonCondensables
                        ? 'bg-[var(--warning-soft)] text-[var(--warning)]'
                        : 'bg-[var(--success-soft)] text-[var(--success)]'
                    }`}
                  >
                    {ncResult.likelyNonCondensables
                      ? isEs
                        ? `+${ncResult.deltaPsig} psi · Aire/N2`
                        : `+${ncResult.deltaPsig} psi · Air/N2 Likely`
                      : isEs
                        ? `Normal (~${ncResult.expectedPsig})`
                        : `Normal (~${ncResult.expectedPsig})`}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Guided P-T Exam Scenarios */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-base font-bold text-[var(--ink-primary)]">
            {isEs ? 'Escenarios P-T' : 'P-T Scenarios'}
          </h3>
          <span className="font-mono text-xs font-bold text-[var(--ink-muted)] tabular-nums">
            {state.drillStats.ptChallengesSolved.length}/{PT_CHALLENGES.length}
          </span>
        </div>

        <div className="space-y-3">
          {PT_CHALLENGES.map((ch) => {
            const chosen = challengeAnswers[ch.id];
            const isCorrect = chosen === ch.correctChoiceId;
            return (
              <div
                key={ch.id}
                className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4"
              >
                <p className="text-sm font-semibold text-[var(--ink-primary)]">
                  <span className="mr-2 rounded-md bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--accent)]">
                    {ch.refrigerant}
                  </span>
                  {ch.prompt[locale]}
                </p>
                <div className="mt-3 grid grid-cols-1 gap-2">
                  {ch.choices.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() =>
                        handleAnswerChallenge(ch.id, c.id, ch.correctChoiceId)
                      }
                      className={`tactile-press min-h-[48px] rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold sm:text-sm ${
                        chosen === c.id
                          ? c.id === ch.correctChoiceId
                            ? 'border-[var(--success)] bg-[var(--success-soft)] text-[var(--success)]'
                            : 'border-[var(--error)] bg-[var(--error-soft)] text-[var(--error)]'
                          : 'border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink-primary)] hover-surface'
                      }`}
                    >
                      {c.label[locale]}
                    </button>
                  ))}
                </div>
                {chosen && (
                  <p className="mt-2.5 flex items-start gap-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {isCorrect ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--success)]" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--error)]" />
                    )}
                    <span>{ch.explanation[locale]}</span>
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <p className="rounded-xl bg-[var(--surface-soft)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
        {isEs ? FIELD_SAFETY_DISCLAIMER_ES : FIELD_SAFETY_DISCLAIMER}
      </p>
    </div>
  );
}
