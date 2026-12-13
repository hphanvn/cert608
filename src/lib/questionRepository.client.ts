import { del, get, set } from 'idb-keyval';
import type {
  BankCounts,
  ExamScope,
  ExamSection,
  FreeBankResponse,
  ProBankResponse,
  Question,
  QuestionTranslation,
} from '@/types/exam';

const PRO_BANK_IDB_KEY = 'cert608_pro_bank_v2';

interface CachedProBank {
  questions: Question[];
  translationsEs: Record<string, QuestionTranslation>;
  bankCounts: BankCounts;
  expiresAt: number;
}

export async function fetchFreeBankClient(): Promise<FreeBankResponse> {
  const res = await fetch('/data/free-bank.json');
  if (!res.ok) {
    throw new Error('Failed to load free question bank.');
  }
  return (await res.json()) as FreeBankResponse;
}

export async function fetchProBankClient(): Promise<ProBankResponse> {
  const res = await fetch('/api/questions/pro', { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Pro bank unavailable (${res.status})`);
  }
  const data = (await res.json()) as ProBankResponse;
  await saveCachedProBank({
    questions: data.questions,
    translationsEs: data.translationsEs ?? {},
    bankCounts: data.bankCounts,
    expiresAt: data.expiresAt,
  });
  return data;
}

export async function getCachedProBank(
  nowMs: number = Date.now(),
): Promise<CachedProBank | null> {
  if (typeof window === 'undefined') return null;
  try {
    const cached = await get<CachedProBank>(PRO_BANK_IDB_KEY);
    if (!cached) return null;
    if (nowMs > cached.expiresAt) {
      await clearCachedProBank();
      return null;
    }
    return cached;
  } catch {
    return null;
  }
}

export async function saveCachedProBank(data: CachedProBank): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    await set(PRO_BANK_IDB_KEY, data);
  } catch {
    // Ignore IndexedDB quota/private-mode restrictions.
  }
}

export async function clearCachedProBank(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    await del(PRO_BANK_IDB_KEY);
  } catch {
    // Ignore IndexedDB errors.
  }
}

export interface QuestionFilterOptions {
  section?: ExamSection | 'all';
  onlyA2LOrNew?: boolean;
  examScope?: ExamScope | 'all';
  onlyBookmarkedIds?: readonly string[];
}

export function filterQuestionsClient(
  questions: readonly Question[],
  options: QuestionFilterOptions,
): Question[] {
  const bookmarkSet = options.onlyBookmarkedIds
    ? new Set(options.onlyBookmarkedIds)
    : null;

  return questions.filter((q) => {
    if (options.section && options.section !== 'all' && q.section !== options.section) {
      return false;
    }
    if (options.onlyA2LOrNew && !q.isA2LOrNewRule) {
      return false;
    }
    if (options.examScope && options.examScope !== 'all' && q.examScope !== options.examScope) {
      return false;
    }
    if (bookmarkSet && !bookmarkSet.has(q.id)) {
      return false;
    }
    return true;
  });
}
