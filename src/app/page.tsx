import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { DisclaimerBlock } from '@/components/DisclaimerBlock';
import { HomeDashboardClient } from '@/components/HomeDashboardClient';
import { JsonLd } from '@/components/JsonLd';
import { EXAM_RULES } from '@/data/regulatoryConstants';
import { SEO_GUIDES } from '@/data/seoGuides';
import {
  buildFaqJsonLd,
  buildPageMetadata,
  buildWebAppJsonLd,
} from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  absoluteTitle:
    'Cert608: EPA 608 Exam Prep — Free 2027 Practice Test & Cheat Sheet',
  description:
    'Pass the 2027 U.S. EPA Section 608 exam (Core, Type I, II, III & A2L/A3). Start a free 20-question diagnostic with no signup, printable Table 1 cheat sheet, and 640 EN/ES questions.',
  path: '/',
  keywords: [
    'EPA 608 practice test',
    'EPA 608 exam prep 2027',
    'EPA 608 A2L practice questions',
    'EPA 608 study guide',
    'EPA 608 Universal practice test',
  ],
  alternatesLanguages: {
    'en-US': '/',
    'es-US': '/es',
    'x-default': '/',
  },
  hasColocatedOgImage: true,
});

const HOME_FAQS = [
  {
    question: 'What is changing on the EPA Section 608 exam on January 1, 2027?',
    answer:
      'Certifying organizations are transitioning to EPA’s revised Section 608 question bank that adds A2L (R-454B, R-32) and A3 (R-290, R-600a) refrigerant safety, recovery equipment, and cylinder rules while keeping the same four sections (Core, Type I, Type II, Type III).',
  },
  {
    question: 'What score do you need to pass EPA 608?',
    answer: `Closed-book proctored sections require ${EXAM_RULES.proctoredPassPercent}% (${EXAM_RULES.proctoredPassCountOutOf25}/25) per section. Core must pass to earn any Type certification. Open-book/mail-in Type I requires ${EXAM_RULES.mailInTypeIPassPercent}% (${EXAM_RULES.mailInTypeIPassCountOutOf25}/25) and cannot count toward Universal.`,
  },
  {
    question: 'Do I need an account to start studying on Cert608?',
    answer:
      'No. You can start the 20-question diagnostic, study 40 free preview questions with eCFR citations, and use the full printable HVAC 608 Cheat Sheet immediately with no signup.',
  },
  {
    question: 'Does Cert608 support Spanish (Español) and offline study?',
    answer:
      'Yes. Every question and explanation switches between English and Spanish with one tap, and Cert608 installs as an offline-capable PWA for jobsite or basement study.',
  },
  {
    question: 'Is Cert608 an official EPA testing provider?',
    answer:
      'No. Cert608 is an independent study tool written from public 40 CFR Part 82 and Part 84 regulations. It does not administer official EPA certification exams or issue EPA wallet cards.',
  },
] as const;

export default function HomePage() {
  return (
    <div className="space-y-8">
      <JsonLd data={[buildWebAppJsonLd('en'), buildFaqJsonLd(HOME_FAQS)]} />

      <HomeDashboardClient />

      {/* Crawlable SEO & Quick-Navigation Directory */}
      <section
        aria-label="2027 EPA 608 Study Guides and Reference"
        className="space-y-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[var(--ink-primary)]">
              2027 EPA 608 Study Guides &amp; Reference
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
              Verified against Title 40 CFR Part 82 Subpart F — updated for A2L/A3 rules.
            </p>
          </div>
          <Link
            href="/guides"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            <span>All 7 guides</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {SEO_GUIDES.slice(0, 6).map((guide) => (
            <Link
              key={guide.slug}
              href={`/guides/${guide.slug}`}
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] p-3.5 text-xs hover-surface"
            >
              <p className="font-bold text-[var(--ink-primary)]">{guide.metaTitle}</p>
              <p className="mt-1 line-clamp-2 text-[var(--ink-secondary)]">
                {guide.metaDescription}
              </p>
            </Link>
          ))}
        </div>

        <div className="flex flex-wrap gap-3 border-t border-[var(--border-hairline)] pt-3 text-xs font-semibold">
          <Link
            href="/guides/refrigerant-pt-chart-r454b-r32-r410a"
            className="text-[var(--accent)] hover:underline"
          >
            Refrigerant P-T Chart (R-454B / R-32) →
          </Link>
          <Link href="/reference" className="text-[var(--accent)] hover:underline">
            Printable 608 Cheat Sheet →
          </Link>
          <Link href="/es" className="text-[var(--accent)] hover:underline">
            Cert608 en Español →
          </Link>
          <Link href="/schools" className="text-[var(--accent)] hover:underline">
            Trade Schools &amp; 15-Seat Team Pass ($199) →
          </Link>
        </div>
      </section>

      <section
        aria-label="Frequently Asked Questions"
        className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 sm:p-6"
      >
        <h2 className="text-base font-bold text-[var(--ink-primary)] sm:text-lg">
          EPA 608 Exam Prep FAQ
        </h2>
        <div className="mt-2 divide-y divide-[var(--border-hairline)]">
          {HOME_FAQS.map((faq) => (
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

      <DisclaimerBlock compact />
    </div>
  );
}
