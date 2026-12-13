import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Privacy Policy',
  description:
    'How Cert608 handles local-first study progress, optional cloud sync, Stripe billing, and zero third-party ad tracking.',
  path: '/privacy',
});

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
          1. Local-First Study Storage &amp; Optional Cloud Sync
        </h2>
        <p>
          Cert608 requires no account or login to study or take the diagnostic. By default, quiz attempts, readiness calculations, mistakes deck, bookmarks, and active mock exam drafts stay locally on your device using browser{' '}
          <code className="font-mono text-xs">localStorage</code> and IndexedDB. If you visit with a referral or campaign parameter (<code className="font-mono text-xs">?ref=</code> or <code className="font-mono text-xs">?utm_source=</code>), browser <code className="font-mono text-xs">localStorage</code> (<code className="font-mono text-xs">cert608_ref_v1</code>, retained up to 30 days) and <code className="font-mono text-xs">sessionStorage</code> (<code className="font-mono text-xs">cert608_ref</code>) store that tag to attribute checkout.
        </p>
        <p>
          If you sign in with a passwordless email code, purchase a pass, join a Team Pass, or generate a Readiness Report, our Neon PostgreSQL database stores the minimum data required: your email address, optional display name, preferred language, study progress snapshots, purchase/entitlement status, team membership, referral code/redemption status (displayed to referrers only as masked emails such as <code className="font-mono text-xs">a***@gmail.com</code>), and shareable report summaries. If you redeem a Shop / School Team Pass seat code, that team&rsquo;s owner and managers can view your email address, display name, and section readiness progress on their Team Readiness Roster.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
        <h2 className="text-base font-bold text-[var(--ink-primary)]">
          2. Strictly Necessary Cookies &amp; Unlisted Readiness Reports
        </h2>
        <p>
          When you purchase Pro access or sign in, {LEGAL_ENTITY} sets strictly necessary, cryptographically signed{' '}
          <code className="font-mono text-xs">HttpOnly</code> cookies (
          <code className="font-mono text-xs">cert608_entitlement</code> and{' '}
          <code className="font-mono text-xs">cert608_session</code>).
        </p>
        <p>
          If you explicitly generate a shareable Readiness Score Sheet, the candidate name and practice readiness summary you submit are stored under a random report code. Report pages are marked <code className="font-mono text-xs">noindex</code> and disallowed from search crawlers, but anyone who has your report link or code can view that report.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
        <h2 className="text-base font-bold text-[var(--ink-primary)]">
          3. Service Providers (Sub-Processors)
        </h2>
        <p>
          {LEGAL_ENTITY} uses the following infrastructure and service providers solely to operate the Service (which may process data in the United States and Canada):
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong className="text-[var(--ink-primary)]">Stripe:</strong> processes payments and billing lookups; {LEGAL_ENTITY} does not collect or store raw payment card numbers.
          </li>
          <li>
            <strong className="text-[var(--ink-primary)]">Resend:</strong> delivers one-time transactional 6-digit verification codes for sign-in and Restore Purchase.
          </li>
          <li>
            <strong className="text-[var(--ink-primary)]">Neon (PostgreSQL):</strong> stores account, entitlement, team roster, synced progress, report records, and anonymous daily aggregate funnel counts (no personal identifiers).
          </li>
          <li>
            <strong className="text-[var(--ink-primary)]">Vercel:</strong> hosts the web application, retains short-lived HTTP request logs (IP address, timestamp, user agent) for security and reliability, and provides cookieless, aggregated Vercel Web Analytics (page views and referrers with no personal identifiers or cross-site tracking cookies).
          </li>
          <li>
            <strong className="text-[var(--ink-primary)]">Upstash (Redis):</strong> enforces IP- and account-based rate limiting to prevent OTP and API abuse.
          </li>
          <li>
            <strong className="text-[var(--ink-primary)]">Cloudflare:</strong> provides DNS and routes support emails sent to {SUPPORT_EMAIL}.
          </li>
        </ul>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
        <h2 className="text-base font-bold text-[var(--ink-primary)]">
          4. Zero Ads, Trackers, or Data Sales
        </h2>
        <p>
          {LEGAL_ENTITY} runs no third-party advertising networks, behavioral profiling trackers, or cross-site tracking cookies, and never sells or shares personal data for cross-context behavioral advertising.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
        <h2 className="text-base font-bold text-[var(--ink-primary)]">
          5. Children&rsquo;s Privacy
        </h2>
        <p>
          Cert608 is not directed to children under 13, and we do not knowingly collect personal information from children under 13. If you believe a child under 13 has submitted personal information, contact{' '}
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="font-semibold text-[var(--accent)] hover:underline"
          >
            {SUPPORT_EMAIL}
          </a>{' '}
          for prompt deletion.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
        <h2 className="text-base font-bold text-[var(--ink-primary)]">
          6. Deleting Your Data &amp; Privacy Rights
        </h2>
        <p>
          You can delete local browser study data at any time using Reset Progress on the Home screen or by clearing site storage in your browser. Resetting local progress does not automatically delete cloud-synced account records or previously generated Readiness Reports.
        </p>
        <p>
          To request access to, correction of, or permanent deletion of your cloud account, synced progress, team membership, or Readiness Reports (and to exercise rights under applicable privacy laws, including Canadian PIPEDA / BC PIPA and U.S. state privacy laws such as California CCPA), email{' '}
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="font-semibold text-[var(--accent)] hover:underline"
          >
            {SUPPORT_EMAIL}
          </a>
          . We will process verified requests within a reasonable timeframe, subject to minimal billing/tax record retention required by law.
        </p>
      </section>
    </article>
  );
}
