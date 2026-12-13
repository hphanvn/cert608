'use client';

import { useState } from 'react';
import { CheckCircle2, Thermometer, XCircle } from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import {
  checkNonCondensables,
  lookupPressureAtTemp,
  PT_CHALLENGES,
  PT_REFRIGERANT_LIST,
  PT_REFRIGERANTS,
  type PtRefrigerantId,
} from '@/data/ptChartData';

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

  const handleAnswerChallenge = (challengeId: string, choiceId: string, correctId: string) => {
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
      {/* Interactive Simulator */}
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Thermometer className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
            <h2 className="text-lg font-bold text-[var(--ink-primary)]">
              {isEs
                ? 'Simulador P-T, Glide y No Condensables'
                : 'Interactive P-T, Glide & Non-Condensable Lab'}
            </h2>
          </div>
          <span className="font-mono text-xs text-[var(--ink-muted)]">
            {spec.ashraeClass} · {spec.pressureClass104F} @ 104°F · {spec.oilType}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {PT_REFRIGERANT_LIST.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setSelectedRef(id)}
              className={`min-h-[40px] rounded-lg px-3 font-mono text-xs font-semibold ${
                selectedRef === id
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'border border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink-secondary)] hover-surface'
              }`}
            >
              {id}
            </button>
          ))}
        </div>

        <div className="mt-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-soft)] p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-primary)]">
            <span>{isEs ? 'Temperatura de Saturación' : 'Saturation Temperature'}</span>
            <span className="font-mono text-base tabular-nums">{tempF}°F</span>
          </div>
          <input
            type="range"
            min={0}
            max={120}
            step={1}
            value={tempF}
            onChange={(e) => setTempF(Number(e.target.value))}
            aria-label="Saturation temperature in Fahrenheit"
            className="mt-2 w-full accent-[var(--accent)]"
          />

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div className="rounded-lg bg-[var(--card)] p-3 text-center">
              <p className="text-[11px] text-[var(--ink-muted)]">
                {spec.isBlendWithGlide
                  ? 'Bubble (Liquid / Subcool)'
                  : 'Saturation Pressure'}
              </p>
              <p className="mt-0.5 font-mono text-lg font-bold text-[var(--ink-primary)] tabular-nums">
                {pt.bubblePsig < 0
                  ? `${Math.abs(pt.bubblePsig)} in Hg vac`
                  : `${pt.bubblePsig} psig`}
              </p>
            </div>
            <div className="rounded-lg bg-[var(--card)] p-3 text-center">
              <p className="text-[11px] text-[var(--ink-muted)]">
                {spec.isBlendWithGlide ? 'Dew (Vapor / Superheat)' : 'Vapor Pressure'}
              </p>
              <p className="mt-0.5 font-mono text-lg font-bold text-[var(--ink-primary)] tabular-nums">
                {pt.dewPsig < 0
                  ? `${Math.abs(pt.dewPsig)} in Hg vac`
                  : `${pt.dewPsig} psig`}
              </p>
            </div>
            <div className="rounded-lg bg-[var(--card)] p-3 text-center">
              <p className="text-[11px] text-[var(--ink-muted)]">
                {isEs ? 'Diferencia Bubble/Dew' : 'Blend ΔP (Glide)'}
              </p>
              <p className="mt-0.5 font-mono text-lg font-bold text-[var(--accent)] tabular-nums">
                {spec.isBlendWithGlide ? `${glideDelta} psi` : '0 psi (Azeo/Single)'}
              </p>
            </div>
          </div>
        </div>

        {/* Non-Condensable Checker */}
        <div className="mt-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] p-4">
          <p className="text-xs font-semibold text-[var(--ink-primary)]">
            {isEs
              ? 'Detector de No Condensables en Cilindro de Recuperación'
              : 'Recovery Cylinder Non-Condensable Checker'}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <label className="text-xs text-[var(--ink-secondary)]">
              {isEs ? 'Presión medida (psig) a' : 'Measured static psig at'} {tempF}°F:
            </label>
            <input
              type="number"
              value={staticPsig}
              onChange={(e) => setStaticPsig(e.target.value)}
              className="min-h-[40px] w-28 rounded-lg border border-[var(--border-strong)] bg-[var(--card)] px-2.5 font-mono text-sm text-[var(--ink-primary)]"
            />
            {ncResult && (
              <span
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  ncResult.likelyNonCondensables
                    ? 'bg-[var(--warning-soft)] text-[var(--warning)]'
                    : 'bg-[var(--success-soft)] text-[var(--success)]'
                }`}
              >
                {ncResult.likelyNonCondensables
                  ? isEs
                    ? `+${ncResult.deltaPsig} psig alto → Posible aire/nitrógeno`
                    : `+${ncResult.deltaPsig} psig high → Likely air/nitrogen`
                  : isEs
                    ? `Dentro de rango (${ncResult.expectedPsig} psig esperado)`
                    : `Normal (${ncResult.expectedPsig} psig expected)`}
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Guided P-T Exam Challenges */}
      <section className="space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-[var(--ink-primary)]">
            {isEs ? 'Escenarios Guiados P-T' : 'Guided P-T Exam Scenarios'}
          </h3>
          <span className="font-mono text-xs text-[var(--ink-muted)]">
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
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] p-4"
              >
                <p className="text-sm font-semibold text-[var(--ink-primary)]">
                  <span className="mr-2 rounded bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono text-xs text-[var(--accent)]">
                    {ch.refrigerant}
                  </span>
                  {ch.prompt[locale]}
                </p>
                <div className="mt-2.5 grid grid-cols-1 gap-2">
                  {ch.choices.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() =>
                        handleAnswerChallenge(ch.id, c.id, ch.correctChoiceId)
                      }
                      className={`min-h-[42px] rounded-lg border px-3 py-2 text-left text-xs font-medium ${
                        chosen === c.id
                          ? c.id === ch.correctChoiceId
                            ? 'border-[var(--success)] bg-[var(--success-soft)] text-[var(--success)]'
                            : 'border-[var(--error)] bg-[var(--error-soft)] text-[var(--error)]'
                          : 'border-[var(--border-hairline)] bg-[var(--card)] text-[var(--ink-primary)] hover-surface'
                      }`}
                    >
                      {c.label[locale]}
                    </button>
                  ))}
                </div>
                {chosen && (
                  <p className="mt-2 flex items-start gap-1.5 text-xs text-[var(--ink-secondary)]">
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
    </div>
  );
}
