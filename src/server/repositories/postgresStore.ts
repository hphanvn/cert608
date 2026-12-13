import 'server-only';
import { and, desc, eq, gt, isNull, lt, or, sql } from 'drizzle-orm';
import type { FunnelEventName } from '@/lib/analytics/events';
import { sanitizePersistedState } from '@/lib/storage';
import type { Cert608Db } from '@/server/db/client';
import {
  adminReportSubscriptions,
  authSessions,
  entitlements,
  funnelDailyMetrics,
  otpChallenges,
  readinessReports,
  teamMembers,
  teams,
  teamSeatCodes,
  userProgressSnapshots,
  users,
  webhookEvents,
} from '@/server/db/schema';
import { AppError } from '@/server/http/errors';
import { generateReadableCode } from '@/server/repositories/memoryStore';
import type {
  BackendStore,
  DailyReportSnapshot,
  FunnelCounts,
  PlanPurchaseBreakdown,
  RedeemSeatResult,
  StoredAdminReportSubscription,
  StoredEntitlement,
  StoredOtpChallenge,
  StoredProgressSnapshot,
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
  TeamSeatCode,
  TeamSummary,
} from '@/types/exam';

function mapUser(row: typeof users.$inferSelect): StoredUser {
  return {
    id: row.id,
    email: row.email,
    displayName: row.displayName,
    preferredLocale: row.preferredLocale === 'es' ? 'es' : 'en',
    createdAt: row.createdAt.getTime(),
    updatedAt: row.updatedAt.getTime(),
  };
}

function mapEntitlement(
  row: typeof entitlements.$inferSelect,
): StoredEntitlement {
  return {
    id: row.id,
    userId: row.userId,
    email: row.email,
    plan: row.plan as EntitlementPlan,
    provider: row.provider as EntitlementProviderKind,
    externalId: row.externalId,
    stripeCustomerId: row.stripeCustomerId,
    subscriptionId: row.subscriptionId,
    teamId: row.teamId,
    startsAt: row.startsAt,
    expiresAt: row.expiresAt,
    revokedAt: row.revokedAt,
    revokeReason: row.revokeReason,
  };
}

function mapTeam(row: typeof teams.$inferSelect): StoredTeam {
  return {
    id: row.id,
    name: row.name,
    ownerUserId: row.ownerUserId,
    ownerEmail: row.ownerEmail,
    plan: 'team15',
    seatLimit: row.seatLimit,
    seatsUsed: row.seatsUsed,
    stripeSessionId: row.stripeSessionId,
    expiresAt: row.expiresAt,
    revokedAt: row.revokedAt,
    createdAt: row.createdAt.getTime(),
  };
}

function mapTeamMember(
  row: typeof teamMembers.$inferSelect,
): StoredTeamMember {
  return {
    id: row.id,
    teamId: row.teamId,
    userId: row.userId,
    role: row.role as StoredTeamMember['role'],
    seatCodeId: row.seatCodeId,
    joinedAt: row.joinedAt,
    revokedAt: row.revokedAt,
  };
}

