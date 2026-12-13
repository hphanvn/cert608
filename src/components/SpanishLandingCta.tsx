'use client';

import { useRouter } from 'next/navigation';
import { ArrowRight, BookOpen, CreditCard, FileText } from 'lucide-react';
import { useApp } from '@/components/AppProvider';

export function SpanishLandingCta() {
  const router = useRouter();
  const { setLocale } = useApp();

  const go = (path: string) => {
    setLocale('es');
    router.push(path);
  };

  return (
    <div className="flex flex-wrap gap-3">
      <button
        type="button"
        onClick={() => go('/exam?mode=diagnostic&lang=es')}
        className="tactile-press inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
      >
        <span>Iniciar Quiz Gratis (20 Preguntas)</span>
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={() => go('/study?lang=es')}
        className="tactile-press inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--card)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover-surface"
      >
        <BookOpen className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
        <span>Estudiar por Sección</span>
      </button>

      <button
        type="button"
        onClick={() => go('/pricing?lang=es')}
        className="tactile-press inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--card)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover-surface"
      >
        <CreditCard className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
        <span>Ver Pases (Desde $12.99)</span>
      </button>

      <button
        type="button"
        onClick={() => go('/reference?lang=es')}
        className="tactile-press inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--card)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover-surface"
      >
        <FileText className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
        <span>Tabla 1 y Guía Rápida</span>
      </button>
    </div>
  );
}
