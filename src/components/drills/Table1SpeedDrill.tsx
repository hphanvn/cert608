'use client';

import { useEffect, useMemo, useState } from 'react';
import { Flame, Play, RotateCcw, Timer, Trophy } from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import {
  buildTable1Scenarios,
  pickNextTable1Scenario,
  type Table1Scenario,
} from '@/lib/drills/table1Drill';

export function Table1SpeedDrill() {
  const { locale, state, recordDrillResult } = useApp();
  const scenarios = useMemo(() => buildTable1Scenarios(), []);

  const [mode, setMode] = useState<'timed' | 'practice'>('timed');
  const [running, setRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [current, setCurrent] = useState<Table1Scenario>(() => scenarios[0]!);
  const [feedback, setFeedback] = useState<{
    chosen: string;
    correct: boolean;
  } | null>(null);

  const isEs = locale === 'es';

  useEffect(() => {
    if (!running || mode !== 'timed') return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, running]);

  const startRun = () => {
    setScore(0);
    setStreak(0);
    setSecondsLeft(60);
    setFeedback(null);
    setCurrent(pickNextTable1Scenario(scenarios));
    setRunning(true);
  };

  const handleAnswer = (choice: string) => {
    if (mode === 'timed' && !running) return;
    if (feedback) return;

    const correct = choice === current.correctAnswer;
    const nextScore = correct ? score + 1 : score;
    const nextStreak = correct ? streak + 1 : 0;
    setScore(nextScore);
    setStreak(nextStreak);
    setFeedback({ chosen: choice, correct });

    if (correct) {
      recordDrillResult((prev) => ({
        ...prev,
        table1BestScore: Math.max(prev.table1BestScore, nextScore),
        table1BestStreak: Math.max(prev.table1BestStreak, nextStreak),
        table1TotalCorrect: prev.table1TotalCorrect + 1,
      }));
    }

    window.setTimeout(() => {
      setFeedback(null);
      setCurrent((prev) => pickNextTable1Scenario(scenarios, prev.id));
    }, 650);
  };

  return (
    <div className="space-y-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--ink-primary)]">
            {isEs
              ? 'Práctica Rápida: Tabla 1 y Equipos Pequeños'
              : '60-Second Table 1 Vacuum Speed-Drill'}
          </h2>
          <p className="text-xs text-[var(--ink-secondary)]">
            {isEs
              ? 'Memoriza los umbrales exactos de 40 CFR § 82.156(b) y la fecha del equipo de recuperación.'
              : 'Build instant muscle memory for 40 CFR § 82.156(b) Table 1 levels & recovery-machine dates.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setMode('timed');
              setRunning(false);
            }}
            className={`min-h-[40px] rounded-lg px-3 text-xs font-semibold ${
              mode === 'timed'
                ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'border border-[var(--border-hairline)] text-[var(--ink-secondary)]'
            }`}
          >
            60s Sprint
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('practice');
              setRunning(true);
              setFeedback(null);
            }}
            className={`min-h-[40px] rounded-lg px-3 text-xs font-semibold ${
              mode === 'practice'
                ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'border border-[var(--border-hairline)] text-[var(--ink-secondary)]'
            }`}
          >
            {isEs ? 'Libre' : 'Untimed'}
          </button>
        </div>
      </div>

      {/* Live Stats Bar */}
      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        <div className="rounded-xl bg-[var(--surface-soft)] p-2.5">
          <p className="inline-flex items-center gap-1 text-[var(--ink-muted)]">
            <Timer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{mode === 'timed' ? (isEs ? 'Tiempo' : 'Time') : isEs ? 'Modo' : 'Mode'}</span>
          </p>
          <p className="mt-0.5 font-mono text-base font-bold text-[var(--ink-primary)] tabular-nums">
            {mode === 'timed' ? `${secondsLeft}s` : '∞'}
          </p>
        </div>
        <div className="rounded-xl bg-[var(--surface-soft)] p-2.5">
          <p className="inline-flex items-center gap-1 text-[var(--ink-muted)]">
            <Flame className="h-3.5 w-3.5 text-[var(--warning)]" aria-hidden="true" />
            <span>{isEs ? 'Racha' : 'Streak'}</span>
          </p>
          <p className="mt-0.5 font-mono text-base font-bold text-[var(--ink-primary)] tabular-nums">
            {streak}
          </p>
        </div>
        <div className="rounded-xl bg-[var(--surface-soft)] p-2.5">
          <p className="inline-flex items-center gap-1 text-[var(--ink-muted)]">
            <Trophy className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" />
            <span>{isEs ? 'Récord' : 'Best'}</span>
          </p>
          <p className="mt-0.5 font-mono text-base font-bold text-[var(--ink-primary)] tabular-nums">
            {state.drillStats.table1BestScore}
          </p>
        </div>
      </div>

      {mode === 'timed' && !running ? (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] p-6 text-center">
          {secondsLeft === 0 && (
            <p className="mb-3 text-sm font-bold text-[var(--accent)]">
              {isEs
                ? `¡Tiempo! Puntuación: ${score} aciertos`
                : `Time! Final score: ${score} correct`}
            </p>
          )}
          <button
            type="button"
            onClick={startRun}
            className="tactile-press inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
          >
            {secondsLeft === 0 ? (
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {secondsLeft === 0
                ? isEs
                  ? 'Jugar de Nuevo'
                  : 'Run Again'
                : isEs
                  ? 'Iniciar Sprint de 60s'
                  : 'Start 60-Second Sprint'}
            </span>
          </button>
        </div>
      ) : (
        <div className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
            <span>{current.citation}</span>
            <span className="font-mono font-semibold text-[var(--ink-primary)]">
              Score: {score}
            </span>
          </div>
          <p className="text-base font-semibold text-[var(--ink-primary)]">
            {current.prompt[locale]}
          </p>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {current.choices.map((choice) => {
              const isChosen = feedback?.chosen === choice;
              const isCorrectChoice = choice === current.correctAnswer;
              let style =
                'border-[var(--border-hairline)] bg-[var(--card)] text-[var(--ink-primary)] hover-surface';
              if (feedback) {
                if (isCorrectChoice) {
                  style =
                    'border-[var(--success)] bg-[var(--success-soft)] text-[var(--success)]';
                } else if (isChosen) {
                  style =
                    'border-[var(--error)] bg-[var(--error-soft)] text-[var(--error)]';
                }
              }

              return (
                <button
                  key={choice}
                  type="button"
                  onClick={() => handleAnswer(choice)}
                  className={`tactile-press min-h-[48px] rounded-xl border px-4 py-2.5 text-left font-mono text-sm font-semibold ${style}`}
                >
                  {choice}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
