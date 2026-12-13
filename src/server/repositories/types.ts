import type { FunnelEventName } from '@/lib/analytics/events';
import type {
  AuthUser,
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

export interface StoredUser extends AuthUser {
  createdAt: number;
  updatedAt: number;
}

export interface StoredSession {
  id: string;
  userId: string;
  tokenHash: string;
  clientType: string;
  deviceLabel: string | null;
  expiresAt: number;
  revokedAt: number | null;
  lastSeenAt: number;
}

export interface StoredOtpChallenge {
  id: string;
  email: string;
  purpose: 'login' | 'restore';
  nonce: string;
  codeHash: string;
  attemptsCount: number;
  expiresAt: number;
  consumedAt: number | null;
}

export interface StoredEntitlement {
  id: string;
  userId: string | null;
  email: string | null;
  plan: EntitlementPlan;
  provider: EntitlementProviderKind;
  externalId: string;
  stripeCustomerId: string | null;
  subscriptionId: string | null;
  teamId: string | null;
  startsAt: number;
  expiresAt: number;
  revokedAt: number | null;
  revokeReason: string | null;
}

export interface StoredTeam {
  id: string;
  name: string;
  ownerUserId: string | null;
  ownerEmail: string;
  plan: 'team15';
  seatLimit: number;
  seatsUsed: number;
  stripeSessionId: string | null;
  expiresAt: number;
  revokedAt: number | null;
  createdAt: number;
}

export interface StoredTeamMember {
  id: string;
  teamId: string;
  userId: string;
  role: 'owner' | 'manager' | 'member';
  seatCodeId: string | null;
  joinedAt: number;
  revokedAt: number | null;
}

export interface StoredProgressSnapshot {
  userId: string;
  state: PersistedStateV2;
  revision: number;
  updatedAt: number;
}

export interface TeamMemberWithUser extends StoredTeamMember {
  email: string;
  displayName: string | null;
  snapshot: PersistedStateV2 | null;
}

export interface RedeemSeatResult {
  team: StoredTeam;
  member: StoredTeamMember;
  entitlement: StoredEntitlement;
}

export type FunnelCounts = Record<FunnelEventName, number>;

export interface PlanPurchaseBreakdown {
  cram14: number;
  pass90: number;
  team15: number;
  weekly: number;
  total: number;
}

export interface StoredReferralCode {
  id: string;
  code: string;
  ownerUserId: string | null;
  ownerEmail: string;
  ownerStripeCustomerId: string | null;
  sourceStripeSessionId: string;
  sourcePaymentIntentId: string | null;
  sourcePlan: ReferralSourcePlan;
  friendDiscountCents: number;
  referrerRewardCents: number;
  maxRedemptions: number;
  redemptionsCount: number;
  refundedCentsTotal: number;
  revokedAt: number | null;
  createdAt: number;
}

export interface StoredReferralRedemption {
  id: string;
  referralCodeId: string;
  code: string;
  referredUserId: string | null;
  referredEmail: string;
  referredStripeCustomerId: string | null;
  referredStripeSessionId: string;
  referredPlan: 'pass90';
  discountCents: number;
  rewardCents: number;
  rewardStatus: ReferralRewardStatus;
  stripeRefundId: string | null;
  failureReason: string | null;
  createdAt: number;
  refundedAt: number | null;
}

export type ClaimReferralRedemptionResult =
  | {
      status: 'claimed';
      referralCode: StoredReferralCode;
      redemption: StoredReferralRedemption;
    }
  | {
      status: 'duplicate';
      referralCode: StoredReferralCode;
      redemption: StoredReferralRedemption;
    }
  | {
      status: 'rejected';
      reason:
        | 'not_found'
        | 'revoked'
        | 'exhausted'
        | 'self_referral'
        | 'already_redeemed';
    };

export interface DailyReportSnapshot {
  reportDay: string;
  funnel: {
    yesterday: FunnelCounts;
    last7Days: FunnelCounts;
    allTime: FunnelCounts;
  };
  purchases: {
    yesterday: PlanPurchaseBreakdown;
    last7Days: PlanPurchaseBreakdown;
    allTime: PlanPurchaseBreakdown;
  };
  activePaidUsers: number;
  users: {
    yesterday: number;
    last7Days: number;
    total: number;
  };
  teams: {
    yesterday: number;
    total: number;
    seatsUsed: number;
  };
  reports: {
    yesterday: number;
    total: number;
  };
  referrals: {
    activeCodes: number;
    conversionsYesterday: number;
    conversions7d: number;
    conversionsTotal: number;
    refundedCentsTotal: number;
  };
}

export interface StoredAdminReportSubscription {
  reportKey: string;
  recipientEmail: string;
  unsubscribedAt: number | null;
  lastSentDay: string | null;
  updatedAt: number;
}

export interface BackendStore {
  readonly kind: 'postgres' | 'memory';
  ping(): Promise<boolean>;

  // Users & Sessions
  upsertUserByEmail(
    email: string,
    defaults?: { displayName?: string | null; preferredLocale?: Locale },
  ): Promise<StoredUser>;
  getUserById(userId: string): Promise<StoredUser | null>;
  getUserByEmail(email: string): Promise<StoredUser | null>;
  updateUserProfile(
    userId: string,
    patch: { displayName?: string | null; preferredLocale?: Locale },
  ): Promise<StoredUser | null>;

  createSession(input: {
    userId: string;
    tokenHash: string;
    clientType: string;
    deviceLabel: string | null;
    expiresAt: number;
    nowMs: number;
  }): Promise<StoredSession>;
  getActiveSessionWithUser(
    tokenHash: string,
    nowMs: number,
  ): Promise<{ session: StoredSession; user: StoredUser } | null>;
  touchSession(sessionId: string, nowMs: number): Promise<void>;
  revokeSessionByTokenHash(tokenHash: string, nowMs: number): Promise<void>;

  // OTP Challenges
  createOtpChallenge(input: {
    email: string;
    purpose: 'login' | 'restore';
    nonce: string;
    codeHash: string;
    expiresAt: number;
  }): Promise<StoredOtpChallenge>;
  getOtpChallengeByNonce(nonce: string): Promise<StoredOtpChallenge | null>;
  incrementOtpAttempts(nonce: string): Promise<number>;
  consumeOtpChallenge(nonce: string, nowMs: number): Promise<boolean>;

  // Entitlements
  upsertEntitlement(input: {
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
  }): Promise<StoredEntitlement>;
  linkEmailEntitlementsToUser(email: string, userId: string): Promise<number>;
  getActiveEntitlementsForUser(
    userId: string,
    nowMs: number,
  ): Promise<StoredEntitlement[]>;
  getActiveEntitlementsForEmail(
    email: string,
    nowMs: number,
  ): Promise<StoredEntitlement[]>;
  getEntitlementByExternalId(
    provider: EntitlementProviderKind,
    externalId: string,
  ): Promise<StoredEntitlement | null>;
  revokeEntitlementsByExternalOrSub(input: {
    externalId?: string;
    subscriptionId?: string;
    reason: string;
    nowMs: number;
  }): Promise<number>;

  // Progress Sync
  getProgressSnapshot(userId: string): Promise<StoredProgressSnapshot | null>;
  saveProgressSnapshot(
    userId: string,
    state: PersistedStateV2,
    revision: number,
    nowMs: number,
  ): Promise<StoredProgressSnapshot>;

  // Teams & Seat Codes
  createTeamWithOwner(input: {
    name: string;
    ownerUserId: string | null;
    ownerEmail: string;
    seatLimit: number;
    stripeSessionId: string | null;
    expiresAt: number;
    nowMs: number;
  }): Promise<{ team: StoredTeam; initialCode: TeamSeatCode }>;
  getTeamById(teamId: string): Promise<StoredTeam | null>;
  getTeamByStripeSessionId(stripeSessionId: string): Promise<StoredTeam | null>;
  listTeamsForUser(userId: string): Promise<TeamSummary[]>;
  getTeamMembership(
    teamId: string,
    userId: string,
  ): Promise<StoredTeamMember | null>;
  listTeamMembersWithSnapshots(teamId: string): Promise<TeamMemberWithUser[]>;
  listTeamSeatCodes(teamId: string): Promise<TeamSeatCode[]>;
  createTeamSeatCode(input: {
    teamId: string;
    code: string;
    cohortLabel: string | null;
    maxUses: number;
    expiresAt: number;
    nowMs: number;
  }): Promise<TeamSeatCode>;
  revokeTeamSeatCode(
    teamId: string,
    codeId: string,
    nowMs: number,
  ): Promise<boolean>;
  redeemSeatCodeTx(input: {
    code: string;
    userId: string;
    userEmail: string;
    nowMs: number;
  }): Promise<RedeemSeatResult>;
  revokeTeamMemberTx(input: {
    teamId: string;
    memberId: string;
    nowMs: number;
  }): Promise<boolean>;
  revokeTeamByStripeSessionId(
    stripeSessionId: string,
    reason: string,
    nowMs: number,
  ): Promise<boolean>;

  // Readiness Reports
  createReadinessReport(input: {
    reportCode: string;
    userId: string | null;
    candidateName: string;
    source: 'verified_account' | 'device_snapshot';
    summary: ReadinessSummary;
    nowMs: number;
  }): Promise<ReadinessReportRecord>;
  getReadinessReportByCode(
    reportCode: string,
  ): Promise<ReadinessReportRecord | null>;
  listReadinessReportsForUser(userId: string): Promise<ReadinessReportRecord[]>;

  // Webhook idempotency
  recordWebhookEventOnce(input: {
    provider: string;
    externalEventId: string;
    eventType: string;
    nowMs: number;
  }): Promise<boolean>;

  // Funnel analytics & daily digest reports
  incrementFunnelMetric(
    event: FunnelEventName,
    day: string,
    nowMs: number,
  ): Promise<void>;
  getDailyReportSnapshot(params: {
    reportDay: string;
    last7DaysStart: string;
    reportDayStartMs: number;
    reportDayEndMs: number;
    last7DaysStartMs: number;
    nowMs: number;
  }): Promise<DailyReportSnapshot>;
  getAdminReportSubscription(
    reportKey: string,
  ): Promise<StoredAdminReportSubscription | null>;
  upsertAdminReportSubscription(input: {
    reportKey: string;
    recipientEmail: string;
    unsubscribedAt: number | null;
    lastSentDay?: string | null;
    nowMs: number;
  }): Promise<StoredAdminReportSubscription>;

  // Classmate Referrals
  getOrCreateReferralCodeForSession(input: {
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
  }): Promise<StoredReferralCode>;
  getReferralCodeByCode(code: string): Promise<StoredReferralCode | null>;
  getLatestActiveReferralCodeForOwner(input: {
    userId?: string | null;
    email?: string | null;
    sourceStripeSessionId?: string | null;
  }): Promise<StoredReferralCode | null>;
  listReferralRedemptionsForCode(
    referralCodeId: string,
  ): Promise<StoredReferralRedemption[]>;
  hasBuyerRedeemedReferral(input: {
    email?: string | null;
    userId?: string | null;
    stripeCustomerId?: string | null;
  }): Promise<boolean>;
  claimReferralRedemptionTx(input: {
    code: string;
    referredUserId: string | null;
    referredEmail: string;
    referredStripeCustomerId: string | null;
    referredStripeSessionId: string;
    referredPlan: 'pass90';
    nowMs: number;
  }): Promise<ClaimReferralRedemptionResult>;
  markReferralRedemptionRefunded(input: {
    redemptionId: string;
    stripeRefundId: string;
    rewardCents: number;
    nowMs: number;
  }): Promise<{ transitioned: boolean; refundedCentsTotal: number }>;
  markReferralRedemptionStatus(input: {
    redemptionId: string;
    status: ReferralRewardStatus;
    failureReason?: string | null;
  }): Promise<void>;
  revokeReferralCodeBySourceSession(
    sourceStripeSessionId: string,
    nowMs: number,
  ): Promise<boolean>;
}
