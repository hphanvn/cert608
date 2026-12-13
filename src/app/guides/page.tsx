import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, BookOpen, FileText, Gauge, Languages } from 'lucide-react';
import { DisclaimerBlock } from '@/components/DisclaimerBlock';
import { JsonLd } from '@/components/JsonLd';
import { LAST_VERIFIED } from '@/data/regulatoryConstants';
import { SEO_GUIDES } from '@/data/seoGuides';
import {
  absoluteUrl,
  buildBreadcrumbJsonLd,
  buildPageMetadata,
} from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'EPA 608 Study Guides & 2027 Exam Prep Hub',
  description:
    'Free 2027 EPA Section 608 study guides for Core, Type I, Type II, Type III, A2L/A3 refrigerants, Table 1 evacuation levels, leak rates, and P-T charts.',
  path: '/guides',
  keywords: [
    'EPA 608 study guide',
    'EPA 608 2027 A2L guide',
    'EPA 608 Table 1 cheat sheet',
    'EPA 608 practice questions',
  ],
});

export default function GuidesHubPage() {
  const sectionGuides = SEO_GUIDES.filter((g) => g.category === 'exam-sections');
  const chartGuides = SEO_GUIDES.filter((g) => g.category === '2027-rules-charts');

  const collectionJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'EPA 608 Study Guides & 2027 Exam Prep Hub',
    description:
      'Structured study guides and free practice questions for the U.S. EPA Section 608 exam, grounded in 40 CFR Part 82 and Part 84.',
    url: absoluteUrl('/guides'),
    hasPart: SEO_GUIDES.map((g) => ({
      '@type': 'TechArticle',
      name: g.title,
      url: absoluteUrl(`/guides/${g.slug}`),
    })),
  };

  return (
    <div className="space-y-6">
      <JsonLd
        data={[
          collectionJsonLd,
          buildBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Study Guides', path: '/guides' },
          ]),
        ]}
      />

      <header className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 sm:p-7">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
          2027 EPA Section 608 Study Guides
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--ink-secondary)]">
          Every guide is written directly from Title 40 CFR Part 82 Subpart F and verified as of{' '}
          <span className="font-mono font-semibold text-[var(--ink-primary)]">{LAST_VERIFIED}</span>.
          Includes free sample questions, Table 1 charts, and A2L/A3 safety rules.
        </p>

        <div className="mt-4 flex flex-wrap gap-2.5">
          <Link
            href="/exam?mode=diagnostic"
            className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] sm:text-sm"
          >
            <span>Start Free 20-Q Diagnostic</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/reference"
            className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--canvas)] px-4 text-xs font-semibold text-[var(--ink-primary)] hover-surface sm:text-sm"
          >
            <FileText className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span>Printable 608 Cheat Sheet</span>
          </Link>
          <Link
            href="/es"
            className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] px-4 text-xs font-semibold text-[var(--ink-primary)] hover-surface sm:text-sm"
          >
            <Languages className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span>Guía en Español</span>
          </Link>
        </div>
      </header>

      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
          <h2 className="text-lg font-bold text-[var(--ink-primary)]">
            2027 Rules &amp; Reference Charts
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {chartGuides.map((guide) => (
            <Link
              key={guide.slug}
              href={`/guides/${guide.slug}`}
              className="tactile-press group flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 hover-surface"
            >
              <div>
                <p className="font-mono text-[11px] font-bold text-[var(--accent)]">
                  {guide.ogBadge}
                </p>
                <h3 className="mt-1.5 text-base font-bold text-[var(--ink-primary)] group-hover:text-[var(--accent)]">
                  {guide.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {guide.summary}
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)]">
                <span>Read guide ({guide.readingMinutes} min)</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Gauge className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
          <h2 className="text-lg font-bold text-[var(--ink-primary)]">
            Exam Section Guides (Core, Type I, II &amp; III)
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {sectionGuides.map((guide) => (
            <Link
              key={guide.slug}
              href={`/guides/${guide.slug}`}
              className="tactile-press group flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 hover-surface"
            >
              <div>
                <p className="font-mono text-[11px] font-bold text-[var(--accent)]">
                  {guide.ogBadge}
                </p>
                <h3 className="mt-1.5 text-base font-bold text-[var(--ink-primary)] group-hover:text-[var(--accent)]">
                  {guide.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {guide.summary}
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)]">
                <span>Study section + sample quiz</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <DisclaimerBlock />
    </div>
  );
}
