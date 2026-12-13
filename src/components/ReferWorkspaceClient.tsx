'use client';

import Link from 'next/link';
import { useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  Gift,
  GraduationCap,
  Link2,
  Mail,
  Share2,
  Sparkles,
  Users,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { DisclaimerBlock } from '@/components/DisclaimerBlock';
import { trackFunnelEvent } from '@/lib/analytics/events';
import { sanitizeRefCode } from '@/lib/billing/checkoutParams';
import { formatUsdFromCents } from '@/lib/referrals';

const SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || 'support@cert608.com';

export function ReferWorkspaceClient() {
  const {
    locale,
    entitlement,
    myReferral,
    activeReferral,
    applyReferralCode,
    openPaywall,
  } = useApp();

  const isEs = locale === 'es';
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [codeInput, setCodeInput] = useState('');
  const [codeFeedback, setCodeFeedback] = useState<string | null>(null);
  const [checkingCode, setCheckingCode] = useState(false);
  const [partnerHandle, setPartnerHandle] = useState('mike_hvac');

  const safePartnerRef = useMemo(() => {
    const cleaned = partnerHandle
      .trim()
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 40);
    return sanitizeRefCode(cleaned) ?? 'partner';
  }, [partnerHandle]);

  const origin =
    typeof window !== 'undefined'
      ? window.location.origin
      : 'https://www.cert608.com';

  const copyText = async (
    id: string,
    text: string,
    trackReferralEvent = false,
  ) => {
    try {
      await navigator.clipboard?.writeText(text);
      if (trackReferralEvent) {
        trackFunnelEvent('referral_link_copied');
      }
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
      // Ignore clipboard permission failures
    }
  };

  const handleShareReferral = async () => {
    if (!myReferral?.shareUrl || !myReferral.code) return;
    trackFunnelEvent('referral_link_copied');
    const text = isEs
      ? `Usa mi código ${myReferral.code} para obtener $5 de descuento en el Pase de 90 Días de Cert608 (EPA 608 2027): ${myReferral.shareUrl}`
      : `Use my Cert608 classmate link (${myReferral.code}) for $5 off the 90-Day EPA 608 Pass: ${myReferral.shareUrl}`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator
        .share({
          title: 'Cert608 — $5 Off EPA 608 Prep',
          text,
          url: myReferral.shareUrl,
        })
        .catch(() => null);
      return;
    }
    await copyText('share-url', myReferral.shareUrl, false);
  };

  const handleApplyCode = async (e: FormEvent) => {
    e.preventDefault();
    if (!codeInput.trim()) return;
    setCheckingCode(true);
    setCodeFeedback(null);
    try {
      const res = await applyReferralCode(codeInput);
      if (res.valid && res.code) {
        setCodeInput('');
        setCodeFeedback(
          isEs
            ? `¡Listo! Código ${res.code} aplicado: $5 de descuento en el Pase de 90 Días ($19.99).`
            : `Applied ${res.code}! You get $5 off the 90-Day Exam Pass ($19.99).`,
        );
      } else {
        setCodeFeedback(
          isEs
            ? 'Código inválido, expirado o no disponible.'
            : 'Code is invalid, expired, or unavailable.',
        );
      }
    } finally {
      setCheckingCode(false);
    }
  };

  const partnerLinks = [
    {
      id: 'partner-diag',
      label: isEs
        ? 'Quiz Diagnóstico Gratis (20 Preguntas)'
        : 'Free 20-Q 2027 Diagnostic',
      url: `${origin}/exam?mode=diagnostic&ref=${safePartnerRef}`,
    },
    {
      id: 'partner-ref',
      label: isEs
        ? 'Guía Rápida EPA 608 Imprimible (2027)'
        : 'Printable 2027 HVAC Cheat Sheet',
      url: `${origin}/reference?ref=${safePartnerRef}`,
    },
    {
      id: 'partner-es',
      label: isEs ? 'Página en Español (/es)' : 'Spanish Prep Landing Page (/es)',
      url: `${origin}/es?ref=${safePartnerRef}`,
    },
  ];

  const partnerMailto = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
    '[Cert608 Partner] Instructor / Creator Promo Code Request',
  )}&body=${encodeURIComponent(
    `Hi Cert608 team,\n\nI'd like a custom student/follower promo code (e.g. ${safePartnerRef.toUpperCase()}20) for EPA 608 prep.\n\nName / Channel / School:\nEstimated monthly students or viewers:\nPreferred promo code:\n`,
  )}`;

  const redemptionsCount = myReferral?.redemptionsCount ?? 0;
  const maxRedemptions = myReferral?.maxRedemptions ?? 4;
  const progressPct = Math.min(
    100,
    Math.round((redemptionsCount / Math.max(1, maxRedemptions)) * 100),
  );

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold text-[var(--accent)]">
          <Gift className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {isEs
              ? 'Programa de Referidos y Socios'
              : 'Classmate Cashback & Partner Program'}
          </span>
        </span>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
          {isEs
            ? 'Da $5 de Descuento, Recibe $5 de Reembolso'
            : 'Give $5 Off, Get $5 Cashback Per Classmate'}
        </h1>
        <p className="max-w-2xl text-sm text-[var(--ink-secondary)]">
          {isEs
            ? 'Comparte Cert608 con tu clase o taller. Cuando un compañero compra el Pase de 90 Días con tu enlace, paga $19.99 en lugar de $24.99 y te reembolsamos $5 automáticamente a tu tarjeta.'
            : 'Studying with classmates or coworkers? Share your link: they save $5 on the 90-Day Exam Pass ($19.99 instead of $24.99), and Stripe automatically refunds $5 back to your original card for each friend.'}
        </p>
      </header>

      {/* Section 1: Classmate Cashback */}
      {myReferral?.eligible && myReferral.code ? (
        <section className="rounded-2xl border-2 border-[var(--accent)] bg-[var(--card)] p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                {isEs ? 'Tu Código de Compañero' : 'Your Classmate Referral Code'}
              </p>
              <p className="mt-1 font-mono text-2xl font-bold tracking-wide text-[var(--ink-primary)] sm:text-3xl">
                {myReferral.code}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                {isEs
                  ? `Hasta ${maxRedemptions} compañeros (${formatUsdFromCents(myReferral.maxCashbackCents ?? 2000)} máx. en reembolsos automáticos).`
                  : `Up to ${maxRedemptions} classmates (${formatUsdFromCents(myReferral.maxCashbackCents ?? 2000)} max cashback refunded to your card).`}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  void copyText('share-url', myReferral.shareUrl ?? '', true)
                }
                className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
              >
                {copiedId === 'share-url' ? (
                  <Check className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {copiedId === 'share-url'
                    ? isEs
                      ? 'Enlace Copiado'
                      : 'Link Copied'
                    : isEs
                      ? 'Copiar Enlace'
                      : 'Copy Invite Link'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => void handleShareReferral()}
                className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--canvas)] px-4 text-xs font-semibold text-[var(--ink-primary)] hover-surface"
              >
                <Share2 className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                <span>{isEs ? 'Compartir' : 'Share'}</span>
              </button>
            </div>
          </div>

          {/* Share URL preview */}
          <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-soft)] px-3.5 py-2.5 text-xs">
            <span className="truncate font-mono text-[var(--ink-secondary)]">
              {myReferral.shareUrl}
            </span>
            <button
              type="button"
              onClick={() =>
                void copyText('code-only', myReferral.code ?? '', true)
              }
              className="shrink-0 font-semibold text-[var(--accent)] hover:underline"
            >
              {copiedId === 'code-only'
                ? isEs
                  ? 'Copiado'
                  : 'Copied'
                : isEs
                  ? 'Copiar código'
                  : 'Copy code'}
            </button>
          </div>

          {/* Cashback Progress */}
          <div className="mt-5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
              <span className="text-[var(--ink-primary)]">
                {isEs
                  ? `${redemptionsCount} de ${maxRedemptions} compañeros referidos`
                  : `${redemptionsCount} of ${maxRedemptions} classmates joined`}
              </span>
              <span className="font-mono text-[var(--success)] tabular-nums">
                {formatUsdFromCents(myReferral.refundedCentsTotal ?? 0)} /{' '}
                {formatUsdFromCents(myReferral.maxCashbackCents ?? 2000)}{' '}
                {isEs ? 'reembolsado' : 'refunded'}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-soft)]">
              <div
                className="h-full rounded-full bg-[var(--success)] transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Redemptions list */}
          <div className="mt-5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
              {isEs ? 'Historial de Recompensas' : 'Referral Activity'}
            </h2>
            {myReferral.redemptions && myReferral.redemptions.length > 0 ? (
              <ul className="mt-2 divide-y divide-[var(--border-hairline)] rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)]">
                {myReferral.redemptions.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-mono font-semibold text-[var(--ink-primary)]">
                        {item.maskedEmail}
                      </span>
                      <span className="ml-2 text-[var(--ink-muted)]">
                        {new Date(item.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <span
                      className={`rounded-md px-2 py-0.5 font-semibold ${
                        item.rewardStatus === 'refunded'
                          ? 'bg-[var(--success-soft)] text-[var(--success)]'
                          : item.rewardStatus === 'pending'
                            ? 'bg-[var(--warning-soft)] text-[var(--warning)]'
                            : 'bg-[var(--surface-soft)] text-[var(--ink-secondary)]'
                      }`}
                    >
                      {item.rewardStatus === 'refunded'
                        ? `${formatUsdFromCents(item.rewardCents)} refunded`
                        : item.rewardStatus === 'pending'
                          ? 'Processing'
                          : 'Recorded'}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-[var(--ink-muted)]">
                {isEs
                  ? 'Aún no hay referidos. Comparte tu enlace en el grupo de clase o taller.'
                  : 'No classmate referrals yet. Share your link in your class chat or shop group.'}
              </p>
            )}
          </div>
        </section>
      ) : (
        <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 sm:p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-[var(--surface-soft)] p-4">
              <p className="font-mono text-xs font-bold text-[var(--accent)]">
                01
              </p>
              <h2 className="mt-1 text-sm font-bold text-[var(--ink-primary)]">
                {isEs ? 'Desbloquea tu Pase' : 'Get a 90-Day or 14-Day Pass'}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                {isEs
                  ? 'Al comprar cualquier pase individual recibes tu código CLASS-XXXXXX al instante.'
                  : 'Every individual pass unlocks a personal CLASS-XXXXXX code right on your confirmation screen.'}
              </p>
            </div>
            <div className="rounded-xl bg-[var(--surface-soft)] p-4">
              <p className="font-mono text-xs font-bold text-[var(--accent)]">
                02
              </p>
              <h2 className="mt-1 text-sm font-bold text-[var(--ink-primary)]">
                {isEs ? 'Compártelo con tu Clase' : 'Classmates Save $5'}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                {isEs
                  ? 'Tus compañeros pagan $19.99 (en vez de $24.99) en el Pase de 90 Días.'
                  : 'Friends using your link pay $19.99 instead of $24.99 for the 90-Day Exam Pass.'}
              </p>
            </div>
            <div className="rounded-xl bg-[var(--surface-soft)] p-4">
              <p className="font-mono text-xs font-bold text-[var(--accent)]">
                03
              </p>
              <h2 className="mt-1 text-sm font-bold text-[var(--ink-primary)]">
                {isEs ? 'Reembolso Automático' : 'Auto $5 Refund to Your Card'}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                {isEs
                  ? 'Stripe reembolsa $5 directo a tu tarjeta por cada amigo (hasta 4 amigos = $20).'
                  : 'Stripe automatically refunds $5 back to your card per friend (up to 4 friends = $20 back).'}
              </p>
            </div>
          </div>

          {!entitlement.isPro && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-4">
              <button
                type="button"
                onClick={openPaywall}
                className="tactile-press inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isEs
                    ? 'Desbloquear Pro y Obtener Código'
                    : 'Unlock Pro & Get Your Code'}
                </span>
              </button>

              <form
                onSubmit={handleApplyCode}
                className="flex flex-1 flex-wrap items-center justify-end gap-2"
              >
                <input
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  placeholder="CLASS-XXXXXX"
                  aria-label="Classmate referral code"
                  className="min-h-[44px] w-40 rounded-xl border border-[var(--border-strong)] bg-[var(--canvas)] px-3 font-mono text-xs uppercase text-[var(--ink-primary)]"
                />
                <button
                  type="submit"
                  disabled={checkingCode || !codeInput.trim()}
                  className="tactile-press min-h-[44px] rounded-xl border border-[var(--border-strong)] bg-[var(--canvas)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] hover-surface disabled:opacity-55"
                >
                  {checkingCode
                    ? isEs
                      ? 'Verificando...'
                      : 'Checking...'
                    : isEs
                      ? 'Aplicar $5'
                      : 'Apply $5 Off'}
                </button>
              </form>
            </div>
          )}

          {entitlement.isPro && myReferral?.reason === 'dev_preview' && (
            <p className="mt-4 text-xs text-[var(--ink-muted)]">
              Dev Preview mode is active. Real Stripe purchases generate live{' '}
              <code className="font-mono">CLASS-XXXXXX</code> referral codes.
            </p>
          )}

          {entitlement.isPro && myReferral?.reason === 'ineligible_plan' && (
            <p className="mt-4 text-xs text-[var(--ink-muted)]">
              Classmate Cashback codes are issued on individual 90-Day and 14-Day
              passes. Team Pass owners can invite up to 15 members from the{' '}
              <Link href="/team" className="font-semibold text-[var(--accent)] hover:underline">
                Team Dashboard
              </Link>
              .
            </p>
          )}

          {(codeFeedback || activeReferral?.valid) && (
            <p
              className={`mt-3 text-xs font-semibold ${
                activeReferral?.valid
                  ? 'text-[var(--success)]'
                  : 'text-[var(--error)]'
              }`}
            >
              {codeFeedback ??
                (activeReferral?.valid && activeReferral.code
                  ? `Active classmate discount: ${activeReferral.code} ($5 off 90-Day Pass)`
                  : '')}
            </p>
          )}
        </section>
      )}

      {/* Section 2: Instructor & Creator Partner Program */}
      <section
        id="partners"
        className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
              <GraduationCap className="h-4 w-4" aria-hidden="true" />
              <span>
                {isEs
                  ? 'Instructores, Escuelas y Creadores HVAC'
                  : 'HVAC Instructors, Trade Schools & Creators'}
              </span>
            </div>
            <h2 className="text-lg font-bold text-[var(--ink-primary)] sm:text-xl">
              {isEs
                ? 'Código de Descuento Personalizado + Enlaces con Atribución'
                : 'Custom Student Promo Codes & Tracked Links'}
            </h2>
            <p className="max-w-2xl text-xs leading-relaxed text-[var(--ink-secondary)] sm:text-sm">
              {isEs
                ? '¿Enseñas EPA 608 en una escuela técnica, distribuidor o canal de YouTube/TikTok? Solicita un código Stripe (ej. MIKE20 para 20% de descuento) con seguimiento de ventas y acceso gratis para instructor.'
                : 'Teaching an EPA 608 cohort, running a supply-house class, or posting HVAC prep on YouTube/TikTok? Get a custom Stripe promo code (e.g. MIKE20 for 20% off), free instructor demo access, and partner payouts tracked in Stripe.'}
            </p>
          </div>
          <a
            href={partnerMailto}
            className="tactile-press inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
          >
            <Mail className="h-4 w-4" aria-hidden="true" />
            <span>
              {isEs ? 'Solicitar Código Partner' : 'Request Partner Promo Code'}
            </span>
          </a>
        </div>

        {/* Tracked Link Builder */}
        <div className="mt-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-soft)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="partner-ref-handle"
              className="flex items-center gap-1.5 text-xs font-bold text-[var(--ink-primary)]"
            >
              <Link2 className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              <span>
                {isEs
                  ? 'Generador de Enlaces de Socio (?ref=)'
                  : 'Partner Tracked Link Builder (?ref=)'}
              </span>
            </label>
            <Link
              href="/schools"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {isEs ? '¿Necesitas 15 asientos? Ver Escuelas' : 'Need 15 seats? See Schools'}
              </span>
            </Link>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <input
              id="partner-ref-handle"
              type="text"
              value={partnerHandle}
              onChange={(e) => setPartnerHandle(e.target.value)}
              placeholder="mike_hvac"
              maxLength={40}
              className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--canvas)] px-3 font-mono text-xs text-[var(--ink-primary)] sm:w-64"
            />
            <span className="text-xs text-[var(--ink-muted)]">
              Tag: <code className="font-mono font-semibold">{safePartnerRef}</code>
            </span>
          </div>

          <div className="mt-3 space-y-2">
            {partnerLinks.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--card)] px-3 py-2 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-[var(--ink-primary)]">
                    {item.label}
                  </p>
                  <p className="truncate font-mono text-[11px] text-[var(--ink-muted)]">
                    {item.url}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void copyText(item.id, item.url, false)}
                  className="tactile-press inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--canvas)] px-3 font-semibold text-[var(--ink-primary)] hover-surface"
                >
                  {copiedId === item.id ? (
                    <Check className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{copiedId === item.id ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      <DisclaimerBlock />
    </div>
  );
}
