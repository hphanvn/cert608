export type ExamSection = 'core' | 'type1' | 'type2' | 'type3';
export type OptionId = 'A' | 'B' | 'C' | 'D';
export type QuestionDifficulty = 'foundational' | 'exam' | 'tricky';
export type ExamScope = 'exam' | 'field';
export type Locale = 'en' | 'es';

export interface QuestionOption {
  id: OptionId;
  text: string;
  rationale: string;
}

export interface Question {
  id: string;
  section: ExamSection;
  topic: string;
  difficulty: QuestionDifficulty;
  examScope: ExamScope;
  isA2LOrNewRule: boolean;
  isFreePreview: boolean;
  stem: string;
  options: [QuestionOption, QuestionOption, QuestionOption, QuestionOption];
  correctOptionId: OptionId;
  explanation: string;
  sourceCitation: string;
  sourceUrl: string;
  lastVerifiedDate: string;
}

export interface QuestionOptionTranslation {
  text: string;
  rationale: string;
}

export interface QuestionTranslation {
  topic: string;
  stem: string;
  explanation: string;
  options: Record<OptionId, QuestionOptionTranslation>;
}

export type StudyMode = 'study' | 'diagnostic' | 'section' | 'custom' | 'universal' | 'mistakes';
export type ExamMode = 'diagnostic' | 'section' | 'custom' | 'universal';

export interface AttemptRecord {
  questionId: string;
  section: ExamSection;
  correct: boolean;
  sessionId: string;
  mode: StudyMode;
  ts: number;
}

export interface MistakeItem {
  questionId: string;
  wrongCount: number;
  consecutiveCorrectSessions: number;
  lastWrongSessionId: string | null;
  lastCorrectSessionId: string | null;
  updatedAt: number;
}

export type MistakesState = Record<string, MistakeItem>;

export interface ActiveExamDraft {
  sessionId: string;
  mode: ExamMode;
  sections: ExamSection[];
  questionIds: string[];
  optionOrder: Record<string, OptionId[]>;
  answers: Record<string, OptionId>;
  flagged: string[];
  startedAt: number;
  durationSec: number | null;
  currentIndex: number;
}

export interface SectionGrade {
  section: ExamSection;
  total: number;
  correct: number;
  passMark: number;
  passed: boolean;
  targetPoolSize: number;
}

export interface TopicAccuracy {
  topic: string;
  correct: number;
  total: number;
}

export interface ExamResult {
  sessionId: string;
  mode: ExamMode;
  completedAt: number;
  passed: boolean;
  sectionGrades: SectionGrade[];
  earnedCertifications: string[];
  topicBreakdown: TopicAccuracy[];
  missedQuestionIds: string[];
  answers: Record<string, OptionId>;
  optionOrder: Record<string, OptionId[]>;
}

export type EntitlementPlan = 'cram14' | 'pass90' | 'team15' | 'weekly' | 'dev';
export type EntitlementProviderKind =
  | 'stripe'
  | 'apple_iap'
  | 'google_play'
  | 'team_seat'
  | 'dev';

export interface Entitlement {
  isPro: boolean;
  plan?: EntitlementPlan;
  expiresAt?: number;
  provider?: EntitlementProviderKind;
  teamId?: string;
  teamName?: string;
}

export interface SignedEntitlementPayload {
  typ: 'ent';
  v: 1;
  isPro: true;
  plan: EntitlementPlan;
  expiresAt: number;
  provider?: EntitlementProviderKind;
  externalId?: string;
  userId?: string;
  teamId?: string;
  stripeCustomerId?: string;
  subscriptionId?: string;
  checkedAt: number;
  exp: number;
}

export interface SignedOtpPayload {
  typ: 'otp';
  v: 1;
  email: string;
  purpose?: 'login' | 'restore';
  exp: number;
  nonce: string;
  codeHash: string;
}

export type StudyGoalPreset =
  | 'universal'
  | 'core_type1'
  | 'core_type2'
  | 'core_type3'
  | 'custom';

export interface StudyGoal {
  preset: StudyGoalPreset;
  targetSections: ExamSection[];
  examDateIso: string | null;
  updatedAt: number;
}

export interface DrillStats {
  table1BestScore: number;
  table1BestStreak: number;
  table1TotalCorrect: number;
  ptChallengesSolved: string[];
  mythsCompleted: string[];
  updatedAt: number;
}

