'use client';

import { useState, type FormEvent } from 'react';
import { KeyRound, X } from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { webStripeBillingProvider } from '@/lib/billing/webStripeProvider';

export function RestoreModal() {
  const { restoreOpen, closeRestore, refreshEntitlement, closePaywall } = useApp();
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [challengeToken, setChallengeToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!restoreOpen) return null;

  const handleClose = () => {
    setError(null);
    setSuccessMsg(null);
    closeRestore();
  };

  const handleRequestCode = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await webStripeBillingProvider.requestRestore(email.trim());
      setChallengeToken(res.challengeToken);
      setStep('code');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to send verification code.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyCode = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const ent = await webStripeBillingProvider.verifyRestore({
        email: email.trim(),
        code: code.trim(),
        challengeToken,
      });
      if (ent.isPro) {
        await refreshEntitlement();
        setSuccessMsg('Pro access restored on this device.');
        setTimeout(() => {
          closeRestore();
          closePaywall();
          setStep('email');
          setCode('');
          setSuccessMsg(null);
        }, 900);
      } else {
        setError('Could not restore Pro access.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="restore-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
              <KeyRound className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="restore-modal-title"
                className="text-lg font-semibold text-[var(--ink-primary)]"
              >
                Restore Pro Purchase
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Verify the email used at checkout
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close restore modal"
            className="tactile-press flex h-11 w-11 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover-surface"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {step === 'email' ? (
          <form onSubmit={handleRequestCode} className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="restore-email"
                className="block text-sm font-medium text-[var(--ink-primary)]"
              >
                Checkout email address
              </label>
              <input
                id="restore-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[var(--border-strong)] bg-[var(--canvas)] px-3 text-sm text-[var(--ink-primary)]"
              />
              <p className="mt-1.5 text-xs text-[var(--ink-muted)]">
                If an active 14-Day, 90-Day, Team Pass, or legacy purchase matches this email, we will send a 6-digit verification code.
              </p>
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-[var(--error)]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="tactile-press min-h-[44px] w-full rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              {busy ? 'Sending code...' : 'Send 6-Digit Code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyCode} className="mt-4 space-y-4">
            <p className="text-xs text-[var(--ink-secondary)]">
              Enter the 6-digit code sent to <strong className="text-[var(--ink-primary)]">{email}</strong>. Expires in 10 minutes.
            </p>
            <div>
              <label
                htmlFor="restore-code"
                className="block text-sm font-medium text-[var(--ink-primary)]"
              >
                6-digit verification code
              </label>
              <input
                id="restore-code"
                type="text"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[var(--border-strong)] bg-[var(--canvas)] px-3 font-mono text-lg tracking-widest text-[var(--ink-primary)] tabular-nums"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-[var(--error)]">
                {error}
              </p>
            )}
            {successMsg && (
              <p role="status" className="text-xs font-medium text-[var(--success)]">
                {successMsg}
              </p>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setStep('email');
                  setError(null);
                }}
                className="tactile-press min-h-[44px] flex-1 rounded-xl border border-[var(--border-hairline)] px-4 text-sm font-medium text-[var(--ink-secondary)] hover-surface"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={busy || code.length !== 6}
                className="tactile-press min-h-[44px] flex-1 rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
              >
                {busy ? 'Verifying...' : 'Verify & Restore'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
