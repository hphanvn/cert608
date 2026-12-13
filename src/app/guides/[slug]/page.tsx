import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, CheckCircle2, ChevronDown, ExternalLink } from 'lucide-react';
import { DisclaimerBlock } from '@/components/DisclaimerBlock';
import { GuideSampleQuiz } from '@/components/GuideSampleQuiz';
import { JsonLd } from '@/components/JsonLd';
import { MYTHS_2027_CARDS } from '@/data/drills/myths2027';
import {
  PT_REFRIGERANT_LIST,
  PT_REFRIGERANTS,
} from '@/data/ptChartData';
import {
  EVACUATION_TABLE_1,
  EXAM_RULES,
  LAST_VERIFIED,
  LEAK_REPAIR_RULES,
  PRESSURE_CLASSES,
  SECTION_LABELS,
  SMALL_APPLIANCE_EVACUATION,
} from '@/data/regulatoryConstants';
import {
  getSeoGuideBySlug,
  SEO_GUIDE_SLUGS,
  type GuideEmbedBlock,
} from '@/data/seoGuides';
import { getFreeQuestionsServer } from '@/lib/questionRepository.server';
import {
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildPageMetadata,
} from '@/lib/seo';
import type { Question } from '@/types/exam';

export const dynamicParams = false;

export function generateStaticParams() {
  return SEO_GUIDE_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const guide = getSeoGuideBySlug(slug);
  if (!guide) {
    return buildPageMetadata({
      title: 'Guide Not Found',
      description: 'EPA 608 study guide not found.',
      path: `/guides/${slug}`,
      noIndex: true,
    });
  }

  return buildPageMetadata({
    title: guide.metaTitle,
    description: guide.metaDescription,
    path: `/guides/${guide.slug}`,
    keywords: guide.keywords,
    ogType: 'article',
    publishedTime: LAST_VERIFIED,
    modifiedTime: LAST_VERIFIED,
    hasColocatedOgImage: true,
  });
}

function selectFreeSampleQuestions(guideSlug: string): Question[] {
  const guide = getSeoGuideBySlug(guideSlug);
  const free = getFreeQuestionsServer();
  if (!guide) return [];

  if (guide.onlyA2L) {
    return free.filter((q) => q.isA2LOrNewRule).slice(0, 4);
  }
  if (guide.sectionFilter) {
    return free.filter((q) => q.section === guide.sectionFilter).slice(0, 4);
  }
  if (guide.slug === 'epa-608-evacuation-table-1-leak-rates') {
    const picked = free.filter(
      (q) =>
        q.topic.toLowerCase().includes('evac') ||
        q.topic.toLowerCase().includes('leak') ||
        q.section === 'type2' ||
        q.section === 'type3',
    );
    return picked.slice(0, 4);
  }
  // P-T chart guide: representative free questions across sections
  return [
    ...free.filter((q) => q.section === 'type2').slice(0, 2),
    ...free.filter((q) => q.section === 'type3').slice(0, 1),
    ...free.filter((q) => q.section === 'core').slice(0, 1),
  ].slice(0, 4);
}

