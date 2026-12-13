'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Lock, Pause, Play, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { SoundWaveSvg } from '@/components/HvacGraphics';
import {
  DRIVING_SAFETY_WARNING,
  DRIVING_SAFETY_WARNING_ES,
  SECTION_LABELS,
} from '@/data/regulatoryConstants';
import { ALL_SECTIONS } from '@/lib/examEngine';
import { localizeQuestion } from '@/lib/i18n/localizeQuestion';
import type { ExamSection } from '@/types/exam';

type Phase = 'idle' | 'question' | 'thinking' | 'answer';

export function AudioCramMode() {
  const {
    questions,
    translationsEs,
    locale,
    entitlement,
    openPaywall,
    state,
  } = useApp();

  const [section, setSection] = useState<ExamSection | 'all' | 'mistakes'>('all');
  const [pauseSec, setPauseSec] = useState(5);
  const [rate, setRate] = useState(1.0);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [index, setIndex] = useState(0);
  const [countdown, setCountdown] = useState(5);

  const timerRef = useRef<number | null>(null);
  const isEs = locale === 'es';

  const pool = useMemo(() => {
    const mistakeIds = new Set(Object.keys(state.mistakes));
    const filtered = questions.filter((q) => {
      if (section === 'mistakes') return mistakeIds.has(q.id);
      if (section !== 'all' && q.section !== section) return false;
      return true;
    });
    return filtered.map((q) => localizeQuestion(q, locale, translationsEs));
  }, [locale, questions, section, state.mistakes, translationsEs]);

  const safeIndex = Math.min(index, Math.max(0, pool.length - 1));
  const currentQ = pool[safeIndex];

  const stopSpeech = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  useEffect(() => {
    return () => stopSpeech();
  }, []);

  useEffect(() => {
    if (!playing || !currentQ) {
      return;
    }

    const speak = (text: string, onDone: () => void) => {
      if (
        !voiceEnabled ||
        typeof window === 'undefined' ||
        !('speechSynthesis' in window)
      ) {
        timerRef.current = window.setTimeout(onDone, 3200);
        return;
      }
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = locale === 'es' ? 'es-US' : 'en-US';
      utter.rate = rate;
      utter.onend = onDone;
      utter.onerror = onDone;
      window.speechSynthesis.speak(utter);
    };

    if (phase === 'question') {
      speak(currentQ.stem, () => {
        setCountdown(pauseSec);
        setPhase('thinking');
      });
    } else if (phase === 'thinking') {
      timerRef.current = window.setTimeout(() => {
        if (countdown <= 1) {
          setCountdown(0);
          setPhase('answer');
        } else {
          setCountdown((c) => c - 1);
        }
      }, 1000);
    } else if (phase === 'answer') {
      const correctOpt = currentQ.options.find(
        (o) => o.id === currentQ.correctOptionId,
      );
      const ansText = `${isEs ? 'Respuesta correcta' : 'Correct answer'}: ${correctOpt?.text ?? ''}. ${currentQ.explanation}`;
      speak(ansText, () => {
        setIndex((i) => (i + 1) % pool.length);
        setPhase('question');
      });
    }

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, [countdown, currentQ, isEs, locale, pauseSec, phase, playing, pool.length, rate, voiceEnabled]);

  const togglePlay = () => {
    if (playing) {
      stopSpeech();
      setPlaying(false);
      setPhase('idle');
    } else if (pool.length > 0) {
      setPlaying(true);
      setPhase('question');
    }
  };

  const skipNext = () => {
    stopSpeech();
    setIndex((i) => (i + 1) % Math.max(1, pool.length));
    if (playing) setPhase('question');
  };

  const phaseLabel =
    phase === 'thinking'
      ? `${isEs ? 'PIENSA' : 'THINK'}: ${countdown}s`
      : phase === 'question'
        ? isEs
          ? 'PREGUNTA'
          : 'QUESTION'
        : phase === 'answer'
          ? isEs
            ? 'RESPUESTA'
            : 'ANSWER'
          : isEs
            ? 'LISTO'
            : 'READY';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-[var(--ink-primary)]">
            {isEs ? 'Audio en Ruta' : 'Van Audio Cram'}
          </h2>
          <p className="text-xs text-[var(--ink-secondary)]">
            {isEs ? 'Pregunta → Pausa → Respuesta' : 'Question → Pause → Answer'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setVoiceEnabled((v) => !v)}
          className="tactile-press inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--card)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] hover-surface"
        >
          {voiceEnabled ? (
            <Volume2 className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          ) : (
            <VolumeX className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />
          )}
          <span>{voiceEnabled ? (isEs ? 'Voz Sí' : 'Voice On') : 'Muted'}</span>
        </button>
      </div>

      <p
        role="note"
        className="rounded-xl border border-[var(--warning)]/30 bg-[var(--warning-soft)] px-3.5 py-2.5 text-xs font-medium leading-relaxed text-[var(--ink-primary)]"
      >
        {isEs ? DRIVING_SAFETY_WARNING_ES : DRIVING_SAFETY_WARNING}
      </p>

      {/* Filters */}
      <div className="flex flex-wrap gap-1.5">
        {(['all', ...ALL_SECTIONS] as const).map((sec) => (
          <button
            key={sec}
            type="button"
            onClick={() => {
              stopSpeech();
              setPlaying(false);
              setPhase('idle');
              setSection(sec);
              setIndex(0);
            }}
            className={`tactile-press min-h-[40px] rounded-xl px-3 text-xs font-bold ${
              section === sec
                ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'border border-[var(--border-hairline)] bg-[var(--card)] text-[var(--ink-secondary)]'
            }`}
          >
            {sec === 'all' ? (isEs ? 'Todas' : 'All') : SECTION_LABELS[sec]}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            if (!entitlement.isPro) {
              openPaywall();
              return;
            }
            stopSpeech();
            setPlaying(false);
            setPhase('idle');
            setSection('mistakes');
            setIndex(0);
          }}
          className={`tactile-press inline-flex min-h-[40px] items-center gap-1 rounded-xl px-3 text-xs font-bold ${
            section === 'mistakes'
              ? 'bg-[var(--warning)] text-[var(--status-ink)]'
              : 'border border-[var(--border-hairline)] bg-[var(--card)] text-[var(--ink-secondary)]'
          }`}
        >
          {!entitlement.isPro && <Lock className="h-3 w-3" aria-hidden="true" />}
          <span>{isEs ? 'Errores' : 'Mistakes'}</span>
        </button>
      </div>

      {currentQ ? (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <SoundWaveSvg active={playing} phase={phase} />
              <span className="font-mono text-xs font-bold tracking-wider text-[var(--accent)]">
                {phaseLabel}
              </span>
            </div>
            <span className="font-mono text-xs font-semibold text-[var(--ink-muted)] tabular-nums">
              {safeIndex + 1}/{pool.length}
            </span>
          </div>

          <p className="mt-4 text-base font-bold leading-snug text-[var(--ink-primary)] sm:text-lg">
            {currentQ.stem}
          </p>

          {(phase === 'answer' || phase === 'idle') && (
            <div className="mt-4 rounded-xl bg-[var(--success-soft)] p-3.5 text-xs text-[var(--ink-primary)]">
              <p className="font-bold text-[var(--success)]">
                {
                  currentQ.options.find((o) => o.id === currentQ.correctOptionId)
                    ?.text
                }
              </p>
              <p className="mt-1 leading-relaxed text-[var(--ink-secondary)]">
                {currentQ.explanation}
              </p>
            </div>
          )}

          <div className="mt-5 flex gap-2.5">
            <button
              type="button"
              onClick={togglePlay}
              className="tactile-press inline-flex min-h-[60px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-base font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
            >
              {playing ? (
                <Pause className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Play className="h-5 w-5" aria-hidden="true" />
              )}
              <span>
                {playing
                  ? isEs
                    ? 'Pausar'
                    : 'Pause'
                  : isEs
                    ? 'Iniciar Audio'
                    : 'Play Audio'}
              </span>
            </button>
            <button
              type="button"
              onClick={skipNext}
              aria-label="Next question"
              className="tactile-press inline-flex min-h-[60px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--canvas)] px-5 text-sm font-semibold text-[var(--ink-primary)] hover-surface"
            >
              <SkipForward className="h-5 w-5" aria-hidden="true" />
              <span>{isEs ? 'Sig.' : 'Next'}</span>
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[var(--border-hairline)] pt-3 text-xs text-[var(--ink-secondary)]">
            <label className="flex items-center gap-2 font-medium">
              <span>{isEs ? 'Pausa:' : 'Pause:'}</span>
              <select
                value={pauseSec}
                onChange={(e) => setPauseSec(Number(e.target.value))}
                className="min-h-[38px] rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 font-mono text-xs font-bold text-[var(--ink-primary)]"
              >
                <option value={3}>3s</option>
                <option value={5}>5s</option>
                <option value={8}>8s</option>
              </select>
            </label>
            <label className="flex items-center gap-2 font-medium">
              <span>{isEs ? 'Velocidad:' : 'Speed:'}</span>
              <select
                value={rate}
                onChange={(e) => setRate(Number(e.target.value))}
                className="min-h-[38px] rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 font-mono text-xs font-bold text-[var(--ink-primary)]"
              >
                <option value={0.9}>0.9×</option>
                <option value={1}>1.0×</option>
                <option value={1.2}>1.2×</option>
              </select>
            </label>
          </div>
        </div>
      ) : (
        <p className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-6 text-center text-xs text-[var(--ink-muted)]">
          No questions available for this filter yet.
        </p>
      )}
    </div>
  );
}
