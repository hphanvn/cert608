'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  Plus,
  ShieldAlert,
  Ticket,
  Trash2,
  Users,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import type {
  TeamMemberReadiness,
  TeamSeatCode,
  TeamSummary,
} from '@/types/exam';

const DEV_TEAM_VISIBLE =
  process.env.NODE_ENV !== 'production' &&
  process.env.NEXT_PUBLIC_ENABLE_DEMO_UNLOCK === 'true';

export default function TeamPage() {
  const {
    authUser,
    authTeams,
    entitlement,
    openAccount,
    redeemTeamCode,
    refreshAuthAndSync,
    locale,
  } = useApp();

  const [seatCode, setSeatCode] = useState('');
  const [redeemMsg, setRedeemMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [dashboard, setDashboard] = useState<{
    team: TeamSummary;
    members: TeamMemberReadiness[];
    codes: TeamSeatCode[];
  } | null>(null);
  const [cohortLabel, setCohortLabel] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const isEs = locale === 'es';
  const adminTeams = authTeams.filter(
    (t) => t.role === 'owner' || t.role === 'manager',
  );
  const activeTeamId = selectedTeamId ?? adminTeams[0]?.id ?? null;

  const loadDashboard = useCallback(async (teamId: string) => {
    try {
      const res = await fetch(`/api/v1/teams/${encodeURIComponent(teamId)}`, {
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        team: TeamSummary;
        members: TeamMemberReadiness[];
        codes: TeamSeatCode[];
      };
      setDashboard(data);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!activeTeamId) return;
    let active = true;
    void (async () => {
      try {
        const res = await fetch(
          `/api/v1/teams/${encodeURIComponent(activeTeamId)}`,
          { cache: 'no-store' },
        );
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          team: TeamSummary;
          members: TeamMemberReadiness[];
          codes: TeamSeatCode[];
        };
        if (active) {
          setDashboard(data);
        }
      } catch {
        // ignore
      }
    })();
    return () => {
      active = false;
    };
  }, [activeTeamId]);

  const visibleDashboard =
    activeTeamId && dashboard?.team.id === activeTeamId ? dashboard : null;

  const handleRedeem = async (e: FormEvent) => {
    e.preventDefault();
    if (!authUser) {
      openAccount();
      return;
    }
    setBusy(true);
    setError(null);
    setRedeemMsg(null);
    try {
      const res = await redeemTeamCode(seatCode.trim());
      setRedeemMsg(`Joined ${res.team.name}! Pro access is now active.`);
      setSeatCode('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Redemption failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateDemoTeam = async () => {
    if (!authUser) {
      openAccount();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/teams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teamName: 'Apex HVAC Training Shop' }),
      });
      if (!res.ok) {
        const d = (await res.json()) as { message?: string };
        throw new Error(d.message || 'Could not create demo team.');
      }
      await refreshAuthAndSync();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateCode = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeTeamId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/v1/teams/${encodeURIComponent(activeTeamId)}/codes`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            cohortLabel: cohortLabel.trim() || null,
          }),
        },
      );
      if (res.ok) {
        setCohortLabel('');
        await loadDashboard(activeTeamId);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRevokeCode = async (codeId: string) => {
    if (!activeTeamId) return;
    await fetch(
      `/api/v1/teams/${encodeURIComponent(activeTeamId)}/codes/${encodeURIComponent(codeId)}`,
      { method: 'DELETE' },
    );
    await loadDashboard(activeTeamId);
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!activeTeamId) return;
    await fetch(
      `/api/v1/teams/${encodeURIComponent(activeTeamId)}/members/${encodeURIComponent(memberId)}`,
      { method: 'DELETE' },
    );
    await loadDashboard(activeTeamId);
  };

  const copyText = (val: string) => {
    void navigator.clipboard?.writeText(val);
    setCopiedCode(val);
    window.setTimeout(() => setCopiedCode(null), 1200);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[var(--ink-primary)] sm:text-2xl">
            {isEs ? 'Equipos de Taller' : 'Shop & School Team'}
          </h1>
          <p className="text-xs text-[var(--ink-secondary)] sm:text-sm">
            {isEs
              ? 'Canjea un código o revisa el avance de tu equipo.'
              : 'Redeem a seat code or track apprentice readiness.'}
          </p>
        </div>
        {!authUser && (
          <button
            type="button"
            onClick={openAccount}
            className="tactile-press min-h-[44px] rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-ink)]"
          >
            {isEs ? 'Iniciar Sesión' : 'Sign In'}
          </button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-[var(--error-soft)] px-4 py-3 text-xs font-semibold text-[var(--error)]"
        >
          {error}
        </div>
      )}

      {entitlement.isPro && entitlement.plan === 'team15' && !authUser && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border-2 border-[var(--accent)] bg-[var(--accent-soft)] p-4 sm:flex-row sm:items-center sm:p-5">
          <div className="space-y-1">
            <p className="text-sm font-bold text-[var(--ink-primary)]">
              {isEs
                ? 'Pase de Equipo Activo — Inicia sesión para administrar'
                : 'Active Team Pass Detected'}
            </p>
            <p className="text-xs text-[var(--ink-secondary)]">
              {isEs
                ? 'Entra con el correo que usaste en el pago para crear códigos de invitación y ver el avance del equipo.'
                : 'Sign in with the email used at checkout to manage your 15 seats, invite codes, and Readiness Roster.'}
            </p>
          </div>
          <button
            type="button"
            onClick={openAccount}
            className="tactile-press min-h-[48px] shrink-0 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
          >
            {isEs ? 'Entrar con Correo de Compra' : 'Sign In with Checkout Email'}
          </button>
        </div>
      )}

      {/* Seat Code Redemption */}
      <form
        onSubmit={handleRedeem}
        className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:p-5"
      >
        <div className="flex items-center gap-2 text-sm font-bold text-[var(--ink-primary)]">
          <Ticket className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          <span>{isEs ? 'Canjear Código' : 'Redeem Seat Code'}</span>
        </div>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={seatCode}
            onChange={(e) => setSeatCode(e.target.value.toUpperCase())}
            placeholder="CERT608-XXXX-XXXX"
            className="min-h-[48px] flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--canvas)] px-3 font-mono text-sm uppercase text-[var(--ink-primary)]"
          />
          <button
            type="submit"
            disabled={busy}
            className="tactile-press min-h-[48px] rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)]"
          >
            {!authUser ? 'Sign In & Redeem' : busy ? 'Claiming...' : 'Redeem Seat'}
          </button>
        </div>
        {redeemMsg && (
          <p className="mt-2 text-xs font-semibold text-[var(--success)]">{redeemMsg}</p>
        )}
      </form>

      {DEV_TEAM_VISIBLE && authUser && adminTeams.length === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--warning)] bg-[var(--warning-soft)] p-4 text-xs">
          <div className="flex items-center gap-2 text-[var(--warning)]">
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="font-semibold">
              Dev Mode: Create a 15-seat Demo Shop Team
            </span>
          </div>
          <button
            type="button"
            onClick={handleCreateDemoTeam}
            disabled={busy}
            className="tactile-press min-h-[44px] rounded-xl border border-[var(--warning)] bg-[var(--card)] px-3.5 font-semibold text-[var(--ink-primary)]"
          >
            Create Demo Team
          </button>
        </div>
      )}

      {/* Admin Dashboard */}
      {visibleDashboard && (
        <div className="space-y-5">
          {adminTeams.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {adminTeams.map((tm) => (
                <button
                  key={tm.id}
                  type="button"
                  onClick={() => setSelectedTeamId(tm.id)}
                  className={`tactile-press min-h-[42px] rounded-xl px-3.5 text-xs font-semibold ${
                    tm.id === activeTeamId
                      ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                      : 'border border-[var(--border-hairline)] bg-[var(--card)] text-[var(--ink-primary)]'
                  }`}
                >
                  {tm.name}
                </button>
              ))}
            </div>
          )}

          <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-4 sm:p-5">
            <div className="flex items-center gap-2.5">
              <Users className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
              <div>
                <h2 className="text-lg font-bold text-[var(--ink-primary)]">
                  {visibleDashboard.team.name}
                </h2>
                <p className="text-xs text-[var(--ink-muted)]">
                  {visibleDashboard.team.seatsUsed}/{visibleDashboard.team.seatLimit} seats claimed · Expires{' '}
                  {new Date(visibleDashboard.team.expiresAt).toLocaleDateString()}
                </p>
              </div>
            </div>

            {/* Cohort Codes */}
            <div className="mt-5 border-t border-[var(--border-hairline)] pt-4">
              <h3 className="text-sm font-bold text-[var(--ink-primary)]">
                Invite Codes
              </h3>
              <form onSubmit={handleCreateCode} className="mt-2 flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={cohortLabel}
                  onChange={(e) => setCohortLabel(e.target.value)}
                  placeholder="Group label (e.g. Spring Crew)"
                  className="min-h-[44px] flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--canvas)] px-3 text-xs text-[var(--ink-primary)]"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="tactile-press inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-ink)]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>New Code</span>
                </button>
              </form>

              <div className="mt-3 space-y-2">
                {visibleDashboard.codes.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-mono font-bold text-[var(--ink-primary)]">
                        {c.code}
                      </span>
                      {c.cohortLabel && (
                        <span className="ml-2 text-[var(--ink-muted)]">
                          ({c.cohortLabel})
                        </span>
                      )}
                      <p className="text-[11px] text-[var(--ink-muted)]">
                        Used {c.usesCount}/{c.maxUses}
                        {c.revokedAt ? ' · REVOKED' : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => copyText(c.code)}
                        className="tactile-press inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-3 text-xs font-semibold text-[var(--ink-primary)]"
                      >
                        {copiedCode === c.code ? (
                          <Check className="h-3.5 w-3.5 text-[var(--success)]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>{copiedCode === c.code ? 'Copied' : 'Copy'}</span>
                      </button>
                      {!c.revokedAt && (
                        <button
                          type="button"
                          onClick={() => void handleRevokeCode(c.id)}
                          aria-label="Revoke code"
                          className="tactile-press inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[var(--border-hairline)] px-2.5 text-[var(--error)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Responsive Apprentice Readiness Roster */}
            <div className="mt-5 border-t border-[var(--border-hairline)] pt-4">
              <h3 className="text-sm font-bold text-[var(--ink-primary)]">
                Crew Readiness
              </h3>

              {/* Mobile stacked cards */}
              <div className="mt-3 space-y-2.5 md:hidden">
                {visibleDashboard.members.map((m) => (
                  <div
                    key={m.memberId}
                    className="rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] p-3.5 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-[var(--ink-primary)]">
                          {m.displayName || m.email}
                        </p>
                        <p className="text-[11px] text-[var(--ink-muted)]">
                          {m.role} · {m.totalAttempts} attempts
                        </p>
                      </div>
                      <span className="font-mono text-base font-bold text-[var(--ink-primary)] tabular-nums">
                        {m.overallReadiness}%
                      </span>
                    </div>
                    <div className="mt-2.5 grid grid-cols-4 gap-1.5 text-center font-mono">
                      <div className="rounded-lg bg-[var(--surface-soft)] py-1">
                        <span className="block text-[10px] text-[var(--ink-muted)]">Core</span>
                        <span className="font-bold">{m.bySection.core}%</span>
                      </div>
                      <div className="rounded-lg bg-[var(--surface-soft)] py-1">
                        <span className="block text-[10px] text-[var(--ink-muted)]">I</span>
                        <span className="font-bold">{m.bySection.type1}%</span>
                      </div>
                      <div className="rounded-lg bg-[var(--surface-soft)] py-1">
                        <span className="block text-[10px] text-[var(--ink-muted)]">II</span>
                        <span className="font-bold">{m.bySection.type2}%</span>
                      </div>
                      <div className="rounded-lg bg-[var(--surface-soft)] py-1">
                        <span className="block text-[10px] text-[var(--ink-muted)]">III</span>
                        <span className="font-bold">{m.bySection.type3}%</span>
                      </div>
                    </div>
                    {m.role !== 'owner' && (
                      <button
                        type="button"
                        onClick={() => void handleRemoveMember(m.memberId)}
                        title="Revokes seat access without freeing a claimed seat"
                        className="mt-2.5 min-h-[36px] text-xs font-semibold text-[var(--error)] hover:underline"
                      >
                        Revoke access
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Desktop table */}
              <div className="mt-3 hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-hairline)] text-[var(--ink-muted)]">
                      <th className="py-2 pr-3">Technician</th>
                      <th className="py-2 pr-3">Overall</th>
                      <th className="py-2 pr-3">Core</th>
                      <th className="py-2 pr-3">Type I</th>
                      <th className="py-2 pr-3">Type II</th>
                      <th className="py-2 pr-3">Type III</th>
                      <th className="py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {visibleDashboard.members.map((m) => (
                      <tr key={m.memberId}>
                        <td className="py-2.5 pr-3">
                          <p className="font-semibold text-[var(--ink-primary)]">
                            {m.displayName || m.email}
                          </p>
                          <p className="text-[11px] text-[var(--ink-muted)]">
                            {m.role} · {m.totalAttempts} attempts
                          </p>
                        </td>
                        <td className="py-2.5 pr-3 font-mono font-bold text-[var(--ink-primary)]">
                          {m.overallReadiness}%
                        </td>
                        <td className="py-2.5 pr-3 font-mono">{m.bySection.core}%</td>
                        <td className="py-2.5 pr-3 font-mono">{m.bySection.type1}%</td>
                        <td className="py-2.5 pr-3 font-mono">{m.bySection.type2}%</td>
                        <td className="py-2.5 pr-3 font-mono">{m.bySection.type3}%</td>
                        <td className="py-2.5">
                          {m.role !== 'owner' && (
                            <button
                              type="button"
                              onClick={() => void handleRemoveMember(m.memberId)}
                              title="Revokes seat access without freeing a claimed seat"
                              className="text-xs font-semibold text-[var(--error)] hover:underline"
                            >
                              Revoke access
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
