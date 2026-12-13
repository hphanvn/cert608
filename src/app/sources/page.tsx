import { ExternalLink } from 'lucide-react';
import { DisclaimerBlock } from '@/components/DisclaimerBlock';
import { LAST_VERIFIED, OFFICIAL_SOURCES } from '@/data/regulatoryConstants';

export default function SourcesPage() {
  return (
    <article className="mx-auto max-w-[72ch] space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-[var(--ink-primary)] sm:text-3xl">
          Official Government Regulatory Sources
        </h1>
        <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
          Cert608 practice questions and reference tables are authored from scratch using public U.S. federal regulations and standard HVAC/R service fundamentals. Questions are NOT taken from EPA&apos;s confidential test bank. Regulations change periodically; always verify current rules and testing policies with your EPA-approved certifying organization.
        </p>
        <p className="font-mono text-xs text-[var(--ink-muted)]">
          Regulatory facts last verified: {LAST_VERIFIED}
        </p>
      </header>

      <DisclaimerBlock showLinks={false} />

      <section aria-label="Primary federal sources" className="space-y-3">
        {OFFICIAL_SOURCES.map((source) => (
          <div
            key={source.id}
            className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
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
                <span>Open .gov Source</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        ))}
      </section>
    </article>
  );
}