export interface PersistedStateV1 {
  version: 1;
  attempts: AttemptRecord[];
  mistakes: MistakesState;
  bookmarks: string[];
  activeExamDraft: ActiveExamDraft | null;
  examHistory: ExamResult[];
  onboardingDismissed: boolean;
  bankUpdateNoticeDismissed: boolean;
}

export interface PersistedStateV2 {
  version: 2;
  attempts: AttemptRecord[];
  mistakes: MistakesState;
  bookmarks: string[];
  activeExamDraft: ActiveExamDraft | null;
  examHistory: ExamResult[];
  onboardingDismissed: boolean;
  bankUpdateNoticeDismissed: boolean;
  locale: Locale;
  studyGoal: StudyGoal;
  drillStats: DrillStats;
  syncRevision: number;
  lastSyncedAt: number | null;
}

export type BankCounts = Record<ExamSection, number>;

export interface FreeBankResponse {
  questions: Question[];
  translationsEs: Record<string, QuestionTranslation>;
  bankCounts: BankCounts;
}

export interface ProBankResponse {
  questions: Question[];
  translationsEs: Record<string, QuestionTranslation>;
  bankCounts: BankCounts;
  expiresAt: number;
}

export interface AuthUser {
  id: string;
  email: string;
  displayName: string | null;
  preferredLocale: Locale;
}

export interface TeamSeatCode {
  id: string;
  code: string;
  cohortLabel: string | null;
  maxUses: number;
  usesCount: number;
  expiresAt: number;
  revokedAt: number | null;
  createdAt: number;
}

export interface TeamSummary {
  id: string;
  name: string;
  role: 'owner' | 'manager' | 'member';
  seatLimit: number;
  seatsUsed: number;
  expiresAt: number;
}

export interface TeamMemberReadiness {
  memberId: string;
  userId: string;
  email: string;
  displayName: string | null;
  role: 'owner' | 'manager' | 'member';
  joinedAt: number;
  overallReadiness: number;
  bySection: Record<ExamSection, number>;
  totalAttempts: number;
  lastActiveAt: number | null;
}

export interface ReadinessSummary {
  overall: number;
  bySection: Record<ExamSection, number>;
  weakestSection: ExamSection;
  totalAttempts: number;
  uniqueAnsweredBySection: Record<ExamSection, number>;
  recentMockScores: Array<{
    sessionId: string;
    mode: ExamMode;
    completedAt: number;
    passed: boolean;
    earnedCertifications: string[];
  }>;
}

export interface ReadinessReportRecord {
  reportCode: string;
  candidateName: string;
  source: 'verified_account' | 'device_snapshot';
  summary: ReadinessSummary;
  createdAt: number;
}

export interface SignedReportUnsubPayload {
  typ: 'report_unsub';
  v: 1;
  email: string;
  action: 'unsubscribe' | 'resubscribe';
  exp: number;
}

export type ReferralSourcePlan = 'pass90' | 'cram14';
export type ReferralRewardStatus =
  | 'pending'
  | 'refunded'
  | 'skipped_no_payment_intent'
  | 'failed';

export interface ReferralValidationResult {
  valid: boolean;
  code?: string;
  reason?:
    | 'invalid_format'
    | 'not_found'
    | 'exhausted'
    | 'revoked'
    | 'self_referral'
    | 'already_redeemed';
  discountCents?: number;
  eligiblePlan?: 'pass90';
  remainingUses?: number;
}

export interface ReferralRedemptionPublic {
  id: string;
  maskedEmail: string;
  referredPlan: 'pass90';
  rewardCents: number;
  rewardStatus: ReferralRewardStatus;
  createdAt: number;
  refundedAt: number | null;
}

export interface MyReferralSummary {
  eligible: boolean;
  reason?: 'no_active_pass' | 'ineligible_plan' | 'dev_preview';
  code?: string;
  shareUrl?: string;
  sourcePlan?: ReferralSourcePlan;
  friendDiscountCents?: number;
  referrerRewardCents?: number;
  maxRedemptions?: number;
  redemptionsCount?: number;
  remainingUses?: number;
  refundedCentsTotal?: number;
  maxCashbackCents?: number;
  redemptions?: ReferralRedemptionPublic[];
}
