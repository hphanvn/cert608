'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { Check, FileSpreadsheet, Mail, ShieldCheck, Users } from 'lucide-react';
import { webStripeBillingProvider } from '@/lib/billing/webStripeProvider';

const SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || 'support@cert608.com';

export function SchoolsCheckoutCard() {
  const [teamName, setTeamName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCheckout = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { checkoutUrl } = await webStripeBillingProvider.startCheckout(
        'team15',
        {
          teamName: teamName.trim() || undefined,
          returnPath: '/schools',
        },
      );
      window.location.href = checkoutUrl;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Checkout is unavailable in this environment.',
      );
      setLoading(false);
    }
  };

  const demoMailto = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('[Cert608] Free Instructor Demo Seat Request')}&body=${encodeURIComponent(
    'Hi Cert608 team,\n\nI teach/train HVAC or maintenance technicians and would like a free instructor demo seat for the 2027 EPA 608 bank.\n\nSchool / Company:\nEstimated cohort size:\n',
  )}`;

  const poMailto = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('[Cert608] School / Company Invoice (PO) Request')}&body=${encodeURIComponent(
    'Hi Cert608 team,\n\nWe would like an invoice / PO quote for Team Pass seats.\n\nOrganization:\nNumber of seats needed (15 per $199 pack):\nBilling contact email:\n',
  )}`;

  return (
    <div className="rounded-2xl border-2 border-[var(--accent)] bg-[var(--card)] p-5 sm:p-7">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-bold text-[var(--accent)]">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            <span>15-Seat Team Pass · 1 Full Year</span>
          </span>
          <h2 className="mt-2 text-xl font-bold text-[var(--ink-primary)] sm:text-2xl">
            $199 One-Time ($13.26 / Tech)
          </h2>
        </div>
        <span className="font-mono text-xs font-semibold text-[var(--success)]">
          No auto-renewal
        </span>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)] sm:text-sm">
        Under most $250 company P-card limits and less than a single failed proctored
        exam retake. Instant Stripe checkout with promo code support.
      </p>

      <ul className="mt-4 grid grid-cols-1 gap-2 text-xs text-[var(--ink-primary)] sm:grid-cols-2 sm:text-sm">
        <li className="flex items-start gap-2">
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--success)]" aria-hidden="true" />
          <span>15 redeemable seats + cohort invite codes</span>
        </li>
        <li className="flex items-start gap-2">
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--success)]" aria-hidden="true" />
          <span>Live Readiness Roster by Core, Type I, II, III</span>
        </li>
        <li className="flex items-start gap-2">
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--success)]" aria-hidden="true" />
          <span>640 EN + 640 ES questions (2027 A2L updated)</span>
        </li>
        <li className="flex items-start gap-2">
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--success)]" aria-hidden="true" />
          <span>Verifiable supervisor Score Sheets &amp; offline PWA</span>
        </li>
      </ul>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl bg-[var(--error-soft)] px-4 py-3 text-xs font-semibold text-[var(--error)]"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleCheckout} className="mt-5 space-y-3">
        <div>
          <label
            htmlFor="schools-team-name"
            className="block text-xs font-bold text-[var(--ink-primary)]"
          >
            School, Property Group, or Shop Name (optional)
          </label>
          <input
            id="schools-team-name"
            type="text"
            maxLength={80}
            value={teamName}
            onChange={(e) => setTeamName(e.target.value)}
            placeholder="e.g. Metro Technical College — Spring 2027"
            className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--canvas)] px-3.5 text-sm text-[var(--ink-primary)]"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="tactile-press min-h-[48px] w-full rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
        >
          {loading ? 'Redirecting to Stripe...' : 'Buy 15-Seat Team Pass — $199'}
        </button>

        <p className="text-center text-[11px] leading-relaxed text-[var(--ink-muted)]">
          By purchasing, you confirm authority to invite your team/students and agree to our{' '}
          <Link href="/terms" className="font-semibold text-[var(--accent)] hover:underline">
            Terms of Service
          </Link>
          ,{' '}
          <Link href="/privacy" className="font-semibold text-[var(--accent)] hover:underline">
            Privacy Policy
          </Link>
          , and Refund Policy (full refund within 14 days if 0 seats redeemed).
        </p>
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[var(--border-hairline)] pt-4 text-xs">
        <a
          href={demoMailto}
          className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--canvas)] px-3.5 font-semibold text-[var(--ink-primary)] hover-surface"
        >
          <ShieldCheck className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          <span>Request Free Instructor Demo Seat</span>
        </a>
        <a
          href={poMailto}
          className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] px-3.5 font-semibold text-[var(--ink-primary)] hover-surface"
        >
          <FileSpreadsheet className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          <span>Request School / Company Invoice (PO)</span>
        </a>
        <Link
          href="/team"
          className="inline-flex min-h-[44px] items-center gap-1 px-2 font-semibold text-[var(--accent)] hover:underline"
        >
          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Already have a seat code? Redeem here</span>
        </Link>
      </div>
    </div>
  );
}
