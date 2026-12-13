'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Check, CreditCard, ExternalLink, KeyRound, ShieldAlert } from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { DisclaimerBlock } from '@/components/DisclaimerBlock';
import { PRICING_PLANS, REFUND_POLICY_TEXT } from '@/data/regulatoryConstants';
import { webStripeBillingProvider } from '@/lib/billing/webStripeProvider';

const DEV_UNLOCK_VISIBLE =
  process.env.NODE_ENV !== 'production' &&
  process.env.NEXT_PUBLIC_ENABLE_DEMO_UNLOCK === 'true';

interface PricingContentProps {
  compact?: boolean;
  onNavigate?: () => void;
}

export function PricingContent({
  compact = false,
  onNavigate,
}: PricingContentProps) {
  const {
    entitlement,
    bankCounts,
    openRestore,
    refreshEntitlement,
  } = useApp();
  const [loadingPlan, setLoadingPlan] = useState<'pass90' | 'weekly' | 'portal' | 'dev' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const totalBankCount =
    bankCounts.core + bankCounts.type1 + bankCounts.type2 + bankCounts.type3;

  const handleCheckout = async (plan: 'pass90' | 'weekly') => {
    setLoadingPlan(plan);
    setError(null);
    try {
      const { checkoutUrl } = await webStripeBillingProvider.startCheckout(plan);
      window.location.href = checkoutUrl;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Checkout is unavailable in this environment.',
      );
      setLoadingPlan(null);
    }
  };

  const handleManageSubscription = async () => {
    setLoadingPlan('portal');
    setError(null);
    try {
      const { portalUrl } = await webStripeBillingProvider.openPortal();
      window.location.href = portalUrl;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not open subscription management.',
      );
      setLoadingPlan(null);
    }
  };

  const handleToggleDevUnlock = async () => {
    setLoadingPlan('dev');
    setError(null);
    try {
      const method = entitlement.isPro && entitlement.plan === 'dev' ? 'DELETE' : 'POST';
      const res = await fetch('/api/dev/unlock', { method });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || 'Dev unlock failed.');
      }
      await refreshEntitlement();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Dev unlock error.');
    } finally {
      setLoadingPlan(null);
    }
  };

  const expiryText = entitlement.expiresAt
    ? new Date(entitlement.expiresAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : null;

  return (
    <div className="space-y-5">
      {entitlement.isPro && (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--success-soft)] p-4 text-sm text-[var(--success)]">
          <p className="font-semibold">
            Pro access is active
            {entitlement.plan === 'pass90'
              ? ' (90-Day Exam Pass)'
              : entitlement.plan === 'weekly'
                ? ' (Weekly Cram Pass)'
                : ' (Dev Preview)'}
            {expiryText ? ` — valid through ${expiryText}` : ''}.
          </p>
          {entitlement.plan === 'weekly' && (
            <button
              type="button"
              onClick={handleManageSubscription}
              disabled={loadingPlan === 'portal'}
              className="tactile-press mt-2.5 inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--card)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] hover-surface"
            >
              <CreditCard className="h-4 w-4" aria-hidden="true" />
              {loadingPlan === 'portal'
                ? 'Opening portal...'
                : 'Manage Subscription / Cancel'}
            </button>
          )}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--border-hairline)] bg-[var(--error-soft)] px-4 py-3 text-xs font-medium text-[var(--error)]"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* 90-Day Exam Pass */}
        <div className="flex flex-col justify-between rounded-2xl border border-[var(--accent)] bg-[var(--card)] p-5">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-base font-bold text-[var(--ink-primary)]">
                {PRICING_PLANS.pass90.name}
              </h3>
              <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--accent)]">
                Best Value
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-bold text-[var(--ink-primary)] tabular-nums">
                {PRICING_PLANS.pass90.priceDisplay}
              </span>
              <span className="text-xs text-[var(--ink-muted)]">
                {PRICING_PLANS.pass90.cadenceLabel}
              </span>
            </div>
            <p className="mt-2 text-xs text-[var(--ink-secondary)]">
              {PRICING_PLANS.pass90.summary}
            </p>
            <ul className="mt-4 space-y-2 text-xs text-[var(--ink-primary)]">
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--success)]" aria-hidden="true" />
                <span>Full {totalBankCount > 40 ? `${totalBankCount}` : '640+'} question bank (40 seed live now)</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--success)]" aria-hidden="true" />
                <span>Unlimited 25-Q Section &amp; 100-Q Universal Mock Exams</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--success)]" aria-hidden="true" />
                <span>Mistakes Deck (2-session mastery), A2L &amp; 2026 field tracks, offline cache</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => handleCheckout('pass90')}
            disabled={loadingPlan !== null}
            className="tactile-press mt-5 min-h-[44px] w-full rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            {loadingPlan === 'pass90'
              ? 'Redirecting...'
              : 'Get 90-Day Exam Pass — $24.99'}
          </button>
        </div>

        {/* Weekly Cram Pass */}
        <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5">
          <div>
            <h3 className="text-base font-bold text-[var(--ink-primary)]">
              {PRICING_PLANS.weekly.name}
            </h3>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-bold text-[var(--ink-primary)] tabular-nums">
                {PRICING_PLANS.weekly.priceDisplay}
              </span>
              <span className="text-xs text-[var(--ink-muted)]">
                {PRICING_PLANS.weekly.cadenceLabel}
              </span>
            </div>
            <p className="mt-2 text-xs text-[var(--ink-secondary)]">
              {PRICING_PLANS.weekly.summary}
            </p>
            <ul className="mt-4 space-y-2 text-xs text-[var(--ink-primary)]">
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--success)]" aria-hidden="true" />
                <span>All Pro mocks, full bank, Mistakes Deck &amp; filters</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--success)]" aria-hidden="true" />
                <span>Ideal for final week exam cramming</span>
              </li>
            </ul>
          </div>

          <div className="mt-5 space-y-2.5">
            <p className="rounded-lg bg-[var(--surface-soft)] p-2.5 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
              {PRICING_PLANS.weekly.checkoutDisclosure}
            </p>
            <button
              type="button"
              onClick={() => handleCheckout('weekly')}
              disabled={loadingPlan !== null}
              className="tactile-press min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--canvas)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover-surface disabled:opacity-60"
            >
              {loadingPlan === 'weekly'
                ? 'Redirecting...'
                : 'Start Weekly Cram Pass — $9.99/wk'}
            </button>
          </div>
        </div>
      </div>

      {/* Refund Summary + Restore + Dev Mode */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-soft)] p-4 text-xs text-[var(--ink-secondary)]">
        <p className="font-medium text-[var(--ink-primary)]">Refund &amp; Cancellation Summary</p>
        <p className="mt-1 leading-relaxed">{REFUND_POLICY_TEXT}</p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={openRestore}
            className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--card)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] hover-surface"
          >
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            Restore Purchase
          </button>

          <Link
            href="/privacy"
            onClick={onNavigate}
            className="inline-flex min-h-[44px] items-center px-1.5 text-xs font-medium text-[var(--accent)] hover:underline"
          >
            Privacy
          </Link>
          <Link
            href="/terms"
            onClick={onNavigate}
            className="inline-flex min-h-[44px] items-center px-1.5 text-xs font-medium text-[var(--accent)] hover:underline"
          >
            Terms
          </Link>
          <Link
            href="/sources"
            onClick={onNavigate}
            className="inline-flex min-h-[44px] items-center gap-1 px-1.5 text-xs font-medium text-[var(--accent)] hover:underline"
          >
            Sources
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {DEV_UNLOCK_VISIBLE && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--warning)] bg-[var(--warning-soft)] px-4 py-3 text-xs">
          <div className="flex items-center gap-2 text-[var(--warning)]">
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="font-semibold">
              Dev Mode: Simulate Pro Unlock (sets local signed 24h cookie; disabled in production)
            </span>
          </div>
          <button
            type="button"
            onClick={handleToggleDevUnlock}
            disabled={loadingPlan === 'dev'}
            className="tactile-press min-h-[44px] rounded-lg border border-[var(--warning)] bg-[var(--card)] px-3.5 font-semibold text-[var(--ink-primary)] hover-surface"
          >
            {entitlement.isPro && entitlement.plan === 'dev'
              ? 'Disable Dev Pro Unlock'
              : 'Enable Dev Pro Unlock'}
          </button>
        </div>
      )}

      <DisclaimerBlock compact={compact} />
    </div>
  );
}
