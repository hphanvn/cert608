import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { FunnelEventName } from '@/lib/analytics/events';
import { AppError } from '@/server/http/errors';
import type {
  BackendStore,
  ClaimReferralRedemptionResult,
  DailyReportSnapshot,
  FunnelCounts,
  PlanPurchaseBreakdown,
  RedeemSeatResult,
  StoredAdminReportSubscription,
  StoredEntitlement,
  StoredOtpChallenge,
  StoredProgressSnapshot,
  StoredReferralCode,
  StoredReferralRedemption,
  StoredSession,
  StoredTeam,
  StoredTeamMember,
  StoredUser,
  TeamMemberWithUser,
} from '@/server/repositories/types';
import type {
  EntitlementPlan,
  EntitlementProviderKind,
  Locale,
  PersistedStateV2,
  ReadinessReportRecord,
  ReadinessSummary,
  ReferralRewardStatus,
  ReferralSourcePlan,
  TeamSeatCode,
  TeamSummary,
} from '@/types/exam';

interface MemoryDbSnapshot {
  users: StoredUser[];
  sessions: StoredSession[];
  otpChallenges: StoredOtpChallenge[];
  entitlements: StoredEntitlement[];
  teams: StoredTeam[];
  teamMembers: StoredTeamMember[];
  teamSeatCodes: Array<TeamSeatCode & { teamId: string }>;
  progressSnapshots: StoredProgressSnapshot[];
  readinessReports: Array<ReadinessReportRecord & { userId: string | null }>;
  webhookEvents: Array<{
    provider: string;
    externalEventId: string;
    eventType: string;
    processedAt: number;
  }>;
  funnelDailyMetrics: Array<{
    day: string;
    event: FunnelEventName;
    count: number;
    updatedAt: number;
  }>;
  adminReportSubscriptions: StoredAdminReportSubscription[];
  referralCodes: StoredReferralCode[];
  referralRedemptions: StoredReferralRedemption[];
}

function emptyFunnelCounts(): FunnelCounts {
  return {
    diagnostic_started: 0,
    diagnostic_completed: 0,
    paywall_opened: 0,
    pricing_viewed: 0,
    score_shared: 0,
    referral_link_copied: 0,
    checkout_started: 0,
  };
}

function emptyPlanBreakdown(): PlanPurchaseBreakdown {
  return {
    cram14: 0,
    pass90: 0,
    team15: 0,
    weekly: 0,
    total: 0,
  };
}

function emptySnapshot(): MemoryDbSnapshot {
  return {
    users: [],
    sessions: [],
    otpChallenges: [],
    entitlements: [],
    teams: [],
    teamMembers: [],
    teamSeatCodes: [],
    progressSnapshots: [],
    readinessReports: [],
    webhookEvents: [],
    funnelDailyMetrics: [],
    adminReportSubscriptions: [],
    referralCodes: [],
    referralRedemptions: [],
  };
}

export function generateClassmateCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i += 1) {
    out += alphabet[crypto.randomInt(0, alphabet.length)];
  }
  return `CLASS-${out}`;
}

export function generateReadableCode(prefix: string): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const part = (len: number) => {
    let out = '';
    for (let i = 0; i < len; i += 1) {
      out += alphabet[crypto.randomInt(0, alphabet.length)];
    }
    return out;
  };
  return `${prefix}-${part(4)}-${part(4)}`;
}

/**
 * In-memory / optional dev-file-backed repository matching PostgreSQL semantics 1:1.
 * Strictly for local development (without DATABASE_URL) and unit/integration tests.
 */
export class MemoryBackendStore implements BackendStore {
  readonly kind = 'memory' as const;
  private data: MemoryDbSnapshot = emptySnapshot();
  private readonly persistPath: string | null;

  constructor(persistPath: string | null = null) {
    this.persistPath = persistPath;
    if (persistPath) {
      this.loadFromDisk();
    }
  }

  resetForTests(): void {
    this.data = emptySnapshot();
  }

  private loadFromDisk(): void {
    if (!this.persistPath) return;
    try {
      if (fs.existsSync(this.persistPath)) {
        const raw = fs.readFileSync(this.persistPath, 'utf8');
        const parsed = JSON.parse(raw) as Partial<MemoryDbSnapshot>;
        this.data = {
          ...emptySnapshot(),
          ...parsed,
        };
      }
    } catch {
      this.data = emptySnapshot();
    }
  }

