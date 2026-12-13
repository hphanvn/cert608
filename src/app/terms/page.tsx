import {
  MANDATORY_DISCLAIMER,
  PRICING_PLANS,
  REFUND_POLICY_TEXT,
} from '@/data/regulatoryConstants';

const LEGAL_ENTITY =
  process.env.NEXT_PUBLIC_LEGAL_ENTITY_NAME?.trim() || 'Cert608';
const SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || 'support@cert608.com';

export default function TermsPage() {
  return (
    <article className="mx-auto max-w-[68ch] space-y-5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 sm:p-8">
      <header className="border-b border-[var(--border-hairline)] pb-4">
        <h1 className="text-2xl font-bold text-[var(--ink-primary)]">
          Terms of Service
        </h1>
        <p className="mt-1 text-xs text-[var(--ink-muted)]">
          Operated by {LEGAL_ENTITY} · Effective December 2026
        </p>
      </header>

      <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
        <h2 className="text-base font-bold text-[var(--ink-primary)]">
          1. Independent Educational Aid — No Certification Guarantee
        </h2>
        <p>{MANDATORY_DISCLAIMER}</p>
        <p>
          {LEGAL_ENTITY} provides original practice materials strictly for exam study and general educational reference. Use of this app does not administer an official EPA Section 608 examination, does not issue technician certification cards, does not constitute legal or regulatory compliance advice, and does not guarantee a passing exam score.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
        <h2 className="text-base font-bold text-[var(--ink-primary)]">
          2. One-Time Paid Passes &amp; Team Seats
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong className="text-[var(--ink-primary)]">
              {PRICING_PLANS.cram14.name} ({PRICING_PLANS.cram14.priceDisplay} one-time):
            </strong>{' '}
            {PRICING_PLANS.cram14.summary}
          </li>
          <li>
            <strong className="text-[var(--ink-primary)]">
              {PRICING_PLANS.pass90.name} ({PRICING_PLANS.pass90.priceDisplay} one-time):
            </strong>{' '}
            {PRICING_PLANS.pass90.summary}
          </li>
          <li>
            <strong className="text-[var(--ink-primary)]">
              {PRICING_PLANS.team15.name} ({PRICING_PLANS.team15.priceDisplay} one-time):
            </strong>{' '}
            {PRICING_PLANS.team15.summary}
          </li>
        </ul>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
        <h2 className="text-base font-bold text-[var(--ink-primary)]">
          3. Refund Policy
        </h2>
        <p>{REFUND_POLICY_TEXT}</p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
        <h2 className="text-base font-bold text-[var(--ink-primary)]">
          4. Intellectual Property
        </h2>
        <p>
          While federal regulations and statutory tables cited are in the public domain, all original practice question text, explanations, software code, and interface design remain the property of {LEGAL_ENTITY} and may not be redistributed or scraped commercially.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
        <h2 className="text-base font-bold text-[var(--ink-primary)]">
          5. Contact &amp; Billing Support
        </h2>
        <p>
          Questions regarding purchases, refunds, or these Terms should be sent to{' '}
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="font-semibold text-[var(--accent)] hover:underline"
          >
            {SUPPORT_EMAIL}
          </a>
          .
        </p>
      </section>
    </article>
  );
}
