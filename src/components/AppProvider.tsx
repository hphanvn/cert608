'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { recordExamSubmission, recordSessionAttempt } from '@/lib/examEngine';
import {
  clearCachedProBank,
  fetchFreeBankClient,
  fetchProBankClient,
  getCachedProBank,
} from '@/lib/questionRepository.client';
import {
  clearPersistedState,
  createEmptyState,
  exportBackupJson,
  importBackupJson,
  loadPersistedState,
  savePersistedState,
} from '@/lib/storage';
import { mergeStudyStates } from '@/lib/syncMerge';
import { webStripeBillingProvider } from '@/lib/billing/webStripeProvider';
import {
  clearStoredAttributionRef,
  isClassmateReferralCode,
  loadStoredAttributionRef,
  saveStoredAttributionRef,
} from '@/lib/referrals';
import { extractAttributionRef } from '@/lib/seo';
import type {
  ActiveExamDraft,
  AttemptRecord,
  AuthUser,
  BankCounts,
  DrillStats,
  Entitlement,
  ExamResult,
  Locale,
  MyReferralSummary,
  PersistedStateV2,
  Question,
  QuestionTranslation,
  ReferralValidationResult,
  StudyGoal,
  TeamSummary,
} from '@/types/exam';

type ThemeMode = 'light' | 'dark';
type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

interface AppContextValue {
  hydrated: boolean;
  questions: Question[];
  translationsEs: Record<string, QuestionTranslation>;
  questionsById: Record<string, Question>;
  bankCounts: BankCounts;
  entitlement: Entitlement;
  state: PersistedStateV2;
  locale: Locale;
  recoveredFromCorruption: boolean;
  paywallOpen: boolean;
  restoreOpen: boolean;
  accountOpen: boolean;
  theme: ThemeMode;
  authUser: AuthUser | null;
  authTeams: TeamSummary[];
  syncStatus: SyncStatus;
  activeReferral: ReferralValidationResult | null;
  myReferral: MyReferralSummary | null;
  openPaywall: () => void;
  closePaywall: () => void;
  openRestore: () => void;
  closeRestore: () => void;
  openAccount: () => void;
  closeAccount: () => void;
  toggleTheme: () => void;
  setLocale: (next: Locale) => void;
  refreshEntitlement: () => Promise<Entitlement>;
  refreshAuthAndSync: () => Promise<void>;
  applyReferralCode: (rawCode: string) => Promise<ReferralValidationResult>;
  clearReferralCode: () => void;
  refreshMyReferral: () => Promise<void>;
  syncNow: () => Promise<void>;
  logout: () => Promise<void>;
  redeemTeamCode: (code: string) => Promise<{ team: TeamSummary; entitlement: Entitlement }>;
  recordAttempt: (record: AttemptRecord) => void;
  toggleBookmark: (questionId: string) => void;
  saveExamDraft: (draft: ActiveExamDraft | null) => void;
  submitExam: (draft: ActiveExamDraft) => ExamResult;
  updateStudyGoal: (patch: Partial<StudyGoal>) => void;
  recordDrillResult: (updater: (prev: DrillStats) => DrillStats) => void;
  dismissOnboarding: () => void;
  dismissBankUpdateNotice: () => void;
  resetAllProgress: () => void;
  exportProgress: () => string;
  importProgress: (rawJson: string) => void;
}

