export type ExamSection = 'core' | 'type1' | 'type2' | 'type3';
export type OptionId = 'A' | 'B' | 'C' | 'D';
export type QuestionDifficulty = 'foundational' | 'exam' | 'tricky';
export type ExamScope = 'exam' | 'field';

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

export type StudyMode = 'study' | 'diagnostic' | 'section' | 'universal' | 'mistakes';
export type ExamMode = 'diagnostic' | 'section' | 'universal';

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

export type EntitlementPlan = 'pass90' | 'weekly' | 'dev';

export interface Entitlement {
  isPro: boolean;
  plan?: EntitlementPlan;
  expiresAt?: number;
}

export interface SignedEntitlementPayload {
  typ: 'ent';
  v: 1;
  isPro: true;
  plan: EntitlementPlan;
  expiresAt: number;
  stripeCustomerId?: string;
  subscriptionId?: string;
  checkedAt: number;
  exp: number;
}

export interface SignedOtpPayload {
  typ: 'otp';
  v: 1;
  email: string;
  exp: number;
  nonce: string;
  codeHash: string;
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

export type BankCounts = Record<ExamSection, number>;

export interface FreeBankResponse {
  questions: Question[];
  bankCounts: BankCounts;
}

export interface ProBankResponse {
  questions: Question[];
  bankCounts: BankCounts;
  expiresAt: number;
}
