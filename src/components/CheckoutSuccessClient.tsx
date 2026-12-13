'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Gift,
  Loader2,
  RefreshCw,
  Share2,
  XCircle,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { trackFunnelEvent } from '@/lib/analytics/events';
import { webStripeBillingProvider } from '@/lib/billing/webStripeProvider';

interface CheckoutSuccessClientProps {
  sessionId: string | null;
}

export function CheckoutSuccessClient({
  sessionId,
}: CheckoutSuccessClientProps) {
  const {
    authUser,
    openAccount,
    refreshEntitlement,
    refreshAuthAndSync,
    refreshMyReferral,
  } = useApp();
  const [unlockedPlan, setUnlockedPlan] = useState<string | undefined>(undefined);
  const [referralCode, setReferralCode] = useState<string | undefined>(undefined);
  const [copiedRef, setCopiedRef] = useState(false);
  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>(
    sessionId ? 'verifying' : 'error',
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(
    sessionId ? null : 'Missing Stripe Checkout session ID.',
  );

  const runVerification = useCallback(async () => {
    if (!sessionId) {
      setStatus('error');
      setErrorMessage('Missing Stripe Checkout session ID.');
      return;
    }

    setStatus('verifying');
    setErrorMessage(null);

    try {
      const ent = await webStripeBillingProvider.verifySession(sessionId);
      if (ent.isPro) {
        setUnlockedPlan(ent.plan);
        setReferralCode(ent.referralCode);
        await refreshEntitlement();
        await refreshAuthAndSync();
        await refreshMyReferral();
        setStatus('success');
      } else {
        setStatus('error');
        setErrorMessage(
          'Payment not completed yet. Click Retry or use Restore Purchase.',
        );
      }
    } catch (err) {
      setStatus('error');
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to verify checkout session.',
      );
    }
  }, [refreshAuthAndSync, refreshEntitlement, refreshMyReferral, sessionId]);

  useEffect(() => {
    if (!sessionId) return;
    let active = true;
    (async () => {
      try {
        const ent = await webStripeBillingProvider.verifySession(sessionId);
        if (!active) return;
        if (ent.isPro) {
          setUnlockedPlan(ent.plan);
          setReferralCode(ent.referralCode);
          await refreshEntitlement();
          await refreshAuthAndSync();
          await refreshMyReferral();
          if (!active) return;
          setStatus('success');
        } else {
          setStatus('error');
          setErrorMessage('Your payment has not completed or has already expired.');
        }
      } catch (err) {
        if (!active) return;
        setStatus('error');
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Unable to verify checkout session.',
        );
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshAuthAndSync, refreshEntitlement, refreshMyReferral, sessionId]);

  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-6 sm:p-8">
      {status === 'verifying' && (
        <div className="space-y-3 text-center">
          <Loader2
            className="mx-auto h-10 w-10 animate-spin text-[var(--accent)]"
            aria-hidden="true"
          />
          <h1 className="text-xl font-bold text-[var(--ink-primary)]">
            Activating Cert608 Pro...
          </h1>
          <p className="text-sm text-[var(--ink-secondary)]">
            Confirming your pass with Stripe.
          </p>
        </div>
      )}

      {status === 'success' && (
        <div className="space-y-4 text-center">
          <CheckCircle2
            className="mx-auto h-12 w-12 text-[var(--success)]"
            aria-hidden="true"
          />
          <h1 className="text-2xl font-bold text-[var(--ink-primary)]">
            {unlockedPlan === 'team15'
              ? 'Team Pass Activated (15 Seats)'
              : 'Cert608 Pro Unlocked'}
          </h1>
          <p className="text-sm text-[var(--ink-secondary)]">
            {unlockedPlan === 'team15' && !authUser
              ? 'Your 15-seat Shop / School Team is ready. Sign in with the email you used at Stripe checkout to generate invite codes and view the Readiness Roster.'
              : 'You now have full access to the question bank and mock exams.'}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {unlockedPlan === 'team15' && !authUser && (
              <>
                <button
                  type="button"
                  onClick={openAccount}
                  className="tactile-press inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)]"
                >
                  Sign In to Manage Team
                </button>
                <Link
                  href="/team"
                  className="tactile-press inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[var(--border-hairline)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover-surface"
                >
                  Team Page
                </Link>
              </>
            )}
            {unlockedPlan === 'team15' && authUser && (
              <Link
                href="/team"
                className="tactile-press inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)]"
              >
                Open Team Dashboard
              </Link>
            )}
            {unlockedPlan !== 'team15' && (
              <Link
                href="/study"
                className="tactile-press inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)]"
              >
                Start Practice
              </Link>
            )}
            <Link
              href="/exam"
              className="tactile-press inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[var(--border-hairline)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover-surface"
            >
              Mock Exam
            </Link>
          </div>

          {referralCode &&
            (unlockedPlan === 'pass90' || unlockedPlan === 'cram14') && (
              <div className="mt-5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-soft)] p-4 text-left">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--accent)]">
                  <Gift className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {unlockedPlan === 'pass90'
                      ? 'Get Up to $20 Back — Share With Classmates'
                      : 'Get Up to $10 Back — Share With Classmates'}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  Classmates get <strong>$5 off</strong> the 90-Day Pass, and you get{' '}
                  <strong>$5 refunded</strong> to your card per friend. Your code:{' '}
                  <span className="font-mono font-bold text-[var(--ink-primary)]">
                    {referralCode}
                  </span>
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const origin =
                        typeof window !== 'undefined'
                          ? window.location.origin
                          : 'https://www.cert608.com';
                      const url = `${origin}/?ref=${referralCode}`;
                      try {
                        await navigator.clipboard?.writeText(url);
                        trackFunnelEvent('referral_link_copied');
                        setCopiedRef(true);
                        window.setTimeout(() => setCopiedRef(false), 1800);
                      } catch {
                        // Ignore clipboard errors
                      }
                    }}
                    className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--card)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] border border-[var(--border-strong)] hover-surface"
                  >
                    {copiedRef ? (
                      <Check className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{copiedRef ? 'Link Copied' : 'Copy Invite Link'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const origin =
                        typeof window !== 'undefined'
                          ? window.location.origin
                          : 'https://www.cert608.com';
                      const url = `${origin}/?ref=${referralCode}`;
                      trackFunnelEvent('referral_link_copied');
                      if (
                        typeof navigator !== 'undefined' &&
                        typeof navigator.share === 'function'
                      ) {
                        await navigator
                          .share({
                            title: '$5 Off Cert608 EPA 608 Prep',
                            text: `Use my Cert608 classmate link for $5 off the 90-Day EPA 608 Pass: ${url}`,
                            url,
                          })
                          .catch(() => null);
                      } else {
                        await navigator.clipboard?.writeText(url).catch(() => null);
                        setCopiedRef(true);
                        window.setTimeout(() => setCopiedRef(false), 1800);
                      }
                    }}
                    className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--card)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] hover-surface"
                  >
                    <Share2 className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                    <span>Share</span>
                  </button>
                  <Link
                    href="/refer"
                    className="inline-flex min-h-[44px] items-center px-2 text-xs font-semibold text-[var(--accent)] hover:underline"
                  >
                    Track Cashback →
                  </Link>
                </div>
              </div>
            )}
        </div>
      )}

      {status === 'error' && (
        <div className="space-y-4 text-center">
          <XCircle
            className="mx-auto h-12 w-12 text-[var(--error)]"
            aria-hidden="true"
          />
          <h1 className="text-xl font-bold text-[var(--ink-primary)]">
            Could Not Confirm Checkout
          </h1>
          <p className="text-sm text-[var(--ink-secondary)]">
            {errorMessage || 'Please retry verification or return to pricing.'}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {sessionId && (
              <button
                type="button"
                onClick={runVerification}
                className="tactile-press inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)]"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Retry</span>
              </button>
            )}
            <Link
              href="/pricing"
              className="tactile-press inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[var(--border-hairline)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover-surface"
            >
              Back to Pricing
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
