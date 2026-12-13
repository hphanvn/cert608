import { PricingContent } from '@/components/PricingContent';

export default function PricingPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
          Simple, Transparent Pricing
        </h1>
        <p className="text-sm text-[var(--ink-secondary)]">
          Start free with 40 preview questions, the 20-Q Diagnostic, and the complete HVAC Cheat Sheet. Upgrade only when you want the full bank and unlimited mock exams.
        </p>
      </header>

      {/* Free vs Pro comparison */}
      <section className="overflow-x-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:p-6">
        <h2 className="text-base font-bold text-[var(--ink-primary)]">
          Free vs. Pro
        </h2>
        <table className="mt-3 w-full border-collapse text-left text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-[var(--border-hairline)] text-[var(--ink-muted)]">
              <th className="py-2 pr-3 font-semibold">Feature</th>
              <th className="py-2 pr-3 font-semibold">Free</th>
              <th className="py-2 font-semibold text-[var(--accent)]">Pro</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)] text-[var(--ink-secondary)]">
            <tr>
              <td className="py-2.5 pr-3 font-medium text-[var(--ink-primary)]">Practice Questions</td>
              <td className="py-2.5 pr-3">40 seed (10/section)</td>
              <td className="py-2.5 font-medium text-[var(--ink-primary)]">Full bank (640+ at launch)</td>
            </tr>
            <tr>
              <td className="py-2.5 pr-3 font-medium text-[var(--ink-primary)]">Mock Exams</td>
              <td className="py-2.5 pr-3">20-Q Diagnostic</td>
              <td className="py-2.5 font-medium text-[var(--ink-primary)]">Unlimited 25-Q Section &amp; 100-Q Universal</td>
            </tr>
            <tr>
              <td className="py-2.5 pr-3 font-medium text-[var(--ink-primary)]">Mistakes Deck</td>
              <td className="py-2.5 pr-3">Missed count preview</td>
              <td className="py-2.5 font-medium text-[var(--ink-primary)]">Full 2-session mastery review</td>
            </tr>
            <tr>
              <td className="py-2.5 pr-3 font-medium text-[var(--ink-primary)]">Filters</td>
              <td className="py-2.5 pr-3">Section &amp; Bookmarks</td>
              <td className="py-2.5 font-medium text-[var(--ink-primary)]">+ A2L &amp; 2026 field-rules track</td>
            </tr>
            <tr>
              <td className="py-2.5 pr-3 font-medium text-[var(--ink-primary)]">HVAC Cheat Sheet</td>
              <td className="py-2.5 pr-3">Full access</td>
              <td className="py-2.5 font-medium text-[var(--ink-primary)]">Full access + offline Pro cache</td>
            </tr>
          </tbody>
        </table>
      </section>

      <PricingContent />
    </div>
  );
}
