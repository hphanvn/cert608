import type { Metadata } from 'next';
import { ExternalLink } from 'lucide-react';
import { DisclaimerBlock } from '@/components/DisclaimerBlock';
import { JsonLd } from '@/components/JsonLd';
import { LAST_VERIFIED, OFFICIAL_SOURCES } from '@/data/regulatoryConstants';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Official .gov Sources — 40 CFR Part 82, Part 84 & EPA 608',
  description:
    'Primary U.S. federal regulatory sources (eCFR Title 40 CFR Part 82 Subpart F, Part 84 AIM Act, 40 CFR § 19.4, and EPA Section 608) used to verify Cert608 study materials.',
  path: '/sources',
});

export default function SourcesPage() {
  return (
    <article className="mx-auto max-w-[68ch] space-y-5">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Official .gov Sources', path: '/sources' },
        ])}
      />
      <header className="space-y-1.5">
        <h1 className="text-2xl font-bold text-[var(--ink-primary)] sm:text-3xl">
          Official .gov Sources
        </h1>
        <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
          All questions and tables are written from public U.S. federal regulations (Title 40 CFR) — never from EPA&apos;s confidential exam bank.
        </p>
        <p className="font-mono text-xs text-[var(--ink-muted)]">
          Verified: {LAST_VERIFIED}
        </p>
      </header>

      <DisclaimerBlock showLinks={false} />

      <section aria-label="Primary federal sources" className="space-y-2.5">
        {OFFICIAL_SOURCES.map((source) => (
          <div
            key={source.id}
            className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-bold text-[var(--ink-primary)] sm:text-base">
                  {source.title}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)] sm:text-sm">
                  {source.summary}
                </p>
              </div>
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="tactile-press inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] px-3.5 text-xs font-semibold text-[var(--accent)] hover-surface"
              >
                <span>Open .gov</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        ))}
      </section>
    </article>
  );
}
