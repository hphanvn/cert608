import { describe, expect, it } from 'vitest';
import {
  CORRUPT_BACKUP_KEY,
  createEmptyState,
  exportBackupJson,
  importBackupJson,
  loadPersistedState,
  STORAGE_KEY,
} from '@/lib/storage';

function makeMemoryStorage(initial: Record<string, string> = {}): Storage {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return [...store.keys()][index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('storage persistence & backup sanitization', () => {
  it('recovers from corrupt JSON by resetting to fresh state and backing up corrupt payload', () => {
    const storage = makeMemoryStorage({
      [STORAGE_KEY]: '{not valid json!!!',
    });

    const loaded = loadPersistedState(storage);
    expect(loaded.recoveredFromCorruption).toBe(true);
    expect(loaded.state).toEqual(createEmptyState());
    expect(storage.getItem(CORRUPT_BACKUP_KEY)).toBe('{not valid json!!!');
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('strips entitlement or unauthorized fields when importing JSON backup', () => {
    const valid = createEmptyState();
    const rawWithForgedEntitlement = JSON.stringify({
      ...valid,
      bookmarks: ['core-001', 'core-001'],
      isPro: true,
      entitlement: { isPro: true, plan: 'pass90' },
    });

    const imported = importBackupJson(rawWithForgedEntitlement);
    expect(imported.bookmarks).toEqual(['core-001']);
    expect('isPro' in imported).toBe(false);
    expect('entitlement' in imported).toBe(false);

    const exported = exportBackupJson(imported);
    expect(exported).not.toContain('entitlement');
    expect(exported).not.toContain('isPro');
  });

  it('migrates legacy V1 state cleanly into V2 without corruption notice', () => {
    const legacyV1 = {
      version: 1,
      attempts: [
        {
          questionId: 'core-001',
          section: 'core',
          correct: true,
          sessionId: 's1',
          mode: 'study',
          ts: 12345,
        },
      ],
      mistakes: {},
      bookmarks: ['core-002'],
      activeExamDraft: null,
      examHistory: [],
      onboardingDismissed: true,
      bankUpdateNoticeDismissed: true,
    };

    const storage = makeMemoryStorage({
      [STORAGE_KEY]: JSON.stringify(legacyV1),
    });
    const loaded = loadPersistedState(storage);
    expect(loaded.recoveredFromCorruption).toBe(false);
    expect(loaded.state.version).toBe(2);
    expect(loaded.state.locale).toBe('en');
    expect(loaded.state.studyGoal.preset).toBe('universal');
    expect(loaded.state.attempts).toHaveLength(1);
    expect(loaded.state.bookmarks).toEqual(['core-002']);
  });
});