const DEFAULT_COUNTS: BankCounts = {
  core: 10,
  type1: 10,
  type2: 10,
  type3: 10,
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [state, setState] = useState<PersistedStateV2>(() => createEmptyState());
  const [recoveredFromCorruption, setRecoveredFromCorruption] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [translationsEs, setTranslationsEs] = useState<
    Record<string, QuestionTranslation>
  >({});
  const [bankCounts, setBankCounts] = useState<BankCounts>(DEFAULT_COUNTS);
  const [entitlement, setEntitlement] = useState<Entitlement>({ isPro: false });
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authTeams, setAuthTeams] = useState<TeamSummary[]>([]);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [activeReferral, setActiveReferral] =
    useState<ReferralValidationResult | null>(null);
  const [myReferral, setMyReferral] = useState<MyReferralSummary | null>(null);

  const stateRef = useRef(state);
  const lastSyncedDigestRef = useRef<string | null>(null);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const computeSyncDigest = (s: PersistedStateV2) =>
    `${s.attempts.length}:${s.bookmarks.length}:${s.examHistory.length}:${s.studyGoal.updatedAt}:${s.drillStats.updatedAt}:${s.locale}`;

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = state.locale;
    }
  }, [state.locale]);

  const updateState = useCallback(
    (updater: (prev: PersistedStateV2) => PersistedStateV2) => {
      setState((prev) => {
        const next = updater(prev);
        savePersistedState(next);
        stateRef.current = next;
        return next;
      });
    },
    [],
  );

  const hydrateBanksAndEntitlement = useCallback(async (): Promise<Entitlement> => {
    let freeQuestions: Question[] = [];
    let freeEs: Record<string, QuestionTranslation> = {};
    let latestCounts = DEFAULT_COUNTS;

    try {
      const freeData = await fetchFreeBankClient();
      freeQuestions = freeData.questions;
      freeEs = freeData.translationsEs ?? {};
      latestCounts = freeData.bankCounts;
      setQuestions((prev) => (prev.length > freeQuestions.length ? prev : freeQuestions));
      setTranslationsEs((prev) =>
        Object.keys(prev).length > Object.keys(freeEs).length ? prev : freeEs,
      );
      setBankCounts(latestCounts);
    } catch {
      // Offline fallback below may still succeed
    }

    const cachedPro = await getCachedProBank();

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      if (cachedPro && Date.now() <= cachedPro.expiresAt) {
        setQuestions(cachedPro.questions);
        setTranslationsEs(cachedPro.translationsEs ?? {});
        setBankCounts(cachedPro.bankCounts);
        const offlineEnt: Entitlement = {
          isPro: true,
          expiresAt: cachedPro.expiresAt,
        };
        setEntitlement(offlineEnt);
        return offlineEnt;
      }
      setEntitlement({ isPro: false });
      return { isPro: false };
    }

    const ent = await webStripeBillingProvider.getEntitlement();
    setEntitlement(ent);

    if (ent.isPro) {
      try {
        const proData = await fetchProBankClient();
        setQuestions(proData.questions);
        setTranslationsEs(proData.translationsEs ?? {});
        setBankCounts(proData.bankCounts);
      } catch {
        if (cachedPro && Date.now() <= cachedPro.expiresAt) {
          setQuestions(cachedPro.questions);
          setTranslationsEs(cachedPro.translationsEs ?? {});
          setBankCounts(cachedPro.bankCounts);
        }
      }
    } else {
      await clearCachedProBank();
      if (freeQuestions.length > 0) {
        setQuestions(freeQuestions);
        setTranslationsEs(freeEs);
        setBankCounts(latestCounts);
      }
    }

    return ent;
  }, []);

  const syncWithServer = useCallback(async (clientSnapshot: PersistedStateV2) => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    setSyncStatus('syncing');
    try {
      const res = await fetch('/api/v1/sync/progress', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state: clientSnapshot }),
      });
      if (!res.ok) {
        setSyncStatus('error');
        return;
      }
      const data = (await res.json()) as { state?: PersistedStateV2 };
      if (data.state) {
        const merged = mergeStudyStates(data.state, stateRef.current);
        const finalState: PersistedStateV2 = {
          ...merged,
          syncRevision: data.state.syncRevision,
          lastSyncedAt: data.state.lastSyncedAt,
        };
        savePersistedState(finalState);
        stateRef.current = finalState;
        lastSyncedDigestRef.current = computeSyncDigest(finalState);
        setState(finalState);
      } else {
        lastSyncedDigestRef.current = computeSyncDigest(clientSnapshot);
      }
      setSyncStatus('synced');
    } catch {
      setSyncStatus('error');
    }
  }, []);

  const refreshAuthAndSync = useCallback(async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    try {
      const res = await fetch('/api/v1/auth/me', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as {
        authenticated: boolean;
        user: AuthUser | null;
        entitlement?: Entitlement;
        teams?: TeamSummary[];
      };
      setAuthUser(data.user);
      setAuthTeams(data.teams ?? []);
      if (data.authenticated && data.user) {
        await hydrateBanksAndEntitlement();
        await syncWithServer(stateRef.current);
      }
    } catch {
      // Ignore auth check error when offline
    }
  }, [hydrateBanksAndEntitlement, syncWithServer]);

  useEffect(() => {
    let active = true;

    void (async () => {
      await Promise.resolve();
      if (!active) return;

      const loaded = loadPersistedState();
      if (typeof window !== 'undefined' && window.location.search) {
        try {
          const params = new URLSearchParams(window.location.search);
          const langParam = params.get('lang');
          if (
            (langParam === 'es' || langParam === 'en') &&
            loaded.state.locale !== langParam
          ) {
            loaded.state = {
              ...loaded.state,
              locale: langParam,
            };
            savePersistedState(loaded.state);
          }
          const refParam = extractAttributionRef(window.location.search);
          if (refParam) {
            saveStoredAttributionRef(refParam);
          }
        } catch {
          // Ignore malformed query params or storage errors
        }
      }
      stateRef.current = loaded.state;
      setState(loaded.state);
      setRecoveredFromCorruption(loaded.recoveredFromCorruption);

      const isDark = document.documentElement.classList.contains('dark');
      setTheme(isDark ? 'dark' : 'light');

      try {
        await hydrateBanksAndEntitlement();
        await refreshAuthAndSync();
        const storedRef = loadStoredAttributionRef();
        if (storedRef && isClassmateReferralCode(storedRef)) {
          const valRes = await fetch(
            `/api/v1/referrals/validate?code=${encodeURIComponent(storedRef)}`,
            { cache: 'no-store' },
          ).catch(() => null);
          if (valRes?.ok) {
            const valData = (await valRes.json()) as ReferralValidationResult;
            if (active) {
              if (valData.valid) {
                setActiveReferral(valData);
              } else {
                clearStoredAttributionRef();
                setActiveReferral(null);
              }
            }
          }
        }
      } finally {
        if (active) {
          setHydrated(true);
        }
      }
    })();

    const handleFocus = () => {
      void hydrateBanksAndEntitlement();
    };
    window.addEventListener('focus', handleFocus);
    return () => {
      active = false;
      window.removeEventListener('focus', handleFocus);
    };
  }, [hydrateBanksAndEntitlement, refreshAuthAndSync]);

  // Debounced auto-sync whenever study state changes for signed-in users
  useEffect(() => {
    if (!hydrated || !authUser) return;
    const digest = computeSyncDigest(stateRef.current);
    if (lastSyncedDigestRef.current === digest) return;
    const timer = window.setTimeout(() => {
      void syncWithServer(stateRef.current);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [
    hydrated,
    authUser,
    state.attempts.length,
    state.bookmarks.length,
    state.examHistory.length,
    state.studyGoal.updatedAt,
    state.drillStats.updatedAt,
    state.locale,
    syncWithServer,
  ]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      if (next === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      try {
        localStorage.setItem('cert608_theme', next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const setLocale = useCallback(
    (next: Locale) => {
      updateState((prev) => ({
        ...prev,
        locale: next,
        studyGoal: { ...prev.studyGoal, updatedAt: Date.now() },
      }));
    },
    [updateState],
  );

  const recordAttempt = useCallback(
    (record: AttemptRecord) => {
      updateState((prev) => recordSessionAttempt(prev, record));
    },
    [updateState],
  );

  const toggleBookmark = useCallback(
    (questionId: string) => {
      updateState((prev) => {
        const exists = prev.bookmarks.includes(questionId);
        return {
          ...prev,
          bookmarks: exists
            ? prev.bookmarks.filter((id) => id !== questionId)
            : [...prev.bookmarks, questionId],
        };
      });
    },
    [updateState],
  );

  const saveExamDraft = useCallback(
    (draft: ActiveExamDraft | null) => {
      updateState((prev) => ({
        ...prev,
        activeExamDraft: draft,
      }));
    },
    [updateState],
  );

  const questionsById = useMemo(
    () => Object.fromEntries(questions.map((q) => [q.id, q])),
    [questions],
  );

  const submitExam = useCallback(
    (draft: ActiveExamDraft): ExamResult => {
      let submittedResult!: ExamResult;
      updateState((prev) => {
        const { nextState, result } = recordExamSubmission(
          prev,
          draft,
          questionsById,
        );
        submittedResult = result;
        return nextState;
      });
      return submittedResult;
    },
    [questionsById, updateState],
  );

  const updateStudyGoal = useCallback(
    (patch: Partial<StudyGoal>) => {
      updateState((prev) => ({
        ...prev,
        studyGoal: {
          ...prev.studyGoal,
          ...patch,
          updatedAt: Date.now(),
        },
      }));
    },
    [updateState],
  );

  const recordDrillResult = useCallback(
    (updater: (prev: DrillStats) => DrillStats) => {
      updateState((prev) => ({
        ...prev,
        drillStats: {
          ...updater(prev.drillStats),
          updatedAt: Date.now(),
        },
      }));
    },
    [updateState],
  );

  const dismissOnboarding = useCallback(() => {
    updateState((prev) => ({ ...prev, onboardingDismissed: true }));
  }, [updateState]);

  const dismissBankUpdateNotice = useCallback(() => {
    updateState((prev) => ({ ...prev, bankUpdateNoticeDismissed: true }));
  }, [updateState]);

  const resetAllProgress = useCallback(() => {
    const fresh = clearPersistedState();
    stateRef.current = fresh;
    setState(fresh);
  }, []);

  const exportProgress = useCallback(() => exportBackupJson(state), [state]);

  const importProgress = useCallback((rawJson: string) => {
    const imported = importBackupJson(rawJson);
    savePersistedState(imported);
    stateRef.current = imported;
    setState(imported);
  }, []);

  const syncNow = useCallback(async () => {
    if (!authUser) return;
    await syncWithServer(stateRef.current);
  }, [authUser, syncWithServer]);

  const logout = useCallback(async () => {
    await fetch('/api/v1/auth/logout', { method: 'POST' }).catch(() => null);
    await clearCachedProBank();
    setAuthUser(null);
    setAuthTeams([]);
    setMyReferral(null);
    setSyncStatus('idle');
    await hydrateBanksAndEntitlement();
  }, [hydrateBanksAndEntitlement]);

  const redeemTeamCode = useCallback(
    async (code: string) => {
      const res = await fetch('/api/v1/teams/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      const data = (await res.json()) as {
        team?: TeamSummary;
        entitlement?: Entitlement;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.team || !data.entitlement) {
        throw new Error(data.message || data.error || 'Could not redeem code.');
      }
      await refreshAuthAndSync();
      return { team: data.team, entitlement: data.entitlement };
    },
    [refreshAuthAndSync],
  );

  const applyReferralCode = useCallback(
    async (rawCode: string): Promise<ReferralValidationResult> => {
      const trimmed = rawCode.trim().toUpperCase();
      const res = await fetch(
        `/api/v1/referrals/validate?code=${encodeURIComponent(trimmed)}`,
        { cache: 'no-store' },
      );
      if (!res.ok) {
        const fail: ReferralValidationResult = {
          valid: false,
          reason: 'invalid_format',
        };
        return fail;
      }
      const data = (await res.json()) as ReferralValidationResult;
      if (data.valid && data.code) {
        saveStoredAttributionRef(data.code);
        setActiveReferral(data);
      } else {
        setActiveReferral(null);
      }
      return data;
    },
    [],
  );

  const clearReferralCode = useCallback(() => {
    clearStoredAttributionRef();
    setActiveReferral(null);
  }, []);

  const refreshMyReferral = useCallback(async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    try {
      const res = await fetch('/api/v1/referrals/me', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as MyReferralSummary;
      setMyReferral(data);
    } catch {
      // Ignore offline / transient errors
    }
  }, []);

  useEffect(() => {
    if (!hydrated || !entitlement.isPro) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    let active = true;
    void (async () => {
      try {
        const res = await fetch('/api/v1/referrals/me', { cache: 'no-store' });
        if (!res.ok || !active) return;
        const data = (await res.json()) as MyReferralSummary;
        if (active) {
          setMyReferral(data);
        }
      } catch {
        // Ignore offline / transient errors
      }
    })();
    return () => {
      active = false;
    };
  }, [hydrated, entitlement.isPro, entitlement.plan, authUser?.id]);

  const value = useMemo<AppContextValue>(
    () => ({
      hydrated,
      questions,
      translationsEs,
      questionsById,
      bankCounts,
      entitlement,
      state,
      locale: state.locale,
      recoveredFromCorruption,
      paywallOpen,
      restoreOpen,
      accountOpen,
      theme,
      authUser,
      authTeams,
      syncStatus,
      activeReferral,
      myReferral: entitlement.isPro ? myReferral : null,
      openPaywall: () => setPaywallOpen(true),
      closePaywall: () => setPaywallOpen(false),
      openRestore: () => setRestoreOpen(true),
      closeRestore: () => setRestoreOpen(false),
      openAccount: () => setAccountOpen(true),
      closeAccount: () => setAccountOpen(false),
      toggleTheme,
      setLocale,
      refreshEntitlement: hydrateBanksAndEntitlement,
      refreshAuthAndSync,
      applyReferralCode,
      clearReferralCode,
      refreshMyReferral,
      syncNow,
      logout,
      redeemTeamCode,
      recordAttempt,
      toggleBookmark,
      saveExamDraft,
      submitExam,
      updateStudyGoal,
      recordDrillResult,
      dismissOnboarding,
      dismissBankUpdateNotice,
      resetAllProgress,
      exportProgress,
      importProgress,
    }),
    [
      accountOpen,
      activeReferral,
      applyReferralCode,
      authTeams,
      authUser,
      bankCounts,
      clearReferralCode,
      dismissBankUpdateNotice,
      dismissOnboarding,
      entitlement,
      exportProgress,
      hydrateBanksAndEntitlement,
      hydrated,
      importProgress,
      logout,
      myReferral,
      paywallOpen,
      questions,
      questionsById,
      recordAttempt,
      recordDrillResult,
      recoveredFromCorruption,
      redeemTeamCode,
      refreshAuthAndSync,
      refreshMyReferral,
      resetAllProgress,
      restoreOpen,
      saveExamDraft,
      setLocale,
      state,
      submitExam,
      syncNow,
      syncStatus,
      theme,
      toggleBookmark,
      toggleTheme,
      translationsEs,
      updateStudyGoal,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
