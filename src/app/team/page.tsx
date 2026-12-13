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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[var(--ink-primary)] sm:text-2xl">
            {isEs ? 'Equipos de Taller y Escuelas' : 'Shop & School Team Pass'}
          </h1>
          <p className="text-xs text-[var(--ink-secondary)] sm:text-sm">
            {isEs
              ? 'Canjea un código de asiento o administra la preparación de tus aprendices.'
              : 'Redeem a seat invite code or monitor apprentice Section 608 readiness.'}
          </p>
        </div>
        {!authUser && (
          <button
            type="button"
            onClick={openAccount}
            className="tactile-press min-h-[44px] rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-ink)]"
          >
            {isEs ? 'Iniciar Sesión' : 'Sign In to Manage or Redeem'}
          </button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--border-hairline)] bg-[var(--error-soft)] px-4 py-3 text-xs font-medium text-[var(--error)]"
        >
          {error}
        </div>
      )}

      {/* Seat Code Redemption */}
      <form
        onSubmit={handleRedeem}
        className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5"
      >
        <div className="flex items-center gap-2 text-sm font-bold text-[var(--ink-primary)]">
          <Ticket className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          <span>{isEs ? 'Canjear Código de Asiento' : 'Redeem a Team Seat Code'}</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <input
            type="text"
            value={seatCode}
            onChange={(e) => setSeatCode(e.target.value.toUpperCase())}
            placeholder="CERT608-XXXX-XXXX"
            className="min-h-[44px] flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--canvas)] px-3 font-mono text-sm uppercase text-[var(--ink-primary)]"
          />
          <button
            type="submit"
            disabled={busy}
            className="tactile-press min-h-[44px] rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)]"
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
              Dev Mode: Create a 15-seat Demo Shop Team to test Roster &amp; Invite Codes
            </span>
          </div>
          <button
            type="button"
            onClick={handleCreateDemoTeam}
            disabled={busy}
            className="min-h-[40px] rounded-lg border border-[var(--warning)] bg-[var(--card)] px-3 font-semibold text-[var(--ink-primary)]"
          >
            Create Demo Shop Team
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
                  className={`min-h-[40px] rounded-lg px-3 text-xs font-semibold ${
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

          <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--card)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Users className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
                <div>
                  <h2 className="text-lg font-bold text-[var(--ink-primary)]">
                    {visibleDashboard.team.name}
                  </h2>
                  <p className="text-xs text-[var(--ink-muted)]">
                    Seats used: {visibleDashboard.team.seatsUsed} / {visibleDashboard.team.seatLimit} · Expires{' '}
                    {new Date(visibleDashboard.team.expiresAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>

            {/* Cohort Codes */}
            <div className="mt-5 border-t border-[var(--border-hairline)] pt-4">
              <h3 className="text-sm font-bold text-[var(--ink-primary)]">
                Invite Seat Codes
              </h3>
              <form onSubmit={handleCreateCode} className="mt-2 flex flex-wrap gap-2">
                <input
                  type="text"
                  value={cohortLabel}
                  onChange={(e) => setCohortLabel(e.target.value)}
                  placeholder="Cohort label (e.g. Spring Apprentices)"
                  className="min-h-[42px] flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--canvas)] px-3 text-xs text-[var(--ink-primary)]"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="tactile-press inline-flex min-h-[42px] items-center gap-1 rounded-lg bg-[var(--accent)] px-3.5 text-xs font-semibold text-[var(--accent-ink)]"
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
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 text-xs font-medium text-[var(--ink-primary)]"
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
                          className="inline-flex min-h-[36px] items-center rounded-lg border border-[var(--border-hairline)] px-2.5 text-[var(--error)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Apprentice Readiness Roster */}
            <div className="mt-5 border-t border-[var(--border-hairline)] pt-4">
              <h3 className="text-sm font-bold text-[var(--ink-primary)]">
                Apprentice Readiness Roster
              </h3>
              <div className="mt-3 overflow-x-auto">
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
                              className="text-xs font-medium text-[var(--error)] hover:underline"
                            >
                              Remove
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
