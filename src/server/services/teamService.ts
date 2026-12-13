import 'server-only';
import { TEAM15_DURATION_MS } from '@/lib/auth/signing';
import { computeUniversalReadiness } from '@/lib/examEngine';
import { getFullBankCountsServer } from '@/lib/questionRepository.server';
import { AppError } from '@/server/http/errors';
import { getBackendStore } from '@/server/repositories';
import { generateReadableCode } from '@/server/repositories/memoryStore';
import type { BackendStore } from '@/server/repositories/types';
import type {
  TeamMemberReadiness,
  TeamSeatCode,
  TeamSummary,
} from '@/types/exam';

export async function getTeamDashboardData(params: {
  teamId: string;
  requesterUserId: string;
  store?: BackendStore;
}): Promise<{
  team: TeamSummary;
  members: TeamMemberReadiness[];
  codes: TeamSeatCode[];
}> {
  const store = params.store ?? getBackendStore();
  const team = await store.getTeamById(params.teamId);
  if (!team || team.revokedAt !== null) {
    throw new AppError(404, 'team_not_found', 'Team not found.');
  }
  if (team.expiresAt <= Date.now()) {
    throw new AppError(409, 'team_expired', 'This Team Pass has expired.');
  }

  const membership = await store.getTeamMembership(
    params.teamId,
    params.requesterUserId,
  );
  if (
    !membership ||
    (membership.role !== 'owner' && membership.role !== 'manager')
  ) {
    throw new AppError(
      403,
      'forbidden',
      'Only team owners or managers can view the readiness roster.',
    );
  }

  const bankCounts = getFullBankCountsServer();
  const rawMembers = await store.listTeamMembersWithSnapshots(params.teamId);
  const members: TeamMemberReadiness[] = rawMembers.map((m) => {
    const attempts = m.snapshot?.attempts ?? [];
    const readiness = computeUniversalReadiness(attempts, bankCounts);
    const lastAttemptTs =
      attempts.length > 0 ? attempts[attempts.length - 1]!.ts : null;

    return {
      memberId: m.id,
      userId: m.userId,
      email: m.email,
      displayName: m.displayName,
      role: m.role,
      joinedAt: m.joinedAt,
      overallReadiness: readiness.overall,
      bySection: readiness.bySection,
      totalAttempts: attempts.length,
      lastActiveAt: lastAttemptTs,
    };
  });

  const codes = await store.listTeamSeatCodes(params.teamId);

  return {
    team: {
      id: team.id,
      name: team.name,
      role: membership.role,
      seatLimit: team.seatLimit,
      seatsUsed: team.seatsUsed,
      expiresAt: team.expiresAt,
    },
    members,
    codes,
  };
}

export async function createCohortSeatCode(params: {
  teamId: string;
  requesterUserId: string;
  cohortLabel: string | null;
  maxUses?: number;
  store?: BackendStore;
}): Promise<TeamSeatCode> {
  const store = params.store ?? getBackendStore();
  const team = await store.getTeamById(params.teamId);
  if (!team || team.revokedAt !== null) {
    throw new AppError(404, 'team_not_found', 'Team not found.');
  }
  if (team.expiresAt <= Date.now()) {
    throw new AppError(409, 'team_expired', 'This Team Pass has expired.');
  }

  const membership = await store.getTeamMembership(
    params.teamId,
    params.requesterUserId,
  );
  if (
    !membership ||
    (membership.role !== 'owner' && membership.role !== 'manager')
  ) {
    throw new AppError(403, 'forbidden', 'Insufficient team permissions.');
  }

  const remainingSeats = Math.max(0, team.seatLimit - team.seatsUsed);
  if (remainingSeats <= 0) {
    throw new AppError(
      409,
      'team_seat_limit_reached',
      'All seats in this Team Pass have been claimed.',
    );
  }

  const boundedMaxUses = Math.max(
    1,
    Math.min(remainingSeats, params.maxUses ?? remainingSeats),
  );

  return store.createTeamSeatCode({
    teamId: team.id,
    code: generateReadableCode('CERT608'),
    cohortLabel: params.cohortLabel,
    maxUses: boundedMaxUses,
    expiresAt: team.expiresAt,
    nowMs: Date.now(),
  });
}

export async function createDemoTeamForDev(params: {
  ownerUserId: string;
  ownerEmail: string;
  teamName: string;
  store?: BackendStore;
}): Promise<{ team: TeamSummary; initialCode: TeamSeatCode }> {
  if (
    process.env.NODE_ENV === 'production' ||
    process.env.NEXT_PUBLIC_ENABLE_DEMO_UNLOCK !== 'true'
  ) {
    throw new AppError(404, 'not_found', 'Not available in production.');
  }

  const store = params.store ?? getBackendStore();
  const nowMs = Date.now();
  const { team, initialCode } = await store.createTeamWithOwner({
    name: params.teamName.trim() || 'Demo HVAC Shop Team',
    ownerUserId: params.ownerUserId,
    ownerEmail: params.ownerEmail,
    seatLimit: 15,
    stripeSessionId: null,
    expiresAt: nowMs + TEAM15_DURATION_MS,
    nowMs,
  });

  return {
    team: {
      id: team.id,
      name: team.name,
      role: 'owner',
      seatLimit: team.seatLimit,
      seatsUsed: team.seatsUsed,
      expiresAt: team.expiresAt,
    },
    initialCode,
  };
}
