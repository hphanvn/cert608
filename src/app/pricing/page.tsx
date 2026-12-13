import type { Metadata } from 'next';
import { Check, Minus } from 'lucide-react';
import { JsonLd } from '@/components/JsonLd';
import { PricingContent } from '@/components/PricingContent';
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  buildPricingOffersJsonLd,
} from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Pricing — One-Time EPA 608 Passes (No Subscriptions)',
  description:
    'Start free with 40 questions and a 20-Q diagnostic, or unlock all 640 EN/ES questions, 100-Q mocks, and Van Audio Cram with a one-time $12.99 or $24.99 pass.',
  path: '/pricing',
});

const COMPARISON_ROWS = [
  { label: 'Practice Questions', free: '40 (10/sec)', pro: '640+ EN & ES (2027 A2L)' },
  { label: 'Mock Exams', free: '20-Q Quiz', pro: '25-Q, Retake & 100-Q' },
  { label: 'Mistakes Deck', free: 'Count only', pro: '2-Session Mastery' },
  { label: 'Van Audio Cram & Speed Drills', free: false, pro: true },
  { label: 'Bilingual EN ↔ ES Toggle', free: true, pro: true },
  { label: 'A2L & 2026 Field Rules Filters', free: false, pro: true },
  { label: 'HVAC Cheat Sheet & P-T Tool', free: true, pro: true },
  { label: 'Verifiable Score Sheet', free: true, pro: true },
] as const;

export default function PricingPage() {
  return (
    <div className="space-y-6">
      <JsonLd
        data={[
          buildPricingOffersJsonLd('/pricing'),
          buildBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Pricing', path: '/pricing' },
          ]),
        ]}
      />
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
          Simple One-Time Passes
        </h1>
        <p className="text-sm text-[var(--ink-secondary)]">
          Start free. Upgrade only when you want the full bank and 100-Q mock exams.
        </p>
      </header>

      {/* Responsive Free vs Pro comparison */}
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:p-6">
        <div className="grid grid-cols-12 gap-2 border-b border-[var(--border-hairline)] pb-2.5 text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
          <span className="col-span-6">Feature</span>
          <span className="col-span-3 text-center">Free</span>
          <span className="col-span-3 text-center text-[var(--accent)]">Pro</span>
        </div>
        <div className="divide-y divide-[var(--border-hairline)] text-xs sm:text-sm">
          {COMPARISON_ROWS.map((row) => (
            <div key={row.label} className="grid grid-cols-12 items-center gap-2 py-3">
              <span className="col-span-6 font-semibold text-[var(--ink-primary)]">
                {row.label}
              </span>
              <span className="col-span-3 flex justify-center text-center text-[var(--ink-secondary)]">
                {typeof row.free === 'boolean' ? (
                  row.free ? (
                    <Check className="h-4 w-4 text-[var(--success)]" aria-label="Included" />
                  ) : (
                    <Minus className="h-4 w-4 text-[var(--ink-muted)]" aria-label="Not included" />
                  )
                ) : (
                  row.free
                )}
              </span>
              <span className="col-span-3 flex justify-center text-center font-semibold text-[var(--ink-primary)]">
                {typeof row.pro === 'boolean' ? (
                  row.pro ? (
                    <Check className="h-4 w-4 text-[var(--success)]" aria-label="Included" />
                  ) : (
                    <Minus className="h-4 w-4 text-[var(--ink-muted)]" aria-label="Not included" />
                  )
                ) : (
                  row.pro
                )}
              </span>
            </div>
          ))}
        </div>
      </section>

      <PricingContent />
    </div>
  );
}
