'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { CheckCircle2, Cloud, Gift, LogOut, RefreshCw, User, Users, X } from 'lucide-react';
import { useApp } from '@/components/AppProvider';

export function AccountModal() {
  const {
    accountOpen,
    closeAccount,
    authUser,
    authTeams,
    syncStatus,
    syncNow,
    logout,
    refreshAuthAndSync,
    locale,
  } = useApp();

  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [challengeToken, setChallengeToken] = useState('');
  const [devHint, setDevHint] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [profileSaved, setProfileSaved] = useState(false);

  if (!accountOpen) return null;

  const isEs = locale === 'es';

  const handleRequestOtp = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setDevHint(null);
    try {
      const res = await fetch('/api/v1/auth/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), purpose: 'login' }),
      });
      const data = (await res.json()) as {
        challengeToken?: string;
        devCodePreview?: string;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.challengeToken) {
        throw new Error(data.message || data.error || 'Could not send code.');
      }
      setChallengeToken(data.challengeToken);
      if (data.devCodePreview) {
        setDevHint(data.devCodePreview);
      }
      setStep('code');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          code: code.trim(),
          challengeToken,
          clientType: 'web',
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.message || data.error || 'Verification failed.');
      }
      await refreshAuthAndSync();
      setStep('email');
      setCode('');
      setDevHint(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveName = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setProfileSaved(false);
    try {
      const res = await fetch('/api/v1/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayName: displayName.trim() || null }),
      });
      if (res.ok) {
        await refreshAuthAndSync();
        setProfileSaved(true);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 sm:items-center sm:p-4"
    >
      <div className="w-full max-w-md rounded-t-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 shadow-xl sm:rounded-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <User className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="account-modal-title"
                className="text-lg font-bold text-[var(--ink-primary)]"
              >
                {authUser
                  ? isEs
                    ? 'Cuenta y Nube'
                    : 'Account & Sync'
                  : isEs
                    ? 'Entrar sin Contraseña'
                    : 'Quick Email Sign-In'}
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                {authUser
                  ? authUser.email
                  : isEs
                    ? 'Guarda tu progreso en la nube'
                    : 'Sync progress across devices'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeAccount}
            aria-label="Close account modal"
            className="tactile-press flex h-11 w-11 items-center justify-center rounded-xl text-[var(--ink-secondary)] hover-surface"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {authUser ? (
          <div className="mt-4 space-y-4">
            <div className="flex items-center justify-between rounded-xl bg-[var(--surface-soft)] px-3.5 py-2.5 text-xs">
              <div className="flex items-center gap-2 font-semibold text-[var(--ink-primary)]">
                <Cloud className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                <span>
                  {syncStatus === 'syncing'
                    ? isEs
                      ? 'Sincronizando...'
                      : 'Syncing...'
                    : syncStatus === 'synced'
                      ? isEs
                        ? 'Sincronizado'
                        : 'Synced'
                      : isEs
                        ? 'Listo'
                        : 'Ready'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void syncNow()}
                className="tactile-press inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-[var(--card)] px-3 font-semibold text-[var(--accent)] hover-surface"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isEs ? 'Sincronizar' : 'Sync'}</span>
              </button>
            </div>

            <form onSubmit={handleSaveName} className="space-y-2">
              <label
                htmlFor="account-display-name"
                className="block text-xs font-semibold text-[var(--ink-primary)]"
              >
                {isEs ? 'Tu Nombre (para Reportes)' : 'Your Name (for Reports)'}
              </label>
              <div className="flex gap-2">
                <input
                  id="account-display-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={authUser.displayName ?? 'Alex Rivera'}
                  className="min-h-[48px] flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--canvas)] px-3 text-sm text-[var(--ink-primary)]"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="tactile-press min-h-[48px] rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-ink)]"
                >
                  {isEs ? 'Guardar' : 'Save'}
                </button>
              </div>
              {profileSaved && (
                <p className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--success)]">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isEs ? 'Guardado' : 'Saved'}</span>
                </p>
              )}
            </form>

            {authTeams.length > 0 && (
              <div className="rounded-xl bg-[var(--surface-soft)] p-3 text-xs">
                <p className="font-bold text-[var(--ink-primary)]">
                  {isEs ? 'Equipos' : 'Teams'} ({authTeams.length})
                </p>
                <ul className="mt-1.5 space-y-1 text-[var(--ink-secondary)]">
                  {authTeams.map((tm) => (
                    <li key={tm.id} className="flex items-center justify-between">
                      <span>{tm.name}</span>
                      <span className="font-mono text-[11px] uppercase">{tm.role}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              <Link
                href="/team"
                onClick={closeAccount}
                className="tactile-press inline-flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 text-xs font-semibold text-[var(--ink-primary)] hover-surface"
              >
                <Users className="h-4 w-4" aria-hidden="true" />
                <span>{isEs ? 'Equipos' : 'Teams'}</span>
              </Link>
              <Link
                href="/refer"
                onClick={closeAccount}
                className="tactile-press inline-flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 text-xs font-semibold text-[var(--ink-primary)] hover-surface"
              >
                <Gift className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                <span>{isEs ? 'Referidos' : 'Refer & Earn'}</span>
              </Link>
              <button
                type="button"
                onClick={() => void logout()}
                className="tactile-press inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] px-4 text-xs font-semibold text-[var(--error)] hover-surface"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>{isEs ? 'Salir' : 'Sign Out'}</span>
              </button>
            </div>
          </div>
        ) : step === 'email' ? (
          <form onSubmit={handleRequestOtp} className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="auth-email"
                className="block text-sm font-semibold text-[var(--ink-primary)]"
              >
                {isEs ? 'Correo electrónico' : 'Email address'}
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tech@example.com"
                className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--canvas)] px-3 text-sm text-[var(--ink-primary)]"
              />
              <p className="mt-1.5 text-xs text-[var(--ink-muted)]">
                {isEs
                  ? 'Te enviamos un código de 6 dígitos.'
                  : 'We send a 6-digit code — no password.'}
              </p>
            </div>
            {error && (
              <p role="alert" className="text-xs font-semibold text-[var(--error)]">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="tactile-press min-h-[48px] w-full rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              {busy
                ? isEs
                  ? 'Enviando...'
                  : 'Sending...'
                : isEs
                  ? 'Enviar Código'
                  : 'Send 6-Digit Code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="mt-4 space-y-4">
            <p className="text-xs text-[var(--ink-secondary)]">
              {isEs ? 'Código enviado a' : 'Code sent to'}{' '}
              <strong className="text-[var(--ink-primary)]">{email}</strong>
            </p>
            {devHint && (
              <p className="rounded-xl bg-[var(--warning-soft)] px-3 py-2 font-mono text-xs font-bold text-[var(--warning)]">
                Dev Code: {devHint}
              </p>
            )}
            <input
              type="text"
              inputMode="numeric"
              pattern="\d{6}"
              maxLength={6}
              required
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="000000"
              className="min-h-[52px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--canvas)] px-3 text-center font-mono text-xl tracking-widest text-[var(--ink-primary)] tabular-nums"
            />
            {error && (
              <p role="alert" className="text-xs font-semibold text-[var(--error)]">
                {error}
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setStep('email');
                  setError(null);
                }}
                className="tactile-press min-h-[48px] flex-1 rounded-xl border border-[var(--border-hairline)] px-4 text-sm font-semibold text-[var(--ink-secondary)]"
              >
                {isEs ? 'Atrás' : 'Back'}
              </button>
              <button
                type="submit"
                disabled={busy || code.length !== 6}
                className="tactile-press min-h-[48px] flex-1 rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)] disabled:opacity-60"
              >
                {busy ? (isEs ? 'Entrando...' : 'Verifying...') : isEs ? 'Entrar' : 'Verify'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
