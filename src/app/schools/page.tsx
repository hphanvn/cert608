import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Building2,
  ChevronDown,
  ClipboardCheck,
  GraduationCap,
  Headphones,
  Languages,
  Printer,
} from 'lucide-react';
import { DisclaimerBlock } from '@/components/DisclaimerBlock';
import { JsonLd } from '@/components/JsonLd';
import { SchoolsCheckoutCard } from '@/components/SchoolsCheckoutCard';
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildPageMetadata,
  buildPricingOffersJsonLd,
} from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'EPA 608 Prep for Trade Schools, Apartment Teams & Supply Houses',
  description:
    'Prepare HVAC students and multifamily maintenance technicians for the revised Jan 1, 2027 EPA Section 608 exam (A2L/A3). 15 seats for $199/year with Readiness Roster and English/Spanish.',
  path: '/schools',
  keywords: [
    'HVAC trade school EPA 608 prep',
    'apartment maintenance EPA 608 training',
    'EPA 608 group pass 15 seats',
  ],
  hasColocatedOgImage: true,
});

const SCHOOLS_FAQS = [
  {
    question: 'How does the $199 15-Seat Team Pass billing work?',
    answer:
      'It is a single $199 one-time payment for 1 full year of access for up to 15 technicians or students ($13.26/tech) with zero auto-renewal. It fits under most $250 company P-card limits, and we also issue formal school/company invoices (PO) on request.',
  },
  {
    question: 'Can supervisors track readiness before paying for proctored exams?',
    answer:
      'Yes. Your Team Dashboard includes a live Readiness Roster broken down by Core, Type I, Type II, and Type III, plus shareable Practice Score Sheets.',
  },
  {
    question: 'Does the Team Pass include Spanish and 2027 A2L questions?',
    answer:
      'Yes. Every seat unlocks all 640 English and 640 Spanish questions (with instant EN/ES toggle), 100-question Universal mock exams, Mistakes Deck, and Van Audio Cram.',
  },
  {
    question: 'What is the refund policy for Team Passes?',
    answer:
      'Shop / School Team Passes qualify for a full refund within 14 days of purchase if zero seat codes have been redeemed.',
  },
] as const;

const BUYER_TRACKS = [
  {
    icon: GraduationCap,
    title: 'HVAC Trade Schools & CTE Programs',
    detail:
      'Replace outdated 2018-era prep sheets before Spring 2027 cohorts start. Track every student’s Core, Type I, II, and III readiness before paying proctored exam fees.',
  },
  {
    icon: Building2,
    title: 'Multifamily & Apartment Maintenance',
    detail:
      'Stop paying $200–$375 twice when techs fail a live class exam. Bilingual English + Spanish drills and verifiable Score Sheets let supervisors verify 80%+ readiness first.',
  },
  {
    icon: ClipboardCheck,
    title: 'Supply House Training Coordinators',
    detail:
      'Bundle pre-class study into Saturday bootcamps so attendees arrive ready for Table 1 evacuation numbers and 2027 A2L safety questions.',
  },
] as const;

export default function SchoolsPage() {
  return (
    <div className="space-y-6">
      <JsonLd
        data={[
          buildPricingOffersJsonLd('/schools'),
          buildBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Schools & Shops', path: '/schools' },
          ]),
          buildFaqJsonLd(SCHOOLS_FAQS),
        ]}
      />
      <header className="space-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--warning-soft)] px-3 py-1 text-xs font-bold text-[var(--warning)]">
          Aligned to Jan 1, 2027 EPA 608 Exam Topics (A2L / A3)
        </span>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
          Get Every Tech &amp; Student Ready Before Exam Day
        </h1>
        <p className="max-w-2xl text-sm text-[var(--ink-secondary)]">
          One failed proctored exam or 1-day review class costs $100–$375 plus lost
          field hours. Equip 15 technicians or students for an entire year for $199
          one-time — with English &amp; Spanish, Van Audio Cram, and a live Readiness
          Roster.
        </p>
      </header>

      <SchoolsCheckoutCard />

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-soft)] px-4 py-3 text-xs">
        <span className="text-[var(--ink-secondary)]">
          Want a custom student promo code (e.g. <code className="font-mono font-semibold">MIKE20</code>) or tracked links for your YouTube, TikTok, or class syllabus?
        </span>
        <Link
          href="/refer#partners"
          className="shrink-0 font-bold text-[var(--accent)] hover:underline"
        >
          Instructor &amp; Creator Partners →
        </Link>
      </div>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {BUYER_TRACKS.map(({ icon: Icon, title, detail }) => (
          <div
            key={title}
            className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5"
          >
            <Icon className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
            <h2 className="mt-2.5 text-base font-bold text-[var(--ink-primary)]">
              {title}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
              {detail}
            </p>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 sm:p-6">
        <h2 className="text-base font-bold text-[var(--ink-primary)] sm:text-lg">
          Why Technicians Actually Finish Cert608
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--ink-primary)]">
              <Languages className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              <span>Instant EN ↔ ES Toggle</span>
            </div>
            <p className="text-xs text-[var(--ink-secondary)]">
              All 640 questions, rationales, and exam simulators switch cleanly between
              English and Spanish with one tap.
            </p>
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--ink-primary)]">
              <Headphones className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              <span>Van Audio Cram &amp; Drills</span>
            </div>
            <p className="text-xs text-[var(--ink-secondary)]">
              Hands-free spoken review between service calls (start while parked) plus
              rapid-fire Table 1 vacuum drills and P-T gauge practice.
            </p>
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--ink-primary)]">
              <Printer className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              <span>Free Printable 2027 Cheat Sheet</span>
            </div>
            <p className="text-xs text-[var(--ink-secondary)]">
              Print the{' '}
              <Link href="/reference" className="font-semibold text-[var(--accent)] hover:underline">
                HVAC 608 Cheat Sheet
              </Link>{' '}
              as a handout or take the{' '}
              <Link href="/exam?mode=diagnostic" className="font-semibold text-[var(--accent)] hover:underline">
                free 20-Q Diagnostic
              </Link>{' '}
              with zero login.
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 sm:p-6">
        <h2 className="text-base font-bold text-[var(--ink-primary)] sm:text-lg">
          School &amp; Team Pass FAQ
        </h2>
        <div className="mt-2 divide-y divide-[var(--border-hairline)]">
          {SCHOOLS_FAQS.map((faq) => (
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

      <DisclaimerBlock />
    </div>
  );
}