  private saveToDisk(): void {
    if (!this.persistPath) return;
    try {
      const dir = path.dirname(this.persistPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(this.persistPath, JSON.stringify(this.data, null, 2), 'utf8');
    } catch {
      // Ignore dev disk write failures
    }
  }

  async ping(): Promise<boolean> {
    return true;
  }

  async upsertUserByEmail(
    rawEmail: string,
    defaults?: { displayName?: string | null; preferredLocale?: Locale },
  ): Promise<StoredUser> {
    const email = rawEmail.trim().toLowerCase();
    const nowMs = Date.now();
    const existing = this.data.users.find((u) => u.email === email);
    if (existing) {
      existing.updatedAt = nowMs;
      if (defaults?.displayName && !existing.displayName) {
        existing.displayName = defaults.displayName;
      }
      this.saveToDisk();
      return { ...existing };
    }

    const created: StoredUser = {
      id: crypto.randomUUID(),
      email,
      displayName: defaults?.displayName ?? null,
      preferredLocale: defaults?.preferredLocale ?? 'en',
      createdAt: nowMs,
      updatedAt: nowMs,
    };
    this.data.users.push(created);
    this.saveToDisk();
    return { ...created };
  }

  async getUserById(userId: string): Promise<StoredUser | null> {
    const u = this.data.users.find((x) => x.id === userId);
    return u ? { ...u } : null;
  }

  async getUserByEmail(rawEmail: string): Promise<StoredUser | null> {
    const email = rawEmail.trim().toLowerCase();
    const u = this.data.users.find((x) => x.email === email);
    return u ? { ...u } : null;
  }

  async updateUserProfile(
    userId: string,
    patch: { displayName?: string | null; preferredLocale?: Locale },
  ): Promise<StoredUser | null> {
    const u = this.data.users.find((x) => x.id === userId);
    if (!u) return null;
    if (patch.displayName !== undefined) {
      u.displayName = patch.displayName;
    }
    if (patch.preferredLocale !== undefined) {
      u.preferredLocale = patch.preferredLocale;
    }
    u.updatedAt = Date.now();
    this.saveToDisk();
    return { ...u };
  }

  async createSession(input: {
    userId: string;
    tokenHash: string;
    clientType: string;
    deviceLabel: string | null;
    expiresAt: number;
    nowMs: number;
  }): Promise<StoredSession> {
    const session: StoredSession = {
      id: crypto.randomUUID(),
      userId: input.userId,
      tokenHash: input.tokenHash,
      clientType: input.clientType,
      deviceLabel: input.deviceLabel,
      expiresAt: input.expiresAt,
      revokedAt: null,
      lastSeenAt: input.nowMs,
    };
    this.data.sessions.push(session);
    this.saveToDisk();
    return { ...session };
  }

  async getActiveSessionWithUser(
    tokenHash: string,
    nowMs: number,
  ): Promise<{ session: StoredSession; user: StoredUser } | null> {
    const session = this.data.sessions.find(
      (s) =>
        s.tokenHash === tokenHash &&
        s.revokedAt === null &&
        s.expiresAt > nowMs,
    );
    if (!session) return null;
    const user = this.data.users.find((u) => u.id === session.userId);
    if (!user) return null;
    return { session: { ...session }, user: { ...user } };
  }

  async touchSession(sessionId: string, nowMs: number): Promise<void> {
    const s = this.data.sessions.find((x) => x.id === sessionId);
    if (s) {
      s.lastSeenAt = nowMs;
      this.saveToDisk();
    }
  }

  async revokeSessionByTokenHash(tokenHash: string, nowMs: number): Promise<void> {
    const s = this.data.sessions.find((x) => x.tokenHash === tokenHash);
    if (s && s.revokedAt === null) {
      s.revokedAt = nowMs;
      this.saveToDisk();
    }
  }

  async createOtpChallenge(input: {
    email: string;
    purpose: 'login' | 'restore';
    nonce: string;
    codeHash: string;
    expiresAt: number;
  }): Promise<StoredOtpChallenge> {
    const row: StoredOtpChallenge = {
      id: crypto.randomUUID(),
      email: input.email.trim().toLowerCase(),
      purpose: input.purpose,
      nonce: input.nonce,
      codeHash: input.codeHash,
      attemptsCount: 0,
      expiresAt: input.expiresAt,
      consumedAt: null,
    };
    this.data.otpChallenges.push(row);
    this.saveToDisk();
    return { ...row };
  }

  async getOtpChallengeByNonce(nonce: string): Promise<StoredOtpChallenge | null> {
    const row = this.data.otpChallenges.find((c) => c.nonce === nonce);
    return row ? { ...row } : null;
  }

  async incrementOtpAttempts(nonce: string): Promise<number> {
    const row = this.data.otpChallenges.find((c) => c.nonce === nonce);
    if (!row) return 999;
    row.attemptsCount += 1;
    this.saveToDisk();
    return row.attemptsCount;
  }

  async consumeOtpChallenge(nonce: string, nowMs: number): Promise<boolean> {
    const row = this.data.otpChallenges.find((c) => c.nonce === nonce);
    if (!row || row.consumedAt !== null) return false;
    row.consumedAt = nowMs;
    this.saveToDisk();
    return true;
  }

  async upsertEntitlement(input: {
    userId: string | null;
    email: string | null;
    plan: EntitlementPlan;
    provider: EntitlementProviderKind;
    externalId: string;
    stripeCustomerId?: string | null;
    subscriptionId?: string | null;
    teamId?: string | null;
    startsAt: number;
    expiresAt: number;
  }): Promise<StoredEntitlement> {
    const normEmail = input.email ? input.email.trim().toLowerCase() : null;
    const existing = this.data.entitlements.find(
      (e) => e.provider === input.provider && e.externalId === input.externalId,
    );
    if (existing) {
      existing.userId = existing.userId ?? input.userId;
      existing.email = existing.email ?? normEmail;
      existing.expiresAt = Math.max(existing.expiresAt, input.expiresAt);
      if (input.stripeCustomerId) existing.stripeCustomerId = input.stripeCustomerId;
      if (input.subscriptionId) existing.subscriptionId = input.subscriptionId;
      if (input.teamId) existing.teamId = input.teamId;
      this.saveToDisk();
      return { ...existing };
    }

    const created: StoredEntitlement = {
      id: crypto.randomUUID(),
      userId: input.userId,
      email: normEmail,
      plan: input.plan,
      provider: input.provider,
      externalId: input.externalId,
      stripeCustomerId: input.stripeCustomerId ?? null,
      subscriptionId: input.subscriptionId ?? null,
      teamId: input.teamId ?? null,
      startsAt: input.startsAt,
      expiresAt: input.expiresAt,
      revokedAt: null,
      revokeReason: null,
    };
    this.data.entitlements.push(created);
    this.saveToDisk();
    return { ...created };
  }

  async linkEmailEntitlementsToUser(rawEmail: string, userId: string): Promise<number> {
    const email = rawEmail.trim().toLowerCase();
    let count = 0;
    for (const ent of this.data.entitlements) {
      if (ent.email === email && !ent.userId) {
        ent.userId = userId;
        count += 1;
      }
    }
    for (const team of this.data.teams) {
      if (team.ownerEmail === email && !team.ownerUserId) {
        team.ownerUserId = userId;
        const alreadyMember = this.data.teamMembers.some(
          (m) => m.teamId === team.id && m.userId === userId,
        );
        if (!alreadyMember) {
          this.data.teamMembers.push({
            id: crypto.randomUUID(),
            teamId: team.id,
            userId,
            role: 'owner',
            seatCodeId: null,
            joinedAt: team.createdAt,
            revokedAt: null,
          });
        }
      }
    }
    if (count > 0) this.saveToDisk();
    return count;
  }

  async getActiveEntitlementsForUser(
    userId: string,
    nowMs: number,
  ): Promise<StoredEntitlement[]> {
    return this.data.entitlements
      .filter(
        (e) =>
          e.userId === userId && e.revokedAt === null && e.expiresAt > nowMs,
      )
      .sort((a, b) => b.expiresAt - a.expiresAt)
      .map((e) => ({ ...e }));
  }

  async getActiveEntitlementsForEmail(
    rawEmail: string,
    nowMs: number,
  ): Promise<StoredEntitlement[]> {
    const email = rawEmail.trim().toLowerCase();
    return this.data.entitlements
      .filter(
        (e) =>
          e.email === email && e.revokedAt === null && e.expiresAt > nowMs,
      )
      .sort((a, b) => b.expiresAt - a.expiresAt)
      .map((e) => ({ ...e }));
  }

  async getEntitlementByExternalId(
    provider: EntitlementProviderKind,
    externalId: string,
  ): Promise<StoredEntitlement | null> {
    const e = this.data.entitlements.find(
      (x) => x.provider === provider && x.externalId === externalId,
    );
    return e ? { ...e } : null;
  }

  async revokeEntitlementsByExternalOrSub(input: {
    externalId?: string;
    subscriptionId?: string;
    reason: string;
    nowMs: number;
  }): Promise<number> {
    let count = 0;
    for (const ent of this.data.entitlements) {
      const matchExternal =
        input.externalId && ent.externalId === input.externalId;
      const matchSub =
        input.subscriptionId && ent.subscriptionId === input.subscriptionId;
      if ((matchExternal || matchSub) && ent.revokedAt === null) {
        ent.revokedAt = input.nowMs;
        ent.revokeReason = input.reason;
        count += 1;
      }
    }
    if (count > 0) this.saveToDisk();
    return count;
  }

  async getProgressSnapshot(
    userId: string,
  ): Promise<StoredProgressSnapshot | null> {
    const snap = this.data.progressSnapshots.find((s) => s.userId === userId);
    return snap ? structuredClone(snap) : null;
  }

  async saveProgressSnapshot(
    userId: string,
    state: PersistedStateV2,
    revision: number,
    nowMs: number,
  ): Promise<StoredProgressSnapshot> {
    const existing = this.data.progressSnapshots.find((s) => s.userId === userId);
    const next: StoredProgressSnapshot = {
      userId,
      state: structuredClone(state),
      revision,
      updatedAt: nowMs,
    };
    if (existing) {
      existing.state = next.state;
      existing.revision = next.revision;
      existing.updatedAt = next.updatedAt;
    } else {
      this.data.progressSnapshots.push(next);
    }
    this.saveToDisk();
    return structuredClone(next);
  }

  async createTeamWithOwner(input: {
    name: string;
    ownerUserId: string | null;
    ownerEmail: string;
    seatLimit: number;
    stripeSessionId: string | null;
    expiresAt: number;
    nowMs: number;
  }): Promise<{ team: StoredTeam; initialCode: TeamSeatCode }> {
    const team: StoredTeam = {
      id: crypto.randomUUID(),
      name: input.name,
      ownerUserId: input.ownerUserId,
      ownerEmail: input.ownerEmail.trim().toLowerCase(),
      plan: 'team15',
      seatLimit: input.seatLimit,
      seatsUsed: 0,
      stripeSessionId: input.stripeSessionId,
      expiresAt: input.expiresAt,
      revokedAt: null,
      createdAt: input.nowMs,
    };
    this.data.teams.push(team);

    if (input.ownerUserId) {
      this.data.teamMembers.push({
        id: crypto.randomUUID(),
        teamId: team.id,
        userId: input.ownerUserId,
        role: 'owner',
        seatCodeId: null,
        joinedAt: input.nowMs,
        revokedAt: null,
      });
    }

    const initialCode = await this.createTeamSeatCode({
      teamId: team.id,
      code: generateReadableCode('CERT608'),
      cohortLabel: 'Default Cohort',
      maxUses: input.seatLimit,
      expiresAt: input.expiresAt,
      nowMs: input.nowMs,
    });

    this.saveToDisk();
    return { team: { ...team }, initialCode };
  }

  async getTeamById(teamId: string): Promise<StoredTeam | null> {
    const t = this.data.teams.find((x) => x.id === teamId);
    return t ? { ...t } : null;
  }

  async getTeamByStripeSessionId(
    stripeSessionId: string,
  ): Promise<StoredTeam | null> {
    const t = this.data.teams.find((x) => x.stripeSessionId === stripeSessionId);
    return t ? { ...t } : null;
  }

  async listTeamsForUser(userId: string): Promise<TeamSummary[]> {
    const memberships = this.data.teamMembers.filter(
      (m) => m.userId === userId && m.revokedAt === null,
    );
    const out: TeamSummary[] = [];
    for (const m of memberships) {
      const team = this.data.teams.find((t) => t.id === m.teamId);
      if (!team || team.revokedAt !== null) continue;
      out.push({
        id: team.id,
        name: team.name,
        role: m.role,
        seatLimit: team.seatLimit,
        seatsUsed: team.seatsUsed,
        expiresAt: team.expiresAt,
      });
    }
    return out;
  }

  async getTeamMembership(
    teamId: string,
    userId: string,
  ): Promise<StoredTeamMember | null> {
    const m = this.data.teamMembers.find(
      (x) => x.teamId === teamId && x.userId === userId && x.revokedAt === null,
    );
    return m ? { ...m } : null;
  }

  async listTeamMembersWithSnapshots(
    teamId: string,
  ): Promise<TeamMemberWithUser[]> {
    const members = this.data.teamMembers.filter(
      (m) => m.teamId === teamId && m.revokedAt === null,
    );
    return members.map((m) => {
      const u = this.data.users.find((x) => x.id === m.userId);
      const snap = this.data.progressSnapshots.find((s) => s.userId === m.userId);
      return {
        ...m,
        email: u?.email ?? 'unknown@cert608.com',
        displayName: u?.displayName ?? null,
        snapshot: snap ? structuredClone(snap.state) : null,
      };
    });
  }

  async listTeamSeatCodes(teamId: string): Promise<TeamSeatCode[]> {
    return this.data.teamSeatCodes
      .filter((c) => c.teamId === teamId)
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((c) => ({
        id: c.id,
        code: c.code,
        cohortLabel: c.cohortLabel,
        maxUses: c.maxUses,
        usesCount: c.usesCount,
        expiresAt: c.expiresAt,
        revokedAt: c.revokedAt,
        createdAt: c.createdAt,
      }));
  }

  async createTeamSeatCode(input: {
    teamId: string;
    code: string;
    cohortLabel: string | null;
    maxUses: number;
    expiresAt: number;
    nowMs: number;
  }): Promise<TeamSeatCode> {
    const row = {
      id: crypto.randomUUID(),
      teamId: input.teamId,
      code: input.code.trim().toUpperCase(),
      cohortLabel: input.cohortLabel,
      maxUses: input.maxUses,
      usesCount: 0,
      expiresAt: input.expiresAt,
      revokedAt: null,
      createdAt: input.nowMs,
    };
    this.data.teamSeatCodes.push(row);
    this.saveToDisk();
    return {
      id: row.id,
      code: row.code,
      cohortLabel: row.cohortLabel,
      maxUses: row.maxUses,
      usesCount: row.usesCount,
      expiresAt: row.expiresAt,
      revokedAt: row.revokedAt,
      createdAt: row.createdAt,
    };
  }

  async revokeTeamSeatCode(
    teamId: string,
    codeId: string,
    nowMs: number,
  ): Promise<boolean> {
    const row = this.data.teamSeatCodes.find(
      (c) => c.teamId === teamId && c.id === codeId && c.revokedAt === null,
    );
    if (!row) return false;
    row.revokedAt = nowMs;
    this.saveToDisk();
    return true;
  }

  async redeemSeatCodeTx(input: {
    code: string;
    userId: string;
    userEmail: string;
    nowMs: number;
  }): Promise<RedeemSeatResult> {
    const normalizedCode = input.code.trim().toUpperCase();
    const seatCode = this.data.teamSeatCodes.find(
      (c) => c.code === normalizedCode,
    );
    if (!seatCode || seatCode.revokedAt !== null || seatCode.expiresAt <= input.nowMs) {
      throw new AppError(404, 'invalid_seat_code', 'Seat code is invalid or expired.');
    }
    const team = this.data.teams.find((t) => t.id === seatCode.teamId);
    if (!team || team.revokedAt !== null || team.expiresAt <= input.nowMs) {
      throw new AppError(404, 'team_inactive', 'Team pass is inactive or expired.');
    }

    const existingMember = this.data.teamMembers.find(
      (m) =>
        m.teamId === team.id &&
        m.userId === input.userId &&
        m.revokedAt === null,
    );
    if (existingMember) {
      throw new AppError(409, 'already_team_member', 'You already belong to this team.');
    }

    if (seatCode.usesCount >= seatCode.maxUses) {
      throw new AppError(409, 'seat_code_exhausted', 'This invite code has reached its usage limit.');
    }

    if (team.seatsUsed >= team.seatLimit) {
      throw new AppError(409, 'team_seat_limit_reached', 'All seats in this Team Pass are currently occupied.');
    }

    team.seatsUsed += 1;
    seatCode.usesCount += 1;

    const member: StoredTeamMember = {
      id: crypto.randomUUID(),
      teamId: team.id,
      userId: input.userId,
      role: 'member',
      seatCodeId: seatCode.id,
      joinedAt: input.nowMs,
      revokedAt: null,
    };
    this.data.teamMembers.push(member);

    const entitlement = await this.upsertEntitlement({
      userId: input.userId,
      email: input.userEmail,
      plan: 'team15',
      provider: 'team_seat',
      externalId: `${team.id}:${input.userId}`,
      teamId: team.id,
      startsAt: input.nowMs,
      expiresAt: team.expiresAt,
    });

    this.saveToDisk();
    return { team: { ...team }, member: { ...member }, entitlement };
  }

  async revokeTeamMemberTx(input: {
    teamId: string;
    memberId: string;
    nowMs: number;
  }): Promise<boolean> {
    const member = this.data.teamMembers.find(
      (m) =>
        m.teamId === input.teamId &&
        m.id === input.memberId &&
        m.revokedAt === null,
    );
    if (!member) return false;
    if (member.role === 'owner') {
      throw new AppError(400, 'cannot_remove_owner', 'Team owner cannot be removed.');
    }
    member.revokedAt = input.nowMs;

    for (const ent of this.data.entitlements) {
      if (
        ent.teamId === input.teamId &&
        ent.userId === member.userId &&
        ent.provider === 'team_seat' &&
        ent.revokedAt === null
      ) {
        ent.revokedAt = input.nowMs;
        ent.revokeReason = 'team_seat_revoked';
      }
    }

    this.saveToDisk();
    return true;
  }

  async revokeTeamByStripeSessionId(
    stripeSessionId: string,
    reason: string,
    nowMs: number,
  ): Promise<boolean> {
    const team = this.data.teams.find(
      (t) => t.stripeSessionId === stripeSessionId && t.revokedAt === null,
    );
    if (!team) return false;

    team.revokedAt = nowMs;
    for (const ent of this.data.entitlements) {
      if (
        ent.teamId === team.id &&
        ent.provider === 'team_seat' &&
        ent.revokedAt === null
      ) {
        ent.revokedAt = nowMs;
        ent.revokeReason = reason;
      }
    }
    this.saveToDisk();
    return true;
  }

  async createReadinessReport(input: {
    reportCode: string;
    userId: string | null;
    candidateName: string;
    source: 'verified_account' | 'device_snapshot';
    summary: ReadinessSummary;
    nowMs: number;
  }): Promise<ReadinessReportRecord> {
    const row = {
      reportCode: input.reportCode,
      userId: input.userId,
      candidateName: input.candidateName,
      source: input.source,
      summary: structuredClone(input.summary),
      createdAt: input.nowMs,
    };
    this.data.readinessReports.push(row);
    this.saveToDisk();
    return {
      reportCode: row.reportCode,
      candidateName: row.candidateName,
      source: row.source,
      summary: structuredClone(row.summary),
      createdAt: row.createdAt,
    };
  }

  async getReadinessReportByCode(
    reportCode: string,
  ): Promise<ReadinessReportRecord | null> {
    const norm = reportCode.trim().toUpperCase();
    const row = this.data.readinessReports.find((r) => r.reportCode === norm);
    if (!row) return null;
    return {
      reportCode: row.reportCode,
      candidateName: row.candidateName,
      source: row.source,
      summary: structuredClone(row.summary),
      createdAt: row.createdAt,
    };
  }

  async listReadinessReportsForUser(
    userId: string,
  ): Promise<ReadinessReportRecord[]> {
    return this.data.readinessReports
      .filter((r) => r.userId === userId)
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((r) => ({
        reportCode: r.reportCode,
        candidateName: r.candidateName,
        source: r.source,
        summary: structuredClone(r.summary),
        createdAt: r.createdAt,
      }));
  }

  async recordWebhookEventOnce(input: {
    provider: string;
    externalEventId: string;
    eventType: string;
    nowMs: number;
  }): Promise<boolean> {
    const exists = this.data.webhookEvents.some(
      (e) =>
        e.provider === input.provider &&
        e.externalEventId === input.externalEventId,
    );
    if (exists) return false;
    this.data.webhookEvents.push({
      provider: input.provider,
      externalEventId: input.externalEventId,
      eventType: input.eventType,
      processedAt: input.nowMs,
    });
    this.saveToDisk();
    return true;
  }

  async incrementFunnelMetric(
    event: FunnelEventName,
    day: string,
    nowMs: number,
  ): Promise<void> {
    const existing = this.data.funnelDailyMetrics.find(
      (row) => row.day === day && row.event === event,
    );
    if (existing) {
      existing.count += 1;
      existing.updatedAt = nowMs;
    } else {
      this.data.funnelDailyMetrics.push({
        day,
        event,
        count: 1,
        updatedAt: nowMs,
      });
    }
    this.saveToDisk();
  }

  async getDailyReportSnapshot(params: {
    reportDay: string;
    last7DaysStart: string;
    reportDayStartMs: number;
    reportDayEndMs: number;
    last7DaysStartMs: number;
    nowMs: number;
  }): Promise<DailyReportSnapshot> {
    const funnelYesterday = emptyFunnelCounts();
    const funnelLast7 = emptyFunnelCounts();
    const funnelAll = emptyFunnelCounts();

    for (const row of this.data.funnelDailyMetrics) {
      if (!(row.event in funnelAll)) continue;
      funnelAll[row.event] += row.count;
      if (row.day === params.reportDay) {
        funnelYesterday[row.event] += row.count;
      }
      if (row.day >= params.last7DaysStart && row.day <= params.reportDay) {
        funnelLast7[row.event] += row.count;
      }
    }

    const purchasesYesterday = emptyPlanBreakdown();
    const purchasesLast7 = emptyPlanBreakdown();
    const purchasesAll = emptyPlanBreakdown();
    const activeUsers = new Set<string>();

    const addPlan = (target: PlanPurchaseBreakdown, plan: EntitlementPlan) => {
      if (plan === 'cram14' || plan === 'pass90' || plan === 'team15' || plan === 'weekly') {
        target[plan] += 1;
        target.total += 1;
      }
    };

    for (const ent of this.data.entitlements) {
      if (ent.plan === 'dev' || ent.revokedAt !== null) continue;
      if (ent.provider !== 'team_seat' && ent.provider !== 'dev') {
        addPlan(purchasesAll, ent.plan);
        if (
          ent.startsAt >= params.reportDayStartMs &&
          ent.startsAt < params.reportDayEndMs
        ) {
          addPlan(purchasesYesterday, ent.plan);
        }
        if (
          ent.startsAt >= params.last7DaysStartMs &&
          ent.startsAt < params.reportDayEndMs
        ) {
          addPlan(purchasesLast7, ent.plan);
        }
      }
      if (ent.expiresAt > params.nowMs) {
        activeUsers.add(ent.userId ?? ent.email ?? ent.id);
      }
    }

    let usersYesterday = 0;
    let usersLast7 = 0;
    for (const user of this.data.users) {
      if (
        user.createdAt >= params.reportDayStartMs &&
        user.createdAt < params.reportDayEndMs
      ) {
        usersYesterday += 1;
      }
      if (
        user.createdAt >= params.last7DaysStartMs &&
        user.createdAt < params.reportDayEndMs
      ) {
        usersLast7 += 1;
      }
    }

    let teamsYesterday = 0;
    let seatsUsed = 0;
    for (const team of this.data.teams) {
      if (team.revokedAt !== null) continue;
      seatsUsed += team.seatsUsed;
      if (
        team.createdAt >= params.reportDayStartMs &&
        team.createdAt < params.reportDayEndMs
      ) {
        teamsYesterday += 1;
      }
    }

    let reportsYesterday = 0;
    for (const report of this.data.readinessReports) {
      if (
        report.createdAt >= params.reportDayStartMs &&
        report.createdAt < params.reportDayEndMs
      ) {
        reportsYesterday += 1;
      }
    }

    let conversionsYesterday = 0;
    let conversions7d = 0;
    for (const red of this.data.referralRedemptions) {
      if (
        red.createdAt >= params.reportDayStartMs &&
        red.createdAt < params.reportDayEndMs
      ) {
        conversionsYesterday += 1;
      }
      if (
        red.createdAt >= params.last7DaysStartMs &&
        red.createdAt < params.reportDayEndMs
      ) {
        conversions7d += 1;
      }
    }

    const activeCodes = this.data.referralCodes.filter(
      (rc) => rc.revokedAt === null,
    ).length;
    const refundedCentsTotal = this.data.referralCodes.reduce(
      (sum, rc) => sum + rc.refundedCentsTotal,
      0,
    );

    return {
      reportDay: params.reportDay,
      funnel: {
        yesterday: funnelYesterday,
        last7Days: funnelLast7,
        allTime: funnelAll,
      },
      purchases: {
        yesterday: purchasesYesterday,
        last7Days: purchasesLast7,
        allTime: purchasesAll,
      },
      activePaidUsers: activeUsers.size,
      users: {
        yesterday: usersYesterday,
        last7Days: usersLast7,
        total: this.data.users.length,
      },
      teams: {
        yesterday: teamsYesterday,
        total: this.data.teams.filter((t) => t.revokedAt === null).length,
        seatsUsed,
      },
      reports: {
        yesterday: reportsYesterday,
        total: this.data.readinessReports.length,
      },
      referrals: {
        activeCodes,
        conversionsYesterday,
        conversions7d,
        conversionsTotal: this.data.referralRedemptions.length,
        refundedCentsTotal,
      },
    };
  }

  async getAdminReportSubscription(
    reportKey: string,
  ): Promise<StoredAdminReportSubscription | null> {
    const row = this.data.adminReportSubscriptions.find(
      (item) => item.reportKey === reportKey,
    );
    return row ? { ...row } : null;
  }

  async upsertAdminReportSubscription(input: {
    reportKey: string;
    recipientEmail: string;
    unsubscribedAt: number | null;
    lastSentDay?: string | null;
    nowMs: number;
  }): Promise<StoredAdminReportSubscription> {
    const normalizedEmail = input.recipientEmail.trim().toLowerCase();
    const existing = this.data.adminReportSubscriptions.find(
      (item) => item.reportKey === input.reportKey,
    );
    if (existing) {
      existing.recipientEmail = normalizedEmail;
      existing.unsubscribedAt = input.unsubscribedAt;
      if (input.lastSentDay !== undefined) {
        existing.lastSentDay = input.lastSentDay;
      }
      existing.updatedAt = input.nowMs;
      this.saveToDisk();
      return { ...existing };
    }

    const created: StoredAdminReportSubscription = {
      reportKey: input.reportKey,
      recipientEmail: normalizedEmail,
      unsubscribedAt: input.unsubscribedAt,
      lastSentDay: input.lastSentDay ?? null,
      updatedAt: input.nowMs,
    };
    this.data.adminReportSubscriptions.push(created);
    this.saveToDisk();
    return { ...created };
  }

  async getOrCreateReferralCodeForSession(input: {
    ownerUserId: string | null;
    ownerEmail: string;
    ownerStripeCustomerId: string | null;
    sourceStripeSessionId: string;
    sourcePaymentIntentId: string | null;
    sourcePlan: ReferralSourcePlan;
    friendDiscountCents: number;
    referrerRewardCents: number;
    maxRedemptions: number;
    nowMs: number;
  }): Promise<StoredReferralCode> {
    const normalizedEmail = input.ownerEmail.trim().toLowerCase();
    const existing = this.data.referralCodes.find(
      (rc) => rc.sourceStripeSessionId === input.sourceStripeSessionId,
    );
    if (existing) {
      let changed = false;
      if (!existing.ownerUserId && input.ownerUserId) {
        existing.ownerUserId = input.ownerUserId;
        changed = true;
      }
      if (!existing.ownerStripeCustomerId && input.ownerStripeCustomerId) {
        existing.ownerStripeCustomerId = input.ownerStripeCustomerId;
        changed = true;
      }
      if (!existing.sourcePaymentIntentId && input.sourcePaymentIntentId) {
        existing.sourcePaymentIntentId = input.sourcePaymentIntentId;
        changed = true;
      }
      if (changed) {
        this.saveToDisk();
      }
      return { ...existing };
    }

    let code = generateClassmateCode();
    for (let i = 0; i < 5; i += 1) {
      if (!this.data.referralCodes.some((rc) => rc.code === code)) break;
      code = generateClassmateCode();
    }

    const created: StoredReferralCode = {
      id: crypto.randomUUID(),
      code,
      ownerUserId: input.ownerUserId,
      ownerEmail: normalizedEmail,
      ownerStripeCustomerId: input.ownerStripeCustomerId,
      sourceStripeSessionId: input.sourceStripeSessionId,
      sourcePaymentIntentId: input.sourcePaymentIntentId,
      sourcePlan: input.sourcePlan,
      friendDiscountCents: input.friendDiscountCents,
      referrerRewardCents: input.referrerRewardCents,
      maxRedemptions: input.maxRedemptions,
      redemptionsCount: 0,
      refundedCentsTotal: 0,
      revokedAt: null,
      createdAt: input.nowMs,
    };
    this.data.referralCodes.push(created);
    this.saveToDisk();
    return { ...created };
  }

  async getReferralCodeByCode(code: string): Promise<StoredReferralCode | null> {
    const normalized = code.trim().toUpperCase();
    const found = this.data.referralCodes.find((rc) => rc.code === normalized);
    return found ? { ...found } : null;
  }

  async getLatestActiveReferralCodeForOwner(input: {
    userId?: string | null;
    email?: string | null;
    sourceStripeSessionId?: string | null;
  }): Promise<StoredReferralCode | null> {
    const normalizedEmail = input.email?.trim().toLowerCase() ?? null;
    const matches = this.data.referralCodes
      .filter((rc) => {
        if (rc.revokedAt !== null) return false;
        if (
          input.sourceStripeSessionId &&
          rc.sourceStripeSessionId === input.sourceStripeSessionId
        ) {
          return true;
        }
        if (input.userId && rc.ownerUserId === input.userId) {
          return true;
        }
        if (normalizedEmail && rc.ownerEmail === normalizedEmail) {
          return true;
        }
        return false;
      })
      .sort((a, b) => b.createdAt - a.createdAt);

    return matches[0] ? { ...matches[0] } : null;
  }

  async listReferralRedemptionsForCode(
    referralCodeId: string,
  ): Promise<StoredReferralRedemption[]> {
    return this.data.referralRedemptions
      .filter((r) => r.referralCodeId === referralCodeId)
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((r) => ({ ...r }));
  }

  async hasBuyerRedeemedReferral(input: {
    email?: string | null;
    userId?: string | null;
    stripeCustomerId?: string | null;
  }): Promise<boolean> {
    const normalizedEmail = input.email?.trim().toLowerCase() ?? null;
    return this.data.referralRedemptions.some(
      (r) =>
        (normalizedEmail !== null && r.referredEmail === normalizedEmail) ||
        (input.userId != null && r.referredUserId === input.userId) ||
        (input.stripeCustomerId != null &&
          r.referredStripeCustomerId === input.stripeCustomerId),
    );
  }

  async claimReferralRedemptionTx(input: {
    code: string;
    referredUserId: string | null;
    referredEmail: string;
    referredStripeCustomerId: string | null;
    referredStripeSessionId: string;
    referredPlan: 'pass90';
    nowMs: number;
  }): Promise<ClaimReferralRedemptionResult> {
    const normalizedCode = input.code.trim().toUpperCase();
    const normalizedEmail = input.referredEmail.trim().toLowerCase();

    const existingForSession = this.data.referralRedemptions.find(
      (r) => r.referredStripeSessionId === input.referredStripeSessionId,
    );
    if (existingForSession) {
      const rc = this.data.referralCodes.find(
        (c) => c.id === existingForSession.referralCodeId,
      );
      if (rc) {
        return {
          status: 'duplicate',
          referralCode: { ...rc },
          redemption: { ...existingForSession },
        };
      }
    }

    const rc = this.data.referralCodes.find((c) => c.code === normalizedCode);
    if (!rc) return { status: 'rejected', reason: 'not_found' };
    if (rc.revokedAt !== null) return { status: 'rejected', reason: 'revoked' };
    if (rc.redemptionsCount >= rc.maxRedemptions) {
      return { status: 'rejected', reason: 'exhausted' };
    }

    if (
      normalizedEmail === rc.ownerEmail ||
      (input.referredUserId &&
        rc.ownerUserId &&
        input.referredUserId === rc.ownerUserId) ||
      (input.referredStripeCustomerId &&
        rc.ownerStripeCustomerId &&
        input.referredStripeCustomerId === rc.ownerStripeCustomerId)
    ) {
      return { status: 'rejected', reason: 'self_referral' };
    }

    const alreadyRedeemed = await this.hasBuyerRedeemedReferral({
      email: normalizedEmail,
      userId: input.referredUserId,
      stripeCustomerId: input.referredStripeCustomerId,
    });
    if (alreadyRedeemed) {
      return { status: 'rejected', reason: 'already_redeemed' };
    }

    rc.redemptionsCount += 1;
    const redemption: StoredReferralRedemption = {
      id: crypto.randomUUID(),
      referralCodeId: rc.id,
      code: rc.code,
      referredUserId: input.referredUserId,
      referredEmail: normalizedEmail,
      referredStripeCustomerId: input.referredStripeCustomerId,
      referredStripeSessionId: input.referredStripeSessionId,
      referredPlan: input.referredPlan,
      discountCents: rc.friendDiscountCents,
      rewardCents: rc.referrerRewardCents,
      rewardStatus: 'pending',
      stripeRefundId: null,
      failureReason: null,
      createdAt: input.nowMs,
      refundedAt: null,
    };
    this.data.referralRedemptions.push(redemption);
    this.saveToDisk();

    return {
      status: 'claimed',
      referralCode: { ...rc },
      redemption: { ...redemption },
    };
  }

  async markReferralRedemptionRefunded(input: {
    redemptionId: string;
    stripeRefundId: string;
    rewardCents: number;
    nowMs: number;
  }): Promise<{ transitioned: boolean; refundedCentsTotal: number }> {
    const redemption = this.data.referralRedemptions.find(
      (r) => r.id === input.redemptionId,
    );
    if (!redemption) {
      return { transitioned: false, refundedCentsTotal: 0 };
    }
    const existingCode = this.data.referralCodes.find(
      (c) => c.id === redemption.referralCodeId,
    );
    if (redemption.rewardStatus === 'refunded') {
      return {
        transitioned: false,
        refundedCentsTotal: existingCode?.refundedCentsTotal ?? 0,
      };
    }

    redemption.rewardStatus = 'refunded';
    redemption.stripeRefundId = input.stripeRefundId;
    redemption.failureReason = null;
    redemption.refundedAt = input.nowMs;

    if (existingCode) {
      existingCode.refundedCentsTotal += input.rewardCents;
    }
    this.saveToDisk();
    return {
      transitioned: true,
      refundedCentsTotal: existingCode?.refundedCentsTotal ?? input.rewardCents,
    };
  }

  async markReferralRedemptionStatus(input: {
    redemptionId: string;
    status: ReferralRewardStatus;
    failureReason?: string | null;
  }): Promise<void> {
    const redemption = this.data.referralRedemptions.find(
      (r) => r.id === input.redemptionId,
    );
    if (!redemption) return;
    redemption.rewardStatus = input.status;
    redemption.failureReason = input.failureReason ?? null;
    this.saveToDisk();
  }

  async revokeReferralCodeBySourceSession(
    sourceStripeSessionId: string,
    nowMs: number,
  ): Promise<boolean> {
    const rc = this.data.referralCodes.find(
      (c) =>
        c.sourceStripeSessionId === sourceStripeSessionId && c.revokedAt === null,
    );
    if (!rc) return false;
    rc.revokedAt = nowMs;
    this.saveToDisk();
    return true;
  }
}

let memoryStoreInstance: MemoryBackendStore | null = null;

export function getMemoryStore(): MemoryBackendStore {
  if (!memoryStoreInstance) {
    const isTest = Boolean(process.env.VITEST);
    const persistPath = isTest
      ? null
      : path.resolve(process.cwd(), '.data/cert608-dev-db.json');
    memoryStoreInstance = new MemoryBackendStore(persistPath);
  }
  return memoryStoreInstance;
}
