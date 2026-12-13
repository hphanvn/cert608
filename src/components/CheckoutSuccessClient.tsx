'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Loader2, RefreshCw, XCircle } from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { webStripeBillingProvider } from '@/lib/billing/webStripeProvider';

interface CheckoutSuccessClientProps {
  sessionId: string | null;
}

export function CheckoutSuccessClient({
  sessionId,
}: CheckoutSuccessClientProps) {
  const { authUser, openAccount, refreshEntitlement, refreshAuthAndSync } = useApp();
  const [unlockedPlan, setUnlockedPlan] = useState<string | undefined>(undefined);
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
        await refreshEntitlement();
        await refreshAuthAndSync();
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
  }, [refreshAuthAndSync, refreshEntitlement, sessionId]);

  useEffect(() => {
    if (!sessionId) return;
    let active = true;
    (async () => {
      try {
        const ent = await webStripeBillingProvider.verifySession(sessionId);
        if (!active) return;
        if (ent.isPro) {
          setUnlockedPlan(ent.plan);
          await refreshEntitlement();
          await refreshAuthAndSync();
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
  }, [refreshAuthAndSync, refreshEntitlement, sessionId]);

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