function EmbeddedReferenceBlock({ kind }: { kind: GuideEmbedBlock }) {
  if (kind === 'table1AndLeaks') {
    return (
      <div className="space-y-4">
        <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:p-6">
          <h2 className="text-lg font-bold text-[var(--ink-primary)]">
            40 CFR § 82.156 Table 1 — Required Evacuation Levels
          </h2>
          <p className="mt-1 text-xs font-semibold text-[var(--accent)]">
            {SMALL_APPLIANCE_EVACUATION.dateNote}
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[var(--ink-muted)]">
                  <th scope="col" className="py-2 pr-3 font-bold">Appliance Type</th>
                  <th scope="col" className="py-2 pr-3 font-bold">Before Nov 15, 1993</th>
                  <th scope="col" className="py-2 font-bold">On/After Nov 15, 1993</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {EVACUATION_TABLE_1.map((row) => (
                  <tr key={row.applianceType}>
                    <td className="py-2.5 pr-3 font-semibold text-[var(--ink-primary)]">
                      {row.applianceType}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[var(--ink-secondary)]">
                      {row.beforeNov15_1993}
                    </td>
                    <td className="py-2.5 font-mono font-bold text-[var(--accent)]">
                      {row.onOrAfterNov15_1993}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:p-6">
          <h2 className="text-lg font-bold text-[var(--ink-primary)]">
            Leak-Repair Thresholds: Section 608 (Exam) vs. AIM Act (2026 Field)
          </h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[480px] border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[var(--ink-muted)]">
                  <th scope="col" className="py-2 pr-3 font-bold">Rule Set</th>
                  <th scope="col" className="py-2 pr-3 font-bold">Charge Cutoff</th>
                  <th scope="col" className="py-2 pr-3 font-bold">Comfort / Comm / IPR</th>
                  <th scope="col" className="py-2 font-bold">608 Exam?</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                <tr>
                  <td className="py-2.5 pr-3 font-semibold text-[var(--ink-primary)]">
                    40 CFR § 82.157 (ODS)
                  </td>
                  <td className="py-2.5 pr-3 font-mono">
                    ≥ {LEAK_REPAIR_RULES.section608OdsThresholdLb} lb ODS
                  </td>
                  <td className="py-2.5 pr-3 font-mono font-bold text-[var(--ink-primary)]">
                    {LEAK_REPAIR_RULES.triggerRates.comfortCoolingPercent}% /{' '}
                    {LEAK_REPAIR_RULES.triggerRates.commercialRefrigerationPercent}% /{' '}
                    {LEAK_REPAIR_RULES.triggerRates.industrialProcessPercent}%
                  </td>
                  <td className="py-2.5 font-bold text-[var(--success)]">Yes</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-semibold text-[var(--ink-primary)]">
                    40 CFR § 84.106 (AIM Act)
                  </td>
                  <td className="py-2.5 pr-3 font-mono">
                    ≥ {LEAK_REPAIR_RULES.aimActHfcThresholdLb} lb HFC (GWP &gt; {LEAK_REPAIR_RULES.aimActGwpCutoff})
                  </td>
                  <td className="py-2.5 pr-3 font-mono font-bold text-[var(--ink-primary)]">
                    {LEAK_REPAIR_RULES.triggerRates.comfortCoolingPercent}% /{' '}
                    {LEAK_REPAIR_RULES.triggerRates.commercialRefrigerationPercent}% /{' '}
                    {LEAK_REPAIR_RULES.triggerRates.industrialProcessPercent}%
                  </td>
                  <td className="py-2.5 font-semibold text-[var(--warning)]">Field Only</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  }

  if (kind === 'ptChart') {
    const sampleTemps = [0, 40, 75, 104] as const;
    return (
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-[var(--ink-primary)]">
            Saturation P-T Reference Table (psig; negative = in Hg vacuum)
          </h2>
          <Link
            href="/drills?tab=pt"
            className="text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            Open Interactive P-T Slider →
          </Link>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] text-[var(--ink-muted)]">
                <th scope="col" className="py-2 pr-3 font-bold">Refrigerant</th>
                <th scope="col" className="py-2 pr-3 font-bold">Safety</th>
                <th scope="col" className="py-2 pr-3 font-bold">104°F Class</th>
                {sampleTemps.map((t) => (
                  <th key={t} scope="col" className="py-2 pr-3 font-mono font-bold">
                    {t}°F
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {PT_REFRIGERANT_LIST.map((id) => {
                const spec = PT_REFRIGERANTS[id];
                return (
                  <tr key={id}>
                    <td className="py-2.5 pr-3 font-mono font-bold text-[var(--ink-primary)]">
                      {spec.id}
                      {spec.isBlendWithGlide ? ' *' : ''}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[var(--ink-secondary)]">
                      {spec.ashraeClass}
                    </td>
                    <td className="py-2.5 pr-3 text-[var(--ink-secondary)]">
                      {spec.pressureClass104F}
                    </td>
                    {sampleTemps.map((t) => {
                      const pt = spec.points.find((p) => p.tempF === t);
                      return (
                        <td key={t} className="py-2.5 pr-3 font-mono tabular-nums text-[var(--ink-primary)]">
                          {pt ? pt.bubblePsig : '—'}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-[var(--ink-muted)]">
          * Zeotropic blends (R-407C, R-454B) show bubble-point psig; read dew point for evaporator superheat.
        </p>
      </section>
    );
  }

  if (kind === 'myths2027') {
    return (
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:p-6">
        <h2 className="text-lg font-bold text-[var(--ink-primary)]">
          2027 EPA 608 Myths vs. Verified Federal Rules
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          {MYTHS_2027_CARDS.slice(0, 6).map((card) => (
            <div
              key={card.id}
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] p-3.5 text-xs"
            >
              <p className="font-semibold text-[var(--error)]">{card.myth.en}</p>
              <p className="mt-1.5 leading-relaxed text-[var(--ink-primary)]">
                {card.truth.en}
              </p>
              <a
                href={card.citationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 font-semibold text-[var(--accent)] hover:underline"
              >
                <span>{card.citation}</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (kind === 'pressureClasses') {
    return (
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:p-6">
        <h2 className="text-lg font-bold text-[var(--ink-primary)]">
          Appliance Pressure Classifications at 104°F (40 CFR § 82.152)
        </h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] text-[var(--ink-muted)]">
                <th scope="col" className="py-2 pr-3 font-bold">Class</th>
                <th scope="col" className="py-2 pr-3 font-bold">Threshold at 104°F</th>
                <th scope="col" className="py-2 font-bold">Examples</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {PRESSURE_CLASSES.map((row) => (
                <tr key={row.classification}>
                  <td className="py-2.5 pr-3 font-semibold text-[var(--ink-primary)]">
                    {row.classification}
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-[var(--accent)]">
                    {row.thresholdAt104F}
                  </td>
                  <td className="py-2.5 text-[var(--ink-secondary)]">{row.examples}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  if (kind === 'smallAppliance') {
    return (
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:p-6">
        <h2 className="text-lg font-bold text-[var(--ink-primary)]">
          Type I Small Appliance Recovery Requirements (≤ {SMALL_APPLIANCE_EVACUATION.thresholdWeightLb} lb)
        </h2>
        <p className="mt-1 text-xs font-semibold text-[var(--accent)]">
          {SMALL_APPLIANCE_EVACUATION.dateNote}
        </p>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
          <div className="rounded-xl bg-[var(--surface-soft)] p-3.5">
            <p className="font-semibold text-[var(--ink-muted)]">Working Compressor (≥11/15/93)</p>
            <p className="mt-1 font-mono text-sm font-bold text-[var(--ink-primary)]">
              {SMALL_APPLIANCE_EVACUATION.onOrAfterNov15_1993_workingCompressor}
            </p>
          </div>
          <div className="rounded-xl bg-[var(--surface-soft)] p-3.5">
            <p className="font-semibold text-[var(--ink-muted)]">Dead Compressor / Pre-11/15/93</p>
            <p className="mt-1 font-mono text-sm font-bold text-[var(--ink-primary)]">
              {SMALL_APPLIANCE_EVACUATION.onOrAfterNov15_1993_nonWorkingCompressor}
            </p>
          </div>
          <div className="rounded-xl bg-[var(--surface-soft)] p-3.5">
            <p className="font-semibold text-[var(--ink-muted)]">Passive Recovery Cap</p>
            <p className="mt-1 font-mono text-sm font-bold text-[var(--ink-primary)]">
              ≤ {SMALL_APPLIANCE_EVACUATION.passiveEquipmentMaxChargeLb} lb full charge
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:p-6">
      <h2 className="text-lg font-bold text-[var(--ink-primary)]">
        EPA Section 608 Exam Rules &amp; Pass Marks
      </h2>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
        <div className="rounded-xl bg-[var(--surface-soft)] p-3">
          <p className="text-[var(--ink-muted)]">Questions / Section</p>
          <p className="mt-1 font-mono text-base font-bold text-[var(--ink-primary)]">
            {EXAM_RULES.questionsPerSection} ({EXAM_RULES.universalQuestions} Univ.)
          </p>
        </div>
        <div className="rounded-xl bg-[var(--surface-soft)] p-3">
          <p className="text-[var(--ink-muted)]">Proctored Pass</p>
          <p className="mt-1 font-mono text-base font-bold text-[var(--success)]">
            {EXAM_RULES.proctoredPassPercent}% ({EXAM_RULES.proctoredPassCountOutOf25}/25)
          </p>
        </div>
        <div className="rounded-xl bg-[var(--surface-soft)] p-3">
          <p className="text-[var(--ink-muted)]">Mail-In Type I</p>
          <p className="mt-1 font-mono text-base font-bold text-[var(--ink-primary)]">
            {EXAM_RULES.mailInTypeIPassPercent}% ({EXAM_RULES.mailInTypeIPassCountOutOf25}/25)
          </p>
        </div>
        <div className="rounded-xl bg-[var(--surface-soft)] p-3">
          <p className="text-[var(--ink-muted)]">Expiration</p>
          <p className="mt-1 font-mono text-base font-bold text-[var(--ink-primary)]">
            Never
          </p>
        </div>
      </div>
    </section>
  );
}

export default async function GuideDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = getSeoGuideBySlug(slug);
  if (!guide) {
    notFound();
  }

  const sampleQuestions = selectFreeSampleQuestions(guide.slug);
  const relatedGuides = guide.relatedSlugs
    .map((s) => getSeoGuideBySlug(s))
    .filter((g): g is NonNullable<typeof g> => Boolean(g));

  const sampleSectionLabel = guide.sectionFilter
    ? SECTION_LABELS[guide.sectionFilter]
    : guide.onlyA2L
      ? '2027 A2L'
      : 'EPA 608';

  return (
    <article className="space-y-6">
      <JsonLd
        data={[
          buildArticleJsonLd({
            title: guide.title,
            description: guide.metaDescription,
            path: `/guides/${guide.slug}`,
            citations: guide.citations.map((c) => c.url),
          }),
          buildBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Study Guides', path: '/guides' },
            { name: guide.title, path: `/guides/${guide.slug}` },
          ]),
          buildFaqJsonLd(guide.faqs),
        ]}
      />

      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--ink-muted)]">
        <Link href="/" className="hover:text-[var(--ink-primary)]">
          Home
        </Link>
        <span>/</span>
        <Link href="/guides" className="hover:text-[var(--ink-primary)]">
          Study Guides
        </Link>
        <span>/</span>
        <span className="font-semibold text-[var(--ink-primary)]">{guide.metaTitle}</span>
      </nav>

      <header className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[var(--ink-muted)]">
          <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 font-bold text-[var(--accent)]">
            {guide.ogBadge}
          </span>
          <span>Verified {LAST_VERIFIED}</span>
          <span>·</span>
          <span>{guide.readingMinutes} min read</span>
        </div>

        <h1 className="mt-3 text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
          {guide.title}
        </h1>
        <p className="mt-2 max-w-[68ch] text-sm leading-relaxed text-[var(--ink-secondary)]">
          {guide.summary}
        </p>

        <div className="mt-5 flex flex-wrap gap-2.5">
          <Link
            href={guide.primaryCta.href}
            className="tactile-press inline-flex min-h-[46px] items-center gap-1.5 rounded-xl bg-[var(--accent)] px-5 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] sm:text-sm"
          >
            <span>{guide.primaryCta.label}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href={guide.secondaryCta.href}
            className="tactile-press inline-flex min-h-[46px] items-center rounded-xl border border-[var(--border-strong)] bg-[var(--canvas)] px-4 text-xs font-semibold text-[var(--ink-primary)] hover-surface sm:text-sm"
          >
            {guide.secondaryCta.label}
          </Link>
        </div>
      </header>

      {/* Key Exam Takeaways */}
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-soft)] p-5">
        <h2 className="text-base font-bold text-[var(--ink-primary)]">
          Key Exam Takeaways
        </h2>
        <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[var(--ink-primary)] sm:text-sm">
          {guide.keyTakeaways.map((point) => (
            <li key={point} className="flex items-start gap-2">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--success)]"
                aria-hidden="true"
              />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </section>

      <EmbeddedReferenceBlock kind={guide.embedBlock} />

      {/* Narrative Sections */}
      {guide.sections.map((sec) => (
        <section
          key={sec.heading}
          className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 sm:p-6"
        >
          <h2 className="text-lg font-bold text-[var(--ink-primary)]">
            {sec.heading}
          </h2>
          <div className="mt-2.5 max-w-[68ch] space-y-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
            {sec.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          {sec.bullets && sec.bullets.length > 0 && (
            <ul className="mt-3 max-w-[68ch] list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[var(--ink-secondary)]">
              {sec.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          )}
        </section>
      ))}

      {/* Interactive Free Sample Quiz */}
      <GuideSampleQuiz
        questions={sampleQuestions}
        sectionLabel={sampleSectionLabel}
        ctaHref="/exam?mode=diagnostic"
        ctaLabel="Take Free 20-Q Diagnostic"
      />

      {/* FAQ Section */}
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 sm:p-6">
        <h2 className="text-lg font-bold text-[var(--ink-primary)]">
          Frequently Asked Questions
        </h2>
        <div className="mt-3 divide-y divide-[var(--border-hairline)]">
          {guide.faqs.map((faq) => (
            <details key={faq.question} className="group py-3">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-[var(--ink-primary)] select-none">
                <span>{faq.question}</span>
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <p className="mt-2 max-w-[68ch] text-xs leading-relaxed text-[var(--ink-secondary)] sm:text-sm">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* Related Guides & Official .gov Sources */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5">
          <h2 className="text-sm font-bold text-[var(--ink-primary)]">
            Related Study Guides
          </h2>
          <ul className="mt-2.5 space-y-2 text-xs sm:text-sm">
            {relatedGuides.map((rel) => (
              <li key={rel.slug}>
                <Link
                  href={`/guides/${rel.slug}`}
                  className="font-semibold text-[var(--accent)] hover:underline"
                >
                  {rel.title} →
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5">
          <h2 className="text-sm font-bold text-[var(--ink-primary)]">
            Official .gov Citations
          </h2>
          <ul className="mt-2.5 space-y-2 text-xs sm:text-sm">
            {guide.citations.map((cit) => (
              <li key={cit.url}>
                <a
                  href={cit.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[var(--accent)] hover:underline"
                >
                  <span>{cit.label}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <DisclaimerBlock />
    </article>
  );
}
