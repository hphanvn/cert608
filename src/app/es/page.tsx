import type { Metadata } from 'next';
import {
  CheckCircle2,
  Headphones,
  Languages,
  Smartphone,
  Target,
} from 'lucide-react';
import { DisclaimerBlock } from '@/components/DisclaimerBlock';
import { SpanishLandingCta } from '@/components/SpanishLandingCta';

export const metadata: Metadata = {
  title: 'Cert608 en Español — Examen de Práctica EPA 608 2027 (A2L)',
  description:
    'Prepárate en español para el examen EPA Sección 608 actualizado a 2027 (refrigerantes A2L y A3). 640 preguntas originales, Audio Cram para la van, Tabla 1 y simulacros sin suscripciones.',
};

const HIGHLIGHTS = [
  {
    icon: Languages,
    title: '640 Preguntas en Español e Inglés',
    body: 'Cambia entre Español e Inglés con un toque en cualquier pregunta. Ideal si estudias en español y presentas términos técnicos en inglés.',
  },
  {
    icon: Target,
    title: 'Alineado a los Temas EPA 608 2027 (A2L / A3)',
    body: 'Incluye R-32, R-454B, R-290, cilindros con rosca izquierda, niveles de evacuación de la Tabla 1 y cálculo de tasas de fuga.',
  },
  {
    icon: Headphones,
    title: 'Audio Cram Manos Libres',
    body: 'Repasa preguntas y explicaciones con audio manos libres entre llamadas de servicio (inícialo estacionado; nunca mires la pantalla al conducir).',
  },
  {
    icon: Smartphone,
    title: 'Un Solo Pago — Sin Suscripciones',
    body: 'Pases de 14 días ($12.99) o 90 días ($24.99) sin renovación automática, más acceso sin internet (PWA).',
  },
] as const;

export default function SpanishLandingPage() {
  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold text-[var(--accent)]">
          Actualizado 2027 · A2L / A3 · Core, Tipo I, II y III
        </span>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
          Examen de Práctica EPA 608 en Español (2027)
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--ink-secondary)]">
          Practica sin registrarte con nuestro Quiz Rápido gratis de 20 preguntas.
          Domina Core, Tipo I, Tipo II y Tipo III antes de pagar tu examen
          supervisado o de distribuidor.
        </p>

        <div className="mt-5">
          <SpanishLandingCta />
        </div>

        <div className="mt-5 flex flex-wrap gap-4 text-xs font-semibold text-[var(--ink-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-[var(--success)]" aria-hidden="true" />
            Sin cuenta para empezar
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-[var(--success)]" aria-hidden="true" />
            Mazo de Errores (2 sesiones)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-[var(--success)]" aria-hidden="true" />
            Hoja de Puntaje Verificable
          </span>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {HIGHLIGHTS.map(({ icon: Icon, title, body }) => (
          <div
            key={title}
            className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5"
          >
            <Icon className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
            <h2 className="mt-2.5 text-base font-bold text-[var(--ink-primary)]">
              {title}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
              {body}
            </p>
          </div>
        ))}
      </section>

      <DisclaimerBlock locale="es" />
    </div>
  );
}
