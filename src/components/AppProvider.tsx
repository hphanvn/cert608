'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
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
import { webStripeBillingProvider } from '@/lib/billing/webStripeProvider';
import type {
  ActiveExamDraft,
  AttemptRecord,
  BankCounts,
  Entitlement,
  ExamResult,
  PersistedStateV1,
  Question,
} from '@/types/exam';

type ThemeMode = 'light' | 'dark';

interface AppContextValue {
  hydrated: boolean;
  questions: Question[];
  questionsById: Record<string, Question>;
  bankCounts: BankCounts;
  entitlement: Entitlement;
  state: PersistedStateV1;
  recoveredFromCorruption: boolean;
  paywallOpen: boolean;
  restoreOpen: boolean;
  theme: ThemeMode;
  openPaywall: () => void;
  closePaywall: () => void;
  openRestore: () => void;
  closeRestore: () => void;
  toggleTheme: () => void;
  refreshEntitlement: () => Promise<Entitlement>;
  recordAttempt: (record: AttemptRecord) => void;
  toggleBookmark: (questionId: string) => void;
  saveExamDraft: (draft: ActiveExamDraft | null) => void;
  submitExam: (draft: ActiveExamDraft) => ExamResult;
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
  const [state, setState] = useState<PersistedStateV1>(() => createEmptyState());
  const [recoveredFromCorruption, setRecoveredFromCorruption] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [bankCounts, setBankCounts] = useState<BankCounts>(DEFAULT_COUNTS);
  const [entitlement, setEntitlement] = useState<Entitlement>({ isPro: false });
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>('light');

  const updateState = useCallback(
    (updater: (prev: PersistedStateV1) => PersistedStateV1) => {
      setState((prev) => {
        const next = updater(prev);
        savePersistedState(next);
        return next;
      });
    },
    [],
  );

  const hydrateBanksAndEntitlement = useCallback(async (): Promise<Entitlement> => {
    let freeQuestions: Question[] = [];
    let latestCounts = DEFAULT_COUNTS;

    try {
      const freeData = await fetchFreeBankClient();
      freeQuestions = freeData.questions;
      latestCounts = freeData.bankCounts;
      setQuestions((prev) => (prev.length > freeQuestions.length ? prev : freeQuestions));
      setBankCounts(latestCounts);
    } catch {
      // Offline fallback below may still succeed
    }

    const cachedPro = await getCachedProBank();

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      if (cachedPro && Date.now() <= cachedPro.expiresAt) {
        setQuestions(cachedPro.questions);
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
        setBankCounts(proData.bankCounts);
      } catch {
        if (cachedPro && Date.now() <= cachedPro.expiresAt) {
          setQuestions(cachedPro.questions);
          setBankCounts(cachedPro.bankCounts);
        }
      }
    } else {
      await clearCachedProBank();
      if (freeQuestions.length > 0) {
        setQuestions(freeQuestions);
        setBankCounts(latestCounts);
      }
    }

    return ent;
  }, []);

  useEffect(() => {
    let active = true;

    void (async () => {
      await Promise.resolve();
      if (!active) return;

      const loaded = loadPersistedState();
      setState(loaded.state);
      setRecoveredFromCorruption(loaded.recoveredFromCorruption);

      const isDark = document.documentElement.classList.contains('dark');
      setTheme(isDark ? 'dark' : 'light');

      try {
        await hydrateBanksAndEntitlement();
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
  }, [hydrateBanksAndEntitlement]);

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

  const dismissOnboarding = useCallback(() => {
    updateState((prev) => ({ ...prev, onboardingDismissed: true }));
  }, [updateState]);

  const dismissBankUpdateNotice = useCallback(() => {
    updateState((prev) => ({ ...prev, bankUpdateNoticeDismissed: true }));
  }, [updateState]);

  const resetAllProgress = useCallback(() => {
    const fresh = clearPersistedState();
    setState(fresh);
  }, []);

  const exportProgress = useCallback(() => exportBackupJson(state), [state]);

  const importProgress = useCallback(
    (rawJson: string) => {
      const imported = importBackupJson(rawJson);
      savePersistedState(imported);
      setState(imported);
    },
    [],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      hydrated,
      questions,
      questionsById,
      bankCounts,
      entitlement,
      state,
      recoveredFromCorruption,
      paywallOpen,
      restoreOpen,
      theme,
      openPaywall: () => setPaywallOpen(true),
      closePaywall: () => setPaywallOpen(false),
      openRestore: () => setRestoreOpen(true),
      closeRestore: () => setRestoreOpen(false),
      toggleTheme,
      refreshEntitlement: hydrateBanksAndEntitlement,
      recordAttempt,
      toggleBookmark,
      saveExamDraft,
      submitExam,
      dismissOnboarding,
      dismissBankUpdateNotice,
      resetAllProgress,
      exportProgress,
      importProgress,
    }),
    [
      bankCounts,
      dismissBankUpdateNotice,
      dismissOnboarding,
      entitlement,
      exportProgress,
      hydrateBanksAndEntitlement,
      hydrated,
      importProgress,
      paywallOpen,
      questions,
      questionsById,
      recordAttempt,
      recoveredFromCorruption,
      resetAllProgress,
      restoreOpen,
      saveExamDraft,
      state,
      submitExam,
      theme,
      toggleBookmark,
      toggleTheme,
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
