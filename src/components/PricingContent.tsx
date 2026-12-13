'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  CreditCard,
  ExternalLink,
  Gift,
  KeyRound,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Ticket,
  X,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { DisclaimerBlock } from '@/components/DisclaimerBlock';
import {
  PRICING_PLANS,
  REFUND_POLICY_TEXT,
  REFUND_POLICY_TEXT_ES,
} from '@/data/regulatoryConstants';
import { trackFunnelEvent } from '@/lib/analytics/events';
import type { PaidPlanId } from '@/lib/billing/provider';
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
    openAccount,
    authUser,
    redeemTeamCode,
    refreshEntitlement,
    activeReferral,
    applyReferralCode,
    clearReferralCode,
    locale,
  } = useApp();
  const [loadingPlan, setLoadingPlan] = useState<
    PaidPlanId | 'portal' | 'dev' | 'redeem' | 'referral' | null
  >(null);
  const [error, setError] = useState<string | null>(null);
  const [seatCode, setSeatCode] = useState('');
  const [redeemSuccess, setRedeemSuccess] = useState<string | null>(null);
  const [refInput, setRefInput] = useState('');
  const [refFeedback, setRefFeedback] = useState<string | null>(null);

  const isEs = locale === 'es';
  const totalBankCount =
    bankCounts.core + bankCounts.type1 + bankCounts.type2 + bankCounts.type3;

  useEffect(() => {
    if (!compact) {
      trackFunnelEvent('pricing_viewed');
    }
  }, [compact]);

  const handleCheckout = async (plan: PaidPlanId) => {
    setLoadingPlan(plan);
    setError(null);
    try {
      const { checkoutUrl } = await webStripeBillingProvider.startCheckout(
        plan,
        activeReferral?.valid && activeReferral.code && plan === 'pass90'
          ? { ref: activeReferral.code }
          : undefined,
      );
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
      const method =
        entitlement.isPro && entitlement.plan === 'dev' ? 'DELETE' : 'POST';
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

  const handleRedeemCode = async (e: FormEvent) => {
    e.preventDefault();
    if (!authUser) {
      openAccount();
      return;
    }
    setLoadingPlan('redeem');
    setError(null);
    setRedeemSuccess(null);
    try {
      const res = await redeemTeamCode(seatCode.trim());
      setRedeemSuccess(`Joined ${res.team.name}! Pro access is now active.`);
      setSeatCode('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not redeem seat code.');
    } finally {
      setLoadingPlan(null);
    }
  };

  const handleApplyReferral = async (e: FormEvent) => {
    e.preventDefault();
    if (!refInput.trim()) return;
    setLoadingPlan('referral');
    setRefFeedback(null);
    try {
      const res = await applyReferralCode(refInput);
      if (res.valid && res.code) {
        setRefInput('');
        setRefFeedback(
          isEs
            ? `Código ${res.code} aplicado: $5 de descuento en el Pase de 90 Días.`
            : `Code ${res.code} applied: $5 off the 90-Day Exam Pass.`,
        );
      } else {
        const reasonMap: Record<string, string> = isEs
          ? {
              invalid_format: 'Formato inválido (usa CLASS-XXXXXX).',
              not_found: 'Código de referido no encontrado.',
              exhausted: 'Este código ya alcanzó su límite de usos.',
              revoked: 'Este código ya no está activo.',
              self_referral: 'No puedes usar tu propio código.',
              already_redeemed: 'Ya usaste un código de compañero antes.',
            }
          : {
              invalid_format: 'Invalid code format (expected CLASS-XXXXXX).',
              not_found: 'Referral code not found.',
              exhausted: 'This referral code has reached its redemption limit.',
              revoked: 'This referral code is no longer active.',
              self_referral: 'You cannot use your own referral code.',
              already_redeemed: 'You have already redeemed a classmate referral.',
            };
        setRefFeedback(
          reasonMap[res.reason ?? 'not_found'] ??
            (isEs ? 'Código inválido.' : 'Invalid referral code.'),
        );
      }
    } finally {
      setLoadingPlan(null);
    }
  };

  const hasValidReferral = Boolean(activeReferral?.valid && activeReferral.code);

  const expiryText = entitlement.expiresAt
    ? new Date(entitlement.expiresAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--surface-soft)] px-4 py-3 text-xs font-semibold text-[var(--ink-primary)]">
        <span>
          {isEs
            ? '¿Vas a presentar un examen supervisado, de escuela técnica o distribuidor? Un solo pago — sin suscripciones — cuesta menos que repetir el examen ($35–$150).'
            : 'Preparing for a proctored exam, trade school test, or supply-house class? One-time pass — no auto-renewal — costs less than a single retest fee ($35–$150).'}
        </span>
        <Link
          href="/schools"
          onClick={onNavigate}
          className="shrink-0 text-[var(--accent)] hover:underline"
        >
          {isEs ? '¿Escuela o Taller? Ver 15 Asientos →' : 'Training a class or shop? See 15-Seat Team Pass →'}
        </Link>
      </div>

      {entitlement.isPro && (
        <div className="rounded-xl bg-[var(--success-soft)] p-4 text-sm text-[var(--success)]">
          <p className="font-bold">
            Pro Active
            {entitlement.plan === 'cram14'
              ? ' (14-Day Pass)'
              : entitlement.plan === 'pass90'
                ? ' (90-Day Pass)'
                : entitlement.plan === 'team15'
                  ? ` (Team Pass${entitlement.teamName ? ` — ${entitlement.teamName}` : ''})`
                  : entitlement.plan === 'weekly'
                    ? ' (Legacy Weekly)'
                    : ' (Dev Preview)'}
            {expiryText ? ` · through ${expiryText}` : ''}
          </p>
          {entitlement.plan === 'weekly' && (
            <button
              type="button"
              onClick={handleManageSubscription}
              disabled={loadingPlan === 'portal'}
              className="tactile-press mt-2.5 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--card)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] hover-surface"
            >
              <CreditCard className="h-4 w-4" aria-hidden="true" />
              {loadingPlan === 'portal' ? 'Opening...' : 'Manage Legacy Subscription'}
            </button>
          )}
          {(entitlement.plan === 'pass90' || entitlement.plan === 'cram14') && (
            <Link
              href="/refer"
              onClick={onNavigate}
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-[var(--success)] underline underline-offset-2"
            >
              <Gift className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {isEs
                  ? 'Gana $5 de reembolso por cada compañero →'
                  : 'Earn $5 cashback per classmate →'}
              </span>
            </Link>
          )}
        </div>
      )}

      {hasValidReferral && activeReferral?.code && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--success)] bg-[var(--success-soft)] px-4 py-3 text-xs text-[var(--success)]">
          <div className="flex items-center gap-2 font-bold">
            <Gift className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {isEs
                ? `Descuento de Compañero (${activeReferral.code}): $5 menos en el Pase de 90 Días ($19.99 en lugar de $24.99)`
                : `Classmate Discount Applied (${activeReferral.code}): $5 off the 90-Day Exam Pass ($19.99 instead of $24.99)`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              clearReferralCode();
              setRefFeedback(null);
            }}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 font-semibold hover:bg-black/5"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isEs ? 'Quitar' : 'Remove'}</span>
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-[var(--error-soft)] px-4 py-3 text-xs font-semibold text-[var(--error)]"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* 14-Day Cram Pass */}
        <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5">
          <div>
            <h3 className="text-base font-bold text-[var(--ink-primary)]">
              {PRICING_PLANS.cram14.name}
            </h3>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-bold text-[var(--ink-primary)] tabular-nums">
                {PRICING_PLANS.cram14.priceDisplay}
              </span>
              <span className="text-xs text-[var(--ink-muted)]">14 days</span>
            </div>
            <ul className="mt-4 space-y-2 text-xs text-[var(--ink-primary)]">
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--success)]" aria-hidden="true" />
                <span>Full question bank &amp; Section exams</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--success)]" aria-hidden="true" />
                <span>Mistakes Deck &amp; Van Audio Cram</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => handleCheckout('cram14')}
            disabled={loadingPlan !== null}
            className="tactile-press mt-5 min-h-[48px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--canvas)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover-surface disabled:opacity-60"
          >
            {loadingPlan === 'cram14' ? 'Redirecting...' : 'Get 14-Day — $12.99'}
          </button>
        </div>

        {/* 90-Day Exam Pass */}
        <div className="flex flex-col justify-between rounded-2xl border-2 border-[var(--accent)] bg-[var(--card)] p-5">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-base font-bold text-[var(--ink-primary)]">
                {PRICING_PLANS.pass90.name}
              </h3>
              <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-xs font-bold text-[var(--accent)]">
                Best Value
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              {hasValidReferral ? (
                <>
                  <span className="font-mono text-sm font-semibold text-[var(--ink-muted)] line-through tabular-nums">
                    {PRICING_PLANS.pass90.priceDisplay}
                  </span>
                  <span className="font-mono text-2xl font-bold text-[var(--success)] tabular-nums">
                    $19.99
                  </span>
                </>
              ) : (
                <span className="font-mono text-2xl font-bold text-[var(--ink-primary)] tabular-nums">
                  {PRICING_PLANS.pass90.priceDisplay}
                </span>
              )}
              <span className="text-xs text-[var(--ink-muted)]">90 days</span>
            </div>
            <ul className="mt-4 space-y-2 text-xs text-[var(--ink-primary)]">
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--success)]" aria-hidden="true" />
                <span>Full {totalBankCount > 40 ? `${totalBankCount}` : '640+'} Q bank (EN/ES)</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--success)]" aria-hidden="true" />
                <span>Unlimited Section, Retake &amp; 100-Q Exams</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--success)]" aria-hidden="true" />
                <span>Mistakes Deck, A2L/2026 &amp; offline cache</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => handleCheckout('pass90')}
            disabled={loadingPlan !== null}
            className="tactile-press mt-5 min-h-[48px] w-full rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            {loadingPlan === 'pass90'
              ? 'Redirecting...'
              : hasValidReferral
                ? isEs
                  ? 'Pase 90 Días — $19.99 ($5 menos)'
                  : 'Get 90-Day — $19.99 ($5 Off)'
                : 'Get 90-Day — $24.99'}
          </button>
        </div>

        {/* Shop / School Team Pass */}
        <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5">
          <div>
            <h3 className="text-base font-bold text-[var(--ink-primary)]">
              {PRICING_PLANS.team15.name}
            </h3>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-bold text-[var(--ink-primary)] tabular-nums">
                {PRICING_PLANS.team15.priceDisplay}
              </span>
              <span className="text-xs text-[var(--ink-muted)]">15 seats · 1 yr</span>
            </div>
            <ul className="mt-4 space-y-2 text-xs text-[var(--ink-primary)]">
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--success)]" aria-hidden="true" />
                <span>15 technician seats + invite codes</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--success)]" aria-hidden="true" />
                <span>Shop Readiness Roster &amp; reports</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => handleCheckout('team15')}
            disabled={loadingPlan !== null}
            className="tactile-press mt-5 min-h-[48px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--canvas)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover-surface disabled:opacity-60"
          >
            {loadingPlan === 'team15' ? 'Redirecting...' : 'Team Pass — $199'}
          </button>
        </div>
      </div>

      {/* Buyer Confidence Strip */}
      <div className="grid grid-cols-1 gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-soft)] px-3.5 py-2.5 text-xs text-[var(--ink-primary)] sm:grid-cols-3">
        <div className="flex items-center gap-2 font-medium">
          <Check className="h-4 w-4 shrink-0 text-[var(--success)]" aria-hidden="true" />
          <span>
            {isEs
              ? 'Pago único · Sin renovación automática'
              : 'One-time payment · Never auto-renews'}
          </span>
        </div>
        <div className="flex items-center gap-2 font-medium">
          <Smartphone className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
          <span>
            {isEs
              ? 'Acceso inmediato en móvil y sin conexión'
              : 'Instant phone & offline access'}
          </span>
        </div>
        <div className="flex items-center gap-2 font-medium">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
          <span>
            {isEs
              ? 'Protección ante errores o fallas'
              : 'Billing & tech-issue protection'}
          </span>
        </div>
      </div>

      {/* Clickwrap Terms Notice */}
      <p className="text-center text-xs leading-relaxed text-[var(--ink-muted)]">
        {isEs ? (
          <>
            Pago único — sin renovación automática. Al comprar, confirmas el acceso digital inmediato a Pro y aceptas los{' '}
            <Link href="/terms" onClick={onNavigate} className="font-semibold text-[var(--accent)] hover:underline">
              Términos de Servicio
            </Link>
            , la{' '}
            <Link href="/privacy" onClick={onNavigate} className="font-semibold text-[var(--accent)] hover:underline">
              Política de Privacidad
            </Link>{' '}
            y la Política de Compra y Reembolso (herramienta de estudio — no es certificación oficial de la EPA).
          </>
        ) : (
          <>
            One-time payment — never auto-renews. By clicking a purchase button, you acknowledge immediate digital access to Pro and agree to the{' '}
            <Link href="/terms" onClick={onNavigate} className="font-semibold text-[var(--accent)] hover:underline">
              Terms of Service
            </Link>
            ,{' '}
            <Link href="/privacy" onClick={onNavigate} className="font-semibold text-[var(--accent)] hover:underline">
              Privacy Policy
            </Link>
            , and Purchase &amp; Refund Policy below (digital study aid only — not official EPA certification).
          </>
        )}
      </p>

      {/* Classmate Referral Code ($5 Off 90-Day Pass) */}
      {!hasValidReferral && !entitlement.isPro && (
        <form
          onSubmit={handleApplyReferral}
          className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-[var(--ink-primary)]">
              <Gift className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              <span>
                {isEs
                  ? '¿Tienes código de compañero? ($5 de descuento)'
                  : 'Have a Classmate Referral Code? ($5 off 90-Day Pass)'}
              </span>
            </div>
            <Link
              href="/refer"
              onClick={onNavigate}
              className="text-[11px] font-semibold text-[var(--accent)] hover:underline"
            >
              {isEs ? 'Cómo funciona →' : 'How it works →'}
            </Link>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <input
              type="text"
              value={refInput}
              onChange={(e) => setRefInput(e.target.value.toUpperCase())}
              placeholder="CLASS-XXXXXX"
              className="min-h-[48px] flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--canvas)] px-3 font-mono text-xs uppercase text-[var(--ink-primary)]"
            />
            <button
              type="submit"
              disabled={loadingPlan === 'referral' || !refInput.trim()}
              className="tactile-press min-h-[48px] rounded-xl border border-[var(--border-strong)] bg-[var(--canvas)] px-4 text-xs font-semibold text-[var(--ink-primary)] hover-surface disabled:opacity-55"
            >
              {loadingPlan === 'referral'
                ? isEs
                  ? 'Verificando...'
                  : 'Checking...'
                : isEs
                  ? 'Aplicar $5'
                  : 'Apply $5 Off'}
            </button>
          </div>
          {refFeedback && (
            <p className="mt-2 font-semibold text-[var(--error)]">
              {refFeedback}
            </p>
          )}
        </form>
      )}

      {/* Inline Shop / School Seat Code Redemption */}
      <form
        onSubmit={handleRedeemCode}
        className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 text-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold text-[var(--ink-primary)]">
            <Ticket className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span>
              {isEs ? '¿Tienes código de Taller?' : 'Have a Shop Seat Code?'}
            </span>
          </div>
          {!authUser && (
            <span className="text-[11px] text-[var(--ink-muted)]">
              {isEs ? 'Requiere entrar' : 'Sign in required'}
            </span>
          )}
        </div>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <input
            type="text"
            value={seatCode}
            onChange={(e) => setSeatCode(e.target.value.toUpperCase())}
            placeholder="CERT608-XXXX-XXXX"
            className="min-h-[48px] flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--canvas)] px-3 font-mono text-xs uppercase text-[var(--ink-primary)]"
          />
          <button
            type="submit"
            disabled={loadingPlan === 'redeem' || (!seatCode.trim() && Boolean(authUser))}
            className="tactile-press min-h-[48px] rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-ink)] disabled:opacity-55"
          >
            {!authUser
              ? isEs
                ? 'Entrar y Canjear'
                : 'Sign In & Redeem'
              : loadingPlan === 'redeem'
                ? 'Claiming...'
                : isEs
                  ? 'Canjear'
                  : 'Redeem'}
          </button>
        </div>
        {redeemSuccess && (
          <p className="mt-2 font-semibold text-[var(--success)]">{redeemSuccess}</p>
        )}
      </form>

      {/* Refund Summary + Restore + Links */}
      <div className="rounded-2xl bg-[var(--surface-soft)] p-4 text-xs text-[var(--ink-secondary)]">
        <p className="font-bold text-[var(--ink-primary)]">
          {isEs ? 'Política de Compra y Reembolso' : 'Purchase & Refund Policy'}
        </p>
        <p className="mt-1 leading-relaxed">
          {isEs ? REFUND_POLICY_TEXT_ES : REFUND_POLICY_TEXT}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={openRestore}
            className="tactile-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--card)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] hover-surface"
          >
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Restore Purchase</span>
          </button>

          <Link
            href="/team"
            onClick={onNavigate}
            className="inline-flex min-h-[44px] items-center px-1.5 text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            Team Dashboard
          </Link>
          <Link
            href="/privacy"
            onClick={onNavigate}
            className="inline-flex min-h-[44px] items-center px-1.5 text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            Privacy
          </Link>
          <Link
            href="/terms"
            onClick={onNavigate}
            className="inline-flex min-h-[44px] items-center px-1.5 text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            Terms
          </Link>
          <Link
            href="/sources"
            onClick={onNavigate}
            className="inline-flex min-h-[44px] items-center gap-1 px-1.5 text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            <span>Sources</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {DEV_UNLOCK_VISIBLE && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--warning)] bg-[var(--warning-soft)] px-4 py-3 text-xs">
          <div className="flex items-center gap-2 text-[var(--warning)]">
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="font-semibold">
              Dev Mode: Simulate Pro Unlock
            </span>
          </div>
          <button
            type="button"
            onClick={handleToggleDevUnlock}
            disabled={loadingPlan === 'dev'}
            className="tactile-press min-h-[44px] rounded-lg border border-[var(--warning)] bg-[var(--card)] px-3.5 font-semibold text-[var(--ink-primary)] hover-surface"
          >
            {entitlement.isPro && entitlement.plan === 'dev'
              ? 'Disable Dev Pro'
              : 'Enable Dev Pro'}
          </button>
        </div>
      )}

      <DisclaimerBlock compact={compact} />
    </div>
  );
}
