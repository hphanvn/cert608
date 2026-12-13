import type { Metadata } from 'next';
import Link from 'next/link';
import {
  CheckCircle2,
  ChevronDown,
  Headphones,
  Languages,
  Smartphone,
  Target,
} from 'lucide-react';
import { DisclaimerBlock } from '@/components/DisclaimerBlock';
import { JsonLd } from '@/components/JsonLd';
import { SpanishLandingCta } from '@/components/SpanishLandingCta';
import { EXAM_RULES, LEAK_REPAIR_RULES } from '@/data/regulatoryConstants';
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildPageMetadata,
  buildWebAppJsonLd,
} from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  absoluteTitle: 'Cert608 en Español — Examen de Práctica EPA 608 2027 (A2L)',
  description:
    'Prepárate en español para el examen EPA Sección 608 actualizado a 2027 (refrigerantes A2L y A3). 640 preguntas originales, Audio Cram para la van, Tabla 1 y simulacros sin suscripciones.',
  path: '/es',
  locale: 'es_US',
  keywords: [
    'examen EPA 608 en español',
    'guía de estudio EPA 608 en español',
    'preguntas EPA 608 2027 A2L',
    'certificación HVAC EPA 608 español',
  ],
  alternatesLanguages: {
    'es-US': '/es',
    'en-US': '/',
    'x-default': '/',
  },
  hasColocatedOgImage: true,
});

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

const ES_FAQS = [
  {
    question: '¿Qué calificación necesito para aprobar el examen EPA 608?',
    answer: `En exámenes supervisados a libro cerrado necesitas ${EXAM_RULES.proctoredPassPercent}% (${EXAM_RULES.proctoredPassCountOutOf25} de ${EXAM_RULES.questionsPerSection} preguntas) en cada sección. Core es obligatorio para ganar cualquier Tipo. Tipo I por correo/libro abierto exige ${EXAM_RULES.mailInTypeIPassPercent}% (${EXAM_RULES.mailInTypeIPassCountOutOf25}/25) y no cuenta para Universal.`,
  },
  {
    question: '¿Si ya tengo mi tarjeta Universal 608 debo reexaminarme en 2027 por los A2L?',
    answer:
      'No. Las certificaciones EPA Sección 608 nunca vencen. Quienes ya tienen certificación Universal o de sección no tienen que repetir el examen.',
  },
  {
    question: '¿Puedo ver las preguntas en español y cambiar a inglés al instante?',
    answer:
      'Sí. Todas las 640 preguntas, opciones, explicaciones y citas de 40 CFR cambian entre Español e Inglés con un solo botón en la barra superior.',
  },
  {
    question: '¿Cert608 cobra suscripción mensual?',
    answer:
      'No. Todos los pases son de un solo pago sin renovación automática: Pase de 14 días ($12.99), Pase de 90 días ($24.99) y Pase de Taller/Escuela para 15 técnicos ($199/año).',
  },
] as const;

export default function SpanishLandingPage() {
  return (
    <div className="space-y-6">
      <JsonLd
        data={[
          buildWebAppJsonLd('es'),
          buildBreadcrumbJsonLd([
            { name: 'Inicio', path: '/' },
            { name: 'Español', path: '/es' },
          ]),
          buildFaqJsonLd(ES_FAQS),
        ]}
      />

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

      {/* Spanish Quick Guide Summary */}
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 sm:p-6">
        <h2 className="text-lg font-bold text-[var(--ink-primary)]">
          Guía Rápida EPA 608 (Reglas Vigentes 2027)
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
          <div className="rounded-xl bg-[var(--surface-soft)] p-3.5">
            <p className="font-bold text-[var(--ink-primary)]">4 Secciones · 70% para Aprobar</p>
            <p className="mt-1">
              Core (obligatorio), Tipo I (≤ 5 lb sellados de fábrica), Tipo II (alta y media presión) y Tipo III (chillers de baja presión a 25 mm Hg abs).
            </p>
          </div>
          <div className="rounded-xl bg-[var(--surface-soft)] p-3.5">
            <p className="font-bold text-[var(--ink-primary)]">Fugas y Refrigerantes A2L</p>
            <p className="mt-1">
              Umbrales § 82.157: {LEAK_REPAIR_RULES.triggerRates.comfortCoolingPercent}% confort, {LEAK_REPAIR_RULES.triggerRates.commercialRefrigerationPercent}% comercial y {LEAK_REPAIR_RULES.triggerRates.industrialProcessPercent}% industrial. Cilindros A2L (R-454B, R-32) llevan rosca izquierda y banda roja.
            </p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-3 text-xs font-semibold">
          <Link href="/reference" className="text-[var(--accent)] hover:underline">
            Ver Tabla 1 y Hoja de Referencia →
          </Link>
          <Link href="/schools" className="text-[var(--accent)] hover:underline">
            ¿Entrenas un taller o escuela? Pase 15 Asientos ($199) →
          </Link>
        </div>
      </section>

      {/* Spanish FAQs */}
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 sm:p-6">
        <h2 className="text-base font-bold text-[var(--ink-primary)] sm:text-lg">
          Preguntas Frecuentes (EPA 608 en Español)
        </h2>
        <div className="mt-2 divide-y divide-[var(--border-hairline)]">
          {ES_FAQS.map((faq) => (
            <details key={faq.question} className="group py-3">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-xs font-semibold text-[var(--ink-primary)] select-none sm:text-sm">
                <span>{faq.question}</span>
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <p className="mt-2 max-w-[68ch] text-xs leading-relaxed text-[var(--ink-secondary)]">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </section>

      <DisclaimerBlock locale="es" />
    </div>
  );
}
