const LEGAL_ENTITY =
  process.env.NEXT_PUBLIC_LEGAL_ENTITY_NAME?.trim() || 'Cert608';
const SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || 'support@cert608.com';

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-[68ch] space-y-5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 sm:p-8">
      <header className="border-b border-[var(--border-hairline)] pb-4">
        <h1 className="text-2xl font-bold text-[var(--ink-primary)]">
          Privacy Policy
        </h1>
        <p className="mt-1 text-xs text-[var(--ink-muted)]">
          Operated by {LEGAL_ENTITY} · Effective December 2026
        </p>
      </header>

      <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
        <h2 className="text-base font-bold text-[var(--ink-primary)]">
          1. Local-First Study Storage
        </h2>
        <p>
          Cert608 requires no user account or login. Your quiz attempts, readiness calculations, mistakes deck, bookmarks, and in-progress mock exam drafts are stored locally on your device using browser <code className="font-mono text-xs">localStorage</code> and IndexedDB.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
        <h2 className="text-base font-bold text-[var(--ink-primary)]">
          2. Strictly Necessary Entitlement Cookie
        </h2>
        <p>
          When you purchase Pro access, {LEGAL_ENTITY} sets a single strictly necessary, cryptographically signed <code className="font-mono text-xs">HttpOnly</code> cookie (<code className="font-mono text-xs">cert608_entitlement</code>) so the server can verify your access to Pro questions and subscription billing management.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
        <h2 className="text-base font-bold text-[var(--ink-primary)]">
          3. Payment Processing &amp; Purchase Restore Emails
        </h2>
        <p>
          Payments and recurring subscriptions are processed directly by Stripe. {LEGAL_ENTITY} does not collect or store raw payment card numbers. If you use Restore Purchase, your email address is sent to Stripe to look up active purchases and, when a matching purchase exists, used once via Resend to deliver a 6-digit verification code.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
        <h2 className="text-base font-bold text-[var(--ink-primary)]">
          4. Zero Ads, Analytics Trackers, or Data Sales
        </h2>
        <p>
          {LEGAL_ENTITY} runs no third-party advertising networks, behavioral analytics trackers, or cross-site tracking cookies, and never sells personal data. Standard HTTP server logs (IP address, request timestamp, user agent) are retained briefly by our hosting infrastructure for security and rate-limiting.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
        <h2 className="text-base font-bold text-[var(--ink-primary)]">
          5. Deleting Your Data &amp; Contact
        </h2>
        <p>
          You can delete all study history at any time using the Reset Progress control on the Home screen or by clearing site storage in your browser settings. For privacy inquiries or support, email{' '}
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
