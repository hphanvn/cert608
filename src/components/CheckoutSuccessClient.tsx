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
  const { refreshEntitlement, refreshAuthAndSync } = useApp();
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
          'Your payment has not completed or has already expired. If you were charged, click Retry or use Restore Purchase.',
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
          setErrorMessage(
            'Your payment has not completed or has already expired.',
          );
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
            className="mx-auto h-9 w-9 animate-spin text-[var(--accent)]"
            aria-hidden="true"
          />
          <h1 className="text-xl font-bold text-[var(--ink-primary)]">
            Activating Cert608 Pro...
          </h1>
          <p className="text-sm text-[var(--ink-secondary)]">
            Confirming your purchase securely with Stripe and caching questions for offline study.
          </p>
        </div>
      )}

      {status === 'success' && (
        <div className="space-y-4 text-center">
          <CheckCircle2
            className="mx-auto h-10 w-10 text-[var(--success)]"
            aria-hidden="true"
          />
          <h1 className="text-2xl font-bold text-[var(--ink-primary)]">
            Cert608 Pro Unlocked
          </h1>
          <p className="text-sm text-[var(--ink-secondary)]">
            Your Pro access is active and ready. Start a timed mock exam or drill all study filters.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {unlockedPlan === 'team15' && (
              <Link
                href="/team"
                className="tactile-press inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)]"
              >
                Open Team Dashboard
              </Link>
            )}
            <Link
              href="/study"
              className="tactile-press inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)]"
            >
              Open Study Mode
            </Link>
            <Link
              href="/exam"
              className="tactile-press inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--border-hairline)] px-4 text-sm font-medium text-[var(--ink-primary)] hover-surface"
            >
              Launch Mock Exam
            </Link>
          </div>
        </div>
      )}

      {status === 'error' && (
        <div className="space-y-4 text-center">
          <XCircle
            className="mx-auto h-10 w-10 text-[var(--error)]"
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
                className="tactile-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)]"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Retry Verification</span>
              </button>
            )}
            <Link
              href="/pricing"
              className="tactile-press inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--border-hairline)] px-4 text-sm font-medium text-[var(--ink-primary)] hover-surface"
            >
              Back to Pricing
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