function mapSeatCode(row: typeof teamSeatCodes.$inferSelect): TeamSeatCode {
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

export class PostgresBackendStore implements BackendStore {
  readonly kind = 'postgres' as const;

  constructor(private readonly db: Cert608Db) {}

  async ping(): Promise<boolean> {
    await this.db.execute(sql`select 1`);
    return true;
  }

  async upsertUserByEmail(
    rawEmail: string,
    defaults?: { displayName?: string | null; preferredLocale?: Locale },
  ): Promise<StoredUser> {
    const email = rawEmail.trim().toLowerCase();
    const [existing] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existing) {
      const [updated] = await this.db
        .update(users)
        .set({
          displayName:
            existing.displayName ?? defaults?.displayName ?? null,
          updatedAt: new Date(),
        })
        .where(eq(users.id, existing.id))
        .returning();
      return mapUser(updated ?? existing);
    }

    const [created] = await this.db
      .insert(users)
      .values({
        email,
        displayName: defaults?.displayName ?? null,
        preferredLocale: defaults?.preferredLocale ?? 'en',
      })
      .returning();

    return mapUser(created);
  }

  async getUserById(userId: string): Promise<StoredUser | null> {
    const [row] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    return row ? mapUser(row) : null;
  }

  async getUserByEmail(rawEmail: string): Promise<StoredUser | null> {
    const email = rawEmail.trim().toLowerCase();
    const [row] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    return row ? mapUser(row) : null;
  }

  async updateUserProfile(
    userId: string,
    patch: { displayName?: string | null; preferredLocale?: Locale },
  ): Promise<StoredUser | null> {
    const updateSet: Partial<typeof users.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (patch.displayName !== undefined) {
      updateSet.displayName = patch.displayName;
    }
    if (patch.preferredLocale !== undefined) {
      updateSet.preferredLocale = patch.preferredLocale;
    }
    const [updated] = await this.db
      .update(users)
      .set(updateSet)
      .where(eq(users.id, userId))
      .returning();
    return updated ? mapUser(updated) : null;
  }

  async createSession(input: {
    userId: string;
    tokenHash: string;
    clientType: string;
    deviceLabel: string | null;
    expiresAt: number;
    nowMs: number;
  }): Promise<StoredSession> {
    const [row] = await this.db
      .insert(authSessions)
      .values({
        userId: input.userId,
        tokenHash: input.tokenHash,
        clientType: input.clientType,
        deviceLabel: input.deviceLabel,
        expiresAt: input.expiresAt,
        lastSeenAt: input.nowMs,
      })
      .returning();
    return {
      id: row.id,
      userId: row.userId,
      tokenHash: row.tokenHash,
      clientType: row.clientType,
      deviceLabel: row.deviceLabel,
      expiresAt: row.expiresAt,
      revokedAt: row.revokedAt,
      lastSeenAt: row.lastSeenAt,
    };
  }

  async getActiveSessionWithUser(
    tokenHash: string,
    nowMs: number,
  ): Promise<{ session: StoredSession; user: StoredUser } | null> {
    const rows = await this.db
      .select({
        session: authSessions,
        user: users,
      })
      .from(authSessions)
      .innerJoin(users, eq(authSessions.userId, users.id))
      .where(
        and(
          eq(authSessions.tokenHash, tokenHash),
          isNull(authSessions.revokedAt),
          gt(authSessions.expiresAt, nowMs),
        ),
      )
      .limit(1);

    const hit = rows[0];
    if (!hit) return null;
    return {
      session: {
        id: hit.session.id,
        userId: hit.session.userId,
        tokenHash: hit.session.tokenHash,
        clientType: hit.session.clientType,
        deviceLabel: hit.session.deviceLabel,
        expiresAt: hit.session.expiresAt,
        revokedAt: hit.session.revokedAt,
        lastSeenAt: hit.session.lastSeenAt,
      },
      user: mapUser(hit.user),
    };
  }

  async touchSession(sessionId: string, nowMs: number): Promise<void> {
    await this.db
      .update(authSessions)
      .set({ lastSeenAt: nowMs })
      .where(eq(authSessions.id, sessionId));
  }

  async revokeSessionByTokenHash(
    tokenHash: string,
    nowMs: number,
  ): Promise<void> {
    await this.db
      .update(authSessions)
      .set({ revokedAt: nowMs })
      .where(
        and(
          eq(authSessions.tokenHash, tokenHash),
          isNull(authSessions.revokedAt),
        ),
      );
  }

  async createOtpChallenge(input: {
    email: string;
    purpose: 'login' | 'restore';
    nonce: string;
    codeHash: string;
    expiresAt: number;
  }): Promise<StoredOtpChallenge> {
    const [row] = await this.db
      .insert(otpChallenges)
      .values({
        email: input.email.trim().toLowerCase(),
        purpose: input.purpose,
        nonce: input.nonce,
        codeHash: input.codeHash,
        expiresAt: input.expiresAt,
      })
      .returning();
    return {
      id: row.id,
      email: row.email,
      purpose: row.purpose as 'login' | 'restore',
      nonce: row.nonce,
      codeHash: row.codeHash,
      attemptsCount: row.attemptsCount,
      expiresAt: row.expiresAt,
      consumedAt: row.consumedAt,
    };
  }

  async getOtpChallengeByNonce(
    nonce: string,
  ): Promise<StoredOtpChallenge | null> {
    const [row] = await this.db
      .select()
      .from(otpChallenges)
      .where(eq(otpChallenges.nonce, nonce))
      .limit(1);
    if (!row) return null;
    return {
      id: row.id,
      email: row.email,
      purpose: row.purpose as 'login' | 'restore',
      nonce: row.nonce,
      codeHash: row.codeHash,
      attemptsCount: row.attemptsCount,
      expiresAt: row.expiresAt,
      consumedAt: row.consumedAt,
    };
  }

  async incrementOtpAttempts(nonce: string): Promise<number> {
    const [updated] = await this.db
      .update(otpChallenges)
      .set({ attemptsCount: sql`${otpChallenges.attemptsCount} + 1` })
      .where(eq(otpChallenges.nonce, nonce))
      .returning();
    return updated?.attemptsCount ?? 999;
  }

  async consumeOtpChallenge(nonce: string, nowMs: number): Promise<boolean> {
    const [updated] = await this.db
      .update(otpChallenges)
      .set({ consumedAt: nowMs })
      .where(
        and(eq(otpChallenges.nonce, nonce), isNull(otpChallenges.consumedAt)),
      )
      .returning();
    return Boolean(updated);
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
    const [existing] = await this.db
      .select()
      .from(entitlements)
      .where(
        and(
          eq(entitlements.provider, input.provider),
          eq(entitlements.externalId, input.externalId),
        ),
      )
      .limit(1);

    if (existing) {
      const [updated] = await this.db
        .update(entitlements)
        .set({
          userId: existing.userId ?? input.userId,
          email: existing.email ?? normEmail,
          expiresAt: Math.max(existing.expiresAt, input.expiresAt),
          stripeCustomerId:
            input.stripeCustomerId ?? existing.stripeCustomerId,
          subscriptionId: input.subscriptionId ?? existing.subscriptionId,
          teamId: input.teamId ?? existing.teamId,
          updatedAt: new Date(),
        })
        .where(eq(entitlements.id, existing.id))
        .returning();
      return mapEntitlement(updated ?? existing);
    }

    const [created] = await this.db
      .insert(entitlements)
      .values({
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
      })
      .returning();
    return mapEntitlement(created);
  }

  async linkEmailEntitlementsToUser(
    rawEmail: string,
    userId: string,
  ): Promise<number> {
    const email = rawEmail.trim().toLowerCase();
    const updatedEnts = await this.db
      .update(entitlements)
      .set({ userId, updatedAt: new Date() })
      .where(and(eq(entitlements.email, email), isNull(entitlements.userId)))
      .returning({ id: entitlements.id });

    const ownedTeams = await this.db
      .update(teams)
      .set({ ownerUserId: userId })
      .where(and(eq(teams.ownerEmail, email), isNull(teams.ownerUserId)))
      .returning();

    for (const t of ownedTeams) {
      await this.db
        .insert(teamMembers)
        .values({
          teamId: t.id,
          userId,
          role: 'owner',
          joinedAt: t.createdAt.getTime(),
        })
        .onConflictDoNothing();
    }

    return updatedEnts.length;
  }

  async getActiveEntitlementsForUser(
    userId: string,
    nowMs: number,
  ): Promise<StoredEntitlement[]> {
    const rows = await this.db
      .select()
      .from(entitlements)
      .where(
        and(
          eq(entitlements.userId, userId),
          isNull(entitlements.revokedAt),
          gt(entitlements.expiresAt, nowMs),
        ),
      )
      .orderBy(desc(entitlements.expiresAt));
    return rows.map(mapEntitlement);
  }

  async getActiveEntitlementsForEmail(
    rawEmail: string,
    nowMs: number,
  ): Promise<StoredEntitlement[]> {
    const email = rawEmail.trim().toLowerCase();
    const rows = await this.db
      .select()
      .from(entitlements)
      .where(
        and(
          eq(entitlements.email, email),
          isNull(entitlements.revokedAt),
          gt(entitlements.expiresAt, nowMs),
        ),
      )
      .orderBy(desc(entitlements.expiresAt));
    return rows.map(mapEntitlement);
  }

  async getEntitlementByExternalId(
    provider: EntitlementProviderKind,
    externalId: string,
  ): Promise<StoredEntitlement | null> {
    const [row] = await this.db
      .select()
      .from(entitlements)
      .where(
        and(
          eq(entitlements.provider, provider),
          eq(entitlements.externalId, externalId),
        ),
      )
      .limit(1);
    return row ? mapEntitlement(row) : null;
  }

  async revokeEntitlementsByExternalOrSub(input: {
    externalId?: string;
    subscriptionId?: string;
    reason: string;
    nowMs: number;
  }): Promise<number> {
    const conditions = [];
    if (input.externalId) {
      conditions.push(eq(entitlements.externalId, input.externalId));
    }
    if (input.subscriptionId) {
      conditions.push(eq(entitlements.subscriptionId, input.subscriptionId));
    }
    if (conditions.length === 0) return 0;

    const rows = await this.db
      .update(entitlements)
      .set({
        revokedAt: input.nowMs,
        revokeReason: input.reason,
        updatedAt: new Date(),
      })
      .where(and(isNull(entitlements.revokedAt), or(...conditions)))
      .returning({ id: entitlements.id });
    return rows.length;
  }

  async getProgressSnapshot(
    userId: string,
  ): Promise<StoredProgressSnapshot | null> {
    const [row] = await this.db
      .select()
      .from(userProgressSnapshots)
      .where(eq(userProgressSnapshots.userId, userId))
      .limit(1);
    if (!row) return null;
    const clean = sanitizePersistedState(row.stateJson);
    if (!clean) return null;
    return {
      userId: row.userId,
      state: clean,
      revision: row.revision,
      updatedAt: row.updatedAt,
    };
  }

  async saveProgressSnapshot(
    userId: string,
    state: PersistedStateV2,
    revision: number,
    nowMs: number,
  ): Promise<StoredProgressSnapshot> {
    const payload = state as unknown as Record<string, unknown>;
    await this.db
      .insert(userProgressSnapshots)
      .values({
        userId,
        stateJson: payload,
        revision,
        updatedAt: nowMs,
      })
      .onConflictDoUpdate({
        target: userProgressSnapshots.userId,
        set: {
          stateJson: payload,
          revision,
          updatedAt: nowMs,
        },
      });
    return { userId, state, revision, updatedAt: nowMs };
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
    return this.db.transaction(async (tx) => {
      const [teamRow] = await tx
        .insert(teams)
        .values({
          name: input.name,
          ownerUserId: input.ownerUserId,
          ownerEmail: input.ownerEmail.trim().toLowerCase(),
          plan: 'team15',
          seatLimit: input.seatLimit,
          seatsUsed: 0,
          stripeSessionId: input.stripeSessionId,
          expiresAt: input.expiresAt,
        })
        .returning();

      if (input.ownerUserId) {
        await tx
          .insert(teamMembers)
          .values({
            teamId: teamRow.id,
            userId: input.ownerUserId,
            role: 'owner',
            joinedAt: input.nowMs,
          })
          .onConflictDoNothing();
      }

      const [codeRow] = await tx
        .insert(teamSeatCodes)
        .values({
          teamId: teamRow.id,
          code: generateReadableCode('CERT608'),
          cohortLabel: 'Default Cohort',
          maxUses: input.seatLimit,
          usesCount: 0,
          expiresAt: input.expiresAt,
          createdAt: input.nowMs,
        })
        .returning();

      return {
        team: mapTeam(teamRow),
        initialCode: mapSeatCode(codeRow),
      };
    });
  }

  async getTeamById(teamId: string): Promise<StoredTeam | null> {
    const [row] = await this.db
      .select()
      .from(teams)
      .where(eq(teams.id, teamId))
      .limit(1);
    return row ? mapTeam(row) : null;
  }

  async getTeamByStripeSessionId(
    stripeSessionId: string,
  ): Promise<StoredTeam | null> {
    const [row] = await this.db
      .select()
      .from(teams)
      .where(eq(teams.stripeSessionId, stripeSessionId))
      .limit(1);
    return row ? mapTeam(row) : null;
  }

  async listTeamsForUser(userId: string): Promise<TeamSummary[]> {
    const rows = await this.db
      .select({
        member: teamMembers,
        team: teams,
      })
      .from(teamMembers)
      .innerJoin(teams, eq(teamMembers.teamId, teams.id))
      .where(
        and(
          eq(teamMembers.userId, userId),
          isNull(teamMembers.revokedAt),
          isNull(teams.revokedAt),
        ),
      );
    return rows.map((r) => ({
      id: r.team.id,
      name: r.team.name,
      role: r.member.role as TeamSummary['role'],
      seatLimit: r.team.seatLimit,
      seatsUsed: r.team.seatsUsed,
      expiresAt: r.team.expiresAt,
    }));
  }

  async getTeamMembership(
    teamId: string,
    userId: string,
  ): Promise<StoredTeamMember | null> {
    const [row] = await this.db
      .select()
      .from(teamMembers)
      .where(
        and(
          eq(teamMembers.teamId, teamId),
          eq(teamMembers.userId, userId),
          isNull(teamMembers.revokedAt),
        ),
      )
      .limit(1);
    return row ? mapTeamMember(row) : null;
  }

  async listTeamMembersWithSnapshots(
    teamId: string,
  ): Promise<TeamMemberWithUser[]> {
    const rows = await this.db
      .select({
        member: teamMembers,
        user: users,
        snapshot: userProgressSnapshots,
      })
      .from(teamMembers)
      .innerJoin(users, eq(teamMembers.userId, users.id))
      .leftJoin(
        userProgressSnapshots,
        eq(teamMembers.userId, userProgressSnapshots.userId),
      )
      .where(
        and(eq(teamMembers.teamId, teamId), isNull(teamMembers.revokedAt)),
      );

    return rows.map((r) => ({
      ...mapTeamMember(r.member),
      email: r.user.email,
      displayName: r.user.displayName,
      snapshot: r.snapshot
        ? sanitizePersistedState(r.snapshot.stateJson)
        : null,
    }));
  }

  async listTeamSeatCodes(teamId: string): Promise<TeamSeatCode[]> {
    const rows = await this.db
      .select()
      .from(teamSeatCodes)
      .where(eq(teamSeatCodes.teamId, teamId))
      .orderBy(desc(teamSeatCodes.createdAt));
    return rows.map(mapSeatCode);
  }

  async createTeamSeatCode(input: {
    teamId: string;
    code: string;
    cohortLabel: string | null;
    maxUses: number;
    expiresAt: number;
    nowMs: number;
  }): Promise<TeamSeatCode> {
    const [row] = await this.db
      .insert(teamSeatCodes)
      .values({
        teamId: input.teamId,
        code: input.code.trim().toUpperCase(),
        cohortLabel: input.cohortLabel,
        maxUses: input.maxUses,
        usesCount: 0,
        expiresAt: input.expiresAt,
        createdAt: input.nowMs,
      })
      .returning();
    return mapSeatCode(row);
  }

  async revokeTeamSeatCode(
    teamId: string,
    codeId: string,
    nowMs: number,
  ): Promise<boolean> {
    const rows = await this.db
      .update(teamSeatCodes)
      .set({ revokedAt: nowMs })
      .where(
        and(
          eq(teamSeatCodes.teamId, teamId),
          eq(teamSeatCodes.id, codeId),
          isNull(teamSeatCodes.revokedAt),
        ),
      )
      .returning({ id: teamSeatCodes.id });
    return rows.length > 0;
  }

  async redeemSeatCodeTx(input: {
    code: string;
    userId: string;
    userEmail: string;
    nowMs: number;
  }): Promise<RedeemSeatResult> {
    const normalizedCode = input.code.trim().toUpperCase();
    return this.db.transaction(async (tx) => {
      const [seatCode] = await tx
        .select()
        .from(teamSeatCodes)
        .where(eq(teamSeatCodes.code, normalizedCode))
        .limit(1);

      if (
        !seatCode ||
        seatCode.revokedAt !== null ||
        seatCode.expiresAt <= input.nowMs
      ) {
        throw new AppError(
          404,
          'invalid_seat_code',
          'Seat code is invalid or expired.',
        );
      }

      const [existingMember] = await tx
        .select()
        .from(teamMembers)
        .where(
          and(
            eq(teamMembers.teamId, seatCode.teamId),
            eq(teamMembers.userId, input.userId),
            isNull(teamMembers.revokedAt),
          ),
        )
        .limit(1);

      if (existingMember) {
        throw new AppError(
          409,
          'already_team_member',
          'You already belong to this team.',
        );
      }

      const [updatedCode] = await tx
        .update(teamSeatCodes)
        .set({ usesCount: sql`${teamSeatCodes.usesCount} + 1` })
        .where(
          and(
            eq(teamSeatCodes.id, seatCode.id),
            lt(teamSeatCodes.usesCount, teamSeatCodes.maxUses),
          ),
        )
        .returning();

      if (!updatedCode) {
        throw new AppError(
          409,
          'seat_code_exhausted',
          'This invite code has reached its usage limit.',
        );
      }

      const [updatedTeam] = await tx
        .update(teams)
        .set({ seatsUsed: sql`${teams.seatsUsed} + 1` })
        .where(
          and(
            eq(teams.id, seatCode.teamId),
            isNull(teams.revokedAt),
            gt(teams.expiresAt, input.nowMs),
            lt(teams.seatsUsed, teams.seatLimit),
          ),
        )
        .returning();

      if (!updatedTeam) {
        throw new AppError(
          409,
          'team_seat_limit_reached',
          'All seats in this Team Pass are occupied or expired.',
        );
      }

      const [memberRow] = await tx
        .insert(teamMembers)
        .values({
          teamId: updatedTeam.id,
          userId: input.userId,
          role: 'member',
          seatCodeId: updatedCode.id,
          joinedAt: input.nowMs,
        })
        .onConflictDoUpdate({
          target: [teamMembers.teamId, teamMembers.userId],
          set: {
            role: 'member',
            seatCodeId: updatedCode.id,
            joinedAt: input.nowMs,
            revokedAt: null,
          },
        })
        .returning();

      const externalId = `${updatedTeam.id}:${input.userId}`;
      const [entRow] = await tx
        .insert(entitlements)
        .values({
          userId: input.userId,
          email: input.userEmail.trim().toLowerCase(),
          plan: 'team15',
          provider: 'team_seat',
          externalId,
          teamId: updatedTeam.id,
          startsAt: input.nowMs,
          expiresAt: updatedTeam.expiresAt,
        })
        .onConflictDoUpdate({
          target: [entitlements.provider, entitlements.externalId],
          set: {
            expiresAt: updatedTeam.expiresAt,
            revokedAt: null,
            revokeReason: null,
            updatedAt: new Date(),
          },
        })
        .returning();

      return {
        team: mapTeam(updatedTeam),
        member: mapTeamMember(memberRow),
        entitlement: mapEntitlement(entRow),
      };
    });
  }

  async revokeTeamMemberTx(input: {
    teamId: string;
    memberId: string;
    nowMs: number;
  }): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const [member] = await tx
        .select()
        .from(teamMembers)
        .where(
          and(
            eq(teamMembers.teamId, input.teamId),
            eq(teamMembers.id, input.memberId),
            isNull(teamMembers.revokedAt),
          ),
        )
        .limit(1);

      if (!member) return false;
      if (member.role === 'owner') {
        throw new AppError(
          400,
          'cannot_remove_owner',
          'Team owner cannot be removed.',
        );
      }

      await tx
        .update(teamMembers)
        .set({ revokedAt: input.nowMs })
        .where(eq(teamMembers.id, member.id));

      await tx
        .update(teams)
        .set({
          seatsUsed: sql`GREATEST(0, ${teams.seatsUsed} - 1)`,
        })
        .where(eq(teams.id, input.teamId));

      await tx
        .update(entitlements)
        .set({
          revokedAt: input.nowMs,
          revokeReason: 'team_seat_revoked',
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(entitlements.teamId, input.teamId),
            eq(entitlements.userId, member.userId),
            eq(entitlements.provider, 'team_seat'),
            isNull(entitlements.revokedAt),
          ),
        );

      return true;
    });
  }

  async revokeTeamByStripeSessionId(
    stripeSessionId: string,
    reason: string,
    nowMs: number,
  ): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const [team] = await tx
        .update(teams)
        .set({ revokedAt: nowMs })
        .where(
          and(
            eq(teams.stripeSessionId, stripeSessionId),
            isNull(teams.revokedAt),
          ),
        )
        .returning({ id: teams.id });

      if (!team) return false;

      await tx
        .update(entitlements)
        .set({
          revokedAt: nowMs,
          revokeReason: reason,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(entitlements.teamId, team.id),
            eq(entitlements.provider, 'team_seat'),
            isNull(entitlements.revokedAt),
          ),
        );

      return true;
    });
  }

  async createReadinessReport(input: {
    reportCode: string;
    userId: string | null;
    candidateName: string;
    source: 'verified_account' | 'device_snapshot';
    summary: ReadinessSummary;
    nowMs: number;
  }): Promise<ReadinessReportRecord> {
    const [row] = await this.db
      .insert(readinessReports)
      .values({
        reportCode: input.reportCode,
        userId: input.userId,
        candidateName: input.candidateName,
        source: input.source,
        summaryJson: input.summary as unknown as Record<string, unknown>,
        createdAt: input.nowMs,
      })
      .returning();
    return {
      reportCode: row.reportCode,
      candidateName: row.candidateName,
      source: row.source as ReadinessReportRecord['source'],
      summary: row.summaryJson as unknown as ReadinessSummary,
      createdAt: row.createdAt,
    };
  }

  async getReadinessReportByCode(
    reportCode: string,
  ): Promise<ReadinessReportRecord | null> {
    const norm = reportCode.trim().toUpperCase();
    const [row] = await this.db
      .select()
      .from(readinessReports)
      .where(eq(readinessReports.reportCode, norm))
      .limit(1);
    if (!row) return null;
    return {
      reportCode: row.reportCode,
      candidateName: row.candidateName,
      source: row.source as ReadinessReportRecord['source'],
      summary: row.summaryJson as unknown as ReadinessSummary,
      createdAt: row.createdAt,
    };
  }

  async listReadinessReportsForUser(
    userId: string,
  ): Promise<ReadinessReportRecord[]> {
    const rows = await this.db
      .select()
      .from(readinessReports)
      .where(eq(readinessReports.userId, userId))
      .orderBy(desc(readinessReports.createdAt))
      .limit(20);
    return rows.map((row) => ({
      reportCode: row.reportCode,
      candidateName: row.candidateName,
      source: row.source as ReadinessReportRecord['source'],
      summary: row.summaryJson as unknown as ReadinessSummary,
      createdAt: row.createdAt,
    }));
  }

  async recordWebhookEventOnce(input: {
    provider: string;
    externalEventId: string;
    eventType: string;
    nowMs: number;
  }): Promise<boolean> {
    const rows = await this.db
      .insert(webhookEvents)
      .values({
        provider: input.provider,
        externalEventId: input.externalEventId,
        eventType: input.eventType,
        processedAt: input.nowMs,
      })
      .onConflictDoNothing()
      .returning({ id: webhookEvents.id });
    return rows.length > 0;
  }

  async incrementFunnelMetric(
    event: FunnelEventName,
    day: string,
    nowMs: number,
  ): Promise<void> {
    await this.db
      .insert(funnelDailyMetrics)
      .values({
        day,
        event,
        count: 1,
        updatedAt: nowMs,
      })
      .onConflictDoUpdate({
        target: [funnelDailyMetrics.day, funnelDailyMetrics.event],
        set: {
          count: sql`${funnelDailyMetrics.count} + 1`,
          updatedAt: nowMs,
        },
      });
  }

  async getDailyReportSnapshot(params: {
    reportDay: string;
    last7DaysStart: string;
    reportDayStartMs: number;
    reportDayEndMs: number;
    last7DaysStartMs: number;
    nowMs: number;
  }): Promise<DailyReportSnapshot> {
    const emptyFunnel = (): FunnelCounts => ({
      diagnostic_started: 0,
      diagnostic_completed: 0,
      paywall_opened: 0,
      pricing_viewed: 0,
      checkout_started: 0,
    });
    const emptyPlans = (): PlanPurchaseBreakdown => ({
      cram14: 0,
      pass90: 0,
      team15: 0,
      weekly: 0,
      total: 0,
    });

    const funnelRows = await this.db
      .select({
        day: funnelDailyMetrics.day,
        event: funnelDailyMetrics.event,
        count: funnelDailyMetrics.count,
      })
      .from(funnelDailyMetrics);

    const funnelYesterday = emptyFunnel();
    const funnelLast7 = emptyFunnel();
    const funnelAll = emptyFunnel();

    for (const row of funnelRows) {
      const ev = row.event as FunnelEventName;
      if (!(ev in funnelAll)) continue;
      funnelAll[ev] += row.count;
      if (row.day === params.reportDay) {
        funnelYesterday[ev] += row.count;
      }
      if (row.day >= params.last7DaysStart && row.day <= params.reportDay) {
        funnelLast7[ev] += row.count;
      }
    }

    const entRows = await this.db
      .select({
        id: entitlements.id,
        userId: entitlements.userId,
        email: entitlements.email,
        plan: entitlements.plan,
        provider: entitlements.provider,
        startsAt: entitlements.startsAt,
        expiresAt: entitlements.expiresAt,
        revokedAt: entitlements.revokedAt,
      })
      .from(entitlements)
      .where(
        and(
          sql`${entitlements.plan} <> 'dev'`,
          isNull(entitlements.revokedAt),
        ),
      );

    const purchasesYesterday = emptyPlans();
    const purchasesLast7 = emptyPlans();
    const purchasesAll = emptyPlans();
    const activeUsers = new Set<string>();

    const addPlan = (target: PlanPurchaseBreakdown, plan: string) => {
      if (plan === 'cram14' || plan === 'pass90' || plan === 'team15' || plan === 'weekly') {
        target[plan] += 1;
        target.total += 1;
      }
    };

    for (const ent of entRows) {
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

    const reportDayStartDate = new Date(params.reportDayStartMs);
    const reportDayEndDate = new Date(params.reportDayEndMs);
    const last7DaysStartDate = new Date(params.last7DaysStartMs);

    const [userCounts] = await this.db
      .select({
        total: sql<number>`count(*)::int`,
        yesterday: sql<number>`count(*) filter (where ${users.createdAt} >= ${reportDayStartDate} and ${users.createdAt} < ${reportDayEndDate})::int`,
        last7Days: sql<number>`count(*) filter (where ${users.createdAt} >= ${last7DaysStartDate} and ${users.createdAt} < ${reportDayEndDate})::int`,
      })
      .from(users);

    const [teamCounts] = await this.db
      .select({
        total: sql<number>`count(*)::int`,
        yesterday: sql<number>`count(*) filter (where ${teams.createdAt} >= ${reportDayStartDate} and ${teams.createdAt} < ${reportDayEndDate})::int`,
        seatsUsed: sql<number>`coalesce(sum(${teams.seatsUsed}), 0)::int`,
      })
      .from(teams)
      .where(isNull(teams.revokedAt));

    const [reportCounts] = await this.db
      .select({
        total: sql<number>`count(*)::int`,
        yesterday: sql<number>`count(*) filter (where ${readinessReports.createdAt} >= ${params.reportDayStartMs} and ${readinessReports.createdAt} < ${params.reportDayEndMs})::int`,
      })
      .from(readinessReports);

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
        yesterday: Number(userCounts?.yesterday ?? 0),
        last7Days: Number(userCounts?.last7Days ?? 0),
        total: Number(userCounts?.total ?? 0),
      },
      teams: {
        yesterday: Number(teamCounts?.yesterday ?? 0),
        total: Number(teamCounts?.total ?? 0),
        seatsUsed: Number(teamCounts?.seatsUsed ?? 0),
      },
      reports: {
        yesterday: Number(reportCounts?.yesterday ?? 0),
        total: Number(reportCounts?.total ?? 0),
      },
    };
  }

  async getAdminReportSubscription(
    reportKey: string,
  ): Promise<StoredAdminReportSubscription | null> {
    const [row] = await this.db
      .select()
      .from(adminReportSubscriptions)
      .where(eq(adminReportSubscriptions.reportKey, reportKey))
      .limit(1);
    if (!row) return null;
    return {
      reportKey: row.reportKey,
      recipientEmail: row.recipientEmail,
      unsubscribedAt: row.unsubscribedAt ?? null,
      lastSentDay: row.lastSentDay ?? null,
      updatedAt: row.updatedAt,
    };
  }

  async upsertAdminReportSubscription(input: {
    reportKey: string;
    recipientEmail: string;
    unsubscribedAt: number | null;
    lastSentDay?: string | null;
    nowMs: number;
  }): Promise<StoredAdminReportSubscription> {
    const normalizedEmail = input.recipientEmail.trim().toLowerCase();
    const existing = await this.getAdminReportSubscription(input.reportKey);
    const nextLastSentDay =
      input.lastSentDay !== undefined
        ? input.lastSentDay
        : (existing?.lastSentDay ?? null);

    const [row] = await this.db
      .insert(adminReportSubscriptions)
      .values({
        reportKey: input.reportKey,
        recipientEmail: normalizedEmail,
        unsubscribedAt: input.unsubscribedAt,
        lastSentDay: nextLastSentDay,
        updatedAt: input.nowMs,
      })
      .onConflictDoUpdate({
        target: adminReportSubscriptions.reportKey,
        set: {
          recipientEmail: normalizedEmail,
          unsubscribedAt: input.unsubscribedAt,
          lastSentDay: nextLastSentDay,
          updatedAt: input.nowMs,
        },
      })
      .returning();

    return {
      reportKey: row.reportKey,
      recipientEmail: row.recipientEmail,
      unsubscribedAt: row.unsubscribedAt ?? null,
      lastSentDay: row.lastSentDay ?? null,
      updatedAt: row.updatedAt,
    };
  }
}
