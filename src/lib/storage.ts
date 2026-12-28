import { openDB, type IDBPDatabase } from 'idb';
import type { PersistedState } from '../types/archdeck';

const DB_NAME = 'archdeck-db';
const DB_VERSION = 1;
const STORE_STATE = 'app_state';
const STATE_KEY = 'singleton';
const LS_MIRROR_KEY = 'archdeck_state_mirror_v1';
const THEME_KEY = 'archdeck_theme';

export function defaultPersistedState(): PersistedState {
  let theme: 'dark' | 'light' = 'dark';
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') theme = saved;
  } catch {
    // ignore storage errors
  }
  return {
    version: 1,
    settings: {
      theme,
      dailyGoal: 7,
      focusLevel: 'layman',
      baselineTrack: 'layman',
      onboardingCompleted: false,
      fontScale: 'normal',
      showInterviewTab: false,
      feedModuleFilter: null,
    },
    topicProgress: {},
    questionReviews: {},
    activityLog: [],
    dailySession: null,
  };
}

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_STATE)) {
          db.createObjectStore(STORE_STATE);
        }
      },
    });
  }
  return dbPromise;
}

export function loadStateSync(): PersistedState {
  try {
    const raw = localStorage.getItem(LS_MIRROR_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      const def = defaultPersistedState();
      const mergedSettings = { ...def.settings, ...(parsed.settings || {}) };
      if (!parsed.settings?.focusLevel) {
        mergedSettings.focusLevel = mergedSettings.baselineTrack || 'layman';
      }
      return {
        ...def,
        ...parsed,
        settings: mergedSettings,
        topicProgress: parsed.topicProgress || {},
        questionReviews: parsed.questionReviews || {},
        activityLog: Array.isArray(parsed.activityLog) ? parsed.activityLog : [],
        dailySession: parsed.dailySession ?? null,
      };
    }
  } catch {
    // ignore corrupt mirror
  }
  return defaultPersistedState();
}

export async function loadStateFromIDB(): Promise<PersistedState | null> {
  try {
    const db = await getDb();
    const val = (await db.get(STORE_STATE, STATE_KEY)) as PersistedState | undefined;
    if (!val) return null;
    const def = defaultPersistedState();
    const mergedSettings = { ...def.settings, ...(val.settings || {}) };
    if (!val.settings?.focusLevel) {
      mergedSettings.focusLevel = mergedSettings.baselineTrack || 'layman';
    }
    return {
      ...def,
      ...val,
      settings: mergedSettings,
      topicProgress: val.topicProgress || {},
      questionReviews: val.questionReviews || {},
      activityLog: Array.isArray(val.activityLog) ? val.activityLog : [],
      dailySession: val.dailySession ?? null,
    };
  } catch {
    return null;
  }
}

export async function persistState(state: PersistedState): Promise<void> {
  // Always keep fast synchronous mirror for zero-spinner boot
  try {
    localStorage.setItem(LS_MIRROR_KEY, JSON.stringify(state));
    localStorage.setItem(THEME_KEY, state.settings.theme);
  } catch {
    // quota fallback handled by IDB
  }
  try {
    const db = await getDb();
    await db.put(STORE_STATE, state, STATE_KEY);
  } catch {
    // ignore IDB unavailable (e.g. private browsing)
  }
}

export function requestPersistentStorage(): void {
  try {
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      void navigator.storage.persist();
    }
  } catch {
    // ignore
  }
}

export function applyThemeToDocument(theme: 'dark' | 'light'): void {
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', theme === 'light' ? '#f8fafc' : '#0f172a');
  }
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}

export function validateImportedBackup(raw: unknown): PersistedState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<PersistedState>;
  if (!obj.settings && !obj.topicProgress && !obj.questionReviews) return null;
  const def = defaultPersistedState();
  return {
    version: 1,
    settings: { ...def.settings, ...(obj.settings || {}), onboardingCompleted: true },
    topicProgress: obj.topicProgress || {},
    questionReviews: obj.questionReviews || {},
    activityLog: Array.isArray(obj.activityLog) ? obj.activityLog : [],
    dailySession: obj.dailySession ?? null,
  };
}
