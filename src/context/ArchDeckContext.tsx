import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type {
  AnswerOutcome,
  AppSettings,
  DeepLens,
  Level,
  PersistedState,
  Question,
  TabId,
  ThemeMode,
  TopicProgress,
  VocabTerm,
} from '../types/archdeck';
import { ALL_TOPICS, QUESTION_MAP, TOPIC_MAP } from '../data/content';
import { getLocalDateKey } from '../lib/consistency';
import {
  applyAnswerToTopicProgress,
  buildDailyDeck,
  createInitialTopicProgress,
  updateQuestionSM2,
} from '../lib/learningEngine';
import {
  applyThemeToDocument,
  defaultPersistedState,
  loadStateFromIDB,
  loadStateSync,
  persistState,
  requestPersistentStorage,
} from '../lib/storage';
import {
  deriveSyncKey,
  loadSyncConfig,
  mergePersistedStates,
  normalizeEndpoint,
  pullFromCloud,
  pushToCloud,
  saveSyncConfig,
  type CloudSyncConfig,
  type SyncStatus,
} from '../lib/cloudSync';

export const PILOT_VERSION = 5;
export const PILOT_MODULE_ONLY = false;
export const ACTIVE_MAX_MODULE = 8;

function getFeedBatchSize(moduleFilter: number | null): number {
  if (moduleFilter !== null) {
    const count = ALL_TOPICS.filter((t) => t.moduleId === moduleFilter).length;
    return count > 0 ? count : 7;
  }
  return 7;
}

function getResumeFeedIndex(
  session: PersistedState['dailySession'],
  topicProgress: PersistedState['topicProgress'],
  focusLevel: Level
): number {
  if (!session || !session.cardIds.length) return 0;
  const done = new Set(session.completedIds || []);
  const firstPending = session.cardIds.findIndex((id) => {
    if (done.has(id)) return false;
    const q = QUESTION_MAP[id];
    if (q && topicProgress[q.topicId]?.levelMastery[focusLevel]?.mastered) return false;
    return true;
  });
  if (firstPending !== -1) return firstPending;
  const firstUncompleted = session.cardIds.findIndex((id) => !done.has(id));
  return firstUncompleted === -1 ? session.cardIds.length : firstUncompleted;
}

interface ArchDeckContextValue {
  state: PersistedState;
  todayKey: string;
  focusLevel: Level;
  setFocusLevel: (level: Level) => void;
  feedModuleFilter: number | null;
  setFeedModuleFilter: (moduleId: number | null) => void;
  jumpToFeedTopic: (topicId: string) => void;
  // Navigation & UI state (preserved across fold/unfold!)
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;
  activeTopicId: string;
  setActiveTopicId: (topicId: string) => void;
  deepLens: DeepLens;
  setDeepLens: (lens: DeepLens) => void;
  deepSubTab: 'reader' | 'tree' | 'lexicon';
  setDeepSubTab: (sub: 'reader' | 'tree' | 'lexicon') => void;
  deepZen: boolean;
  setDeepZen: (zen: boolean) => void;
  activeBonusSlug: string | null;
  setActiveBonusSlug: (slug: string | null) => void;
  activeFeedIndex: number;
  setActiveFeedIndex: (idx: number) => void;
  pendingQuizLaunch: { mode: 'gate' | 'blitz' | 'lightning' | 'rapid' | 'contrast'; topicId?: string } | null;
  launchQuiz: (mode: 'gate' | 'blitz' | 'lightning' | 'rapid' | 'contrast', topicId?: string) => void;
  clearPendingQuiz: () => void;

  // Sheets & Modals
  activeVocabTerm: VocabTerm | null;
  openVocab: (term: VocabTerm) => void;
  closeVocab: () => void;
  progressOpen: boolean;
  setProgressOpen: (open: boolean) => void;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;

  // Domain actions
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  completeOnboarding: (opts: { focusLevel: Level; theme: ThemeMode }) => void;
  updateSettings: (partial: Partial<AppSettings>) => void;
  getTopicProgress: (topicId: string) => TopicProgress;
  setTopicActiveLevel: (topicId: string, level: Level) => void;
  toggleBookmark: (topicId: string) => void;
  recordAnswer: (question: Question, outcome: AnswerOutcome, markFeedDone?: boolean) => { promotedTo: Level | null; streakDelta: 1 | 0 | -1 };
  unlockBonus5Cards: () => void;
  injectGoDeeperCard: (topicId: string, currentLevel: Level) => void;
  openDeepDive: (topicId: string, lens?: DeepLens) => void;
  importFullState: (next: PersistedState) => void;
  resetAllProgress: () => void;

  // Optional Cloud Sync (Cloudflare Worker + KV)
  syncConfig: CloudSyncConfig | null;
  syncStatus: SyncStatus;
  syncMessage: string | null;
  connectCloudSync: (endpoint: string, email: string, pin: string) => Promise<{ ok: boolean; message: string }>;
  disconnectCloudSync: () => void;
  syncNow: () => Promise<void>;
}

const ArchDeckContext = createContext<ArchDeckContextValue | null>(null);

function readInitialUrlState(): { tab: TabId; topicId: string; lens: DeepLens } {
  try {
    const sp = new URLSearchParams(window.location.search);
    const tabRaw = sp.get('tab');
    const tab: TabId = tabRaw === 'deep' || tabRaw === 'quiz' || tabRaw === 'interview' ? tabRaw : 'feed';
    const topicParam = sp.get('topic');
    const topicId = topicParam && TOPIC_MAP[topicParam] ? topicParam : 'latency-vs-throughput';
    const lensRaw = sp.get('lens');
    const lens: DeepLens = lensRaw === 'ste100' || lensRaw === 'essay' ? lensRaw : 'levels';
    return { tab, topicId, lens };
  } catch {
    return { tab: 'feed', topicId: 'latency-vs-throughput', lens: 'levels' };
  }
}

export function ArchDeckProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => loadStateSync());
  const todayKey = getLocalDateKey();
  const focusLevel: Level = state.settings.focusLevel || 'layman';
  const feedModuleFilter: number | null = state.settings.feedModuleFilter ?? null;
  const hydratedRef = useRef(false);

  const initialUrl = useMemo(() => readInitialUrlState(), []);
  const [activeTab, setActiveTab] = useState<TabId>(
    initialUrl.tab === 'interview' && !state.settings.showInterviewTab ? 'feed' : initialUrl.tab
  );
  const [activeTopicId, setActiveTopicId] = useState<string>(initialUrl.topicId);
  const [deepLens, setDeepLens] = useState<DeepLens>(initialUrl.lens);
  const [deepSubTab, setDeepSubTab] = useState<'reader' | 'tree' | 'lexicon'>('reader');
  const [deepZen, setDeepZen] = useState(false);
  const [activeBonusSlug, setActiveBonusSlug] = useState<string | null>(null);
  const [activeFeedIndex, setActiveFeedIndex] = useState(() =>
    getResumeFeedIndex(state.dailySession, state.topicProgress, focusLevel)
  );
  const [pendingQuizLaunch, setPendingQuizLaunch] = useState<ArchDeckContextValue['pendingQuizLaunch']>(null);

  const [activeVocabTerm, setActiveVocabTerm] = useState<VocabTerm | null>(null);
  const [progressOpen, setProgressOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [syncConfig, setSyncConfig] = useState<CloudSyncConfig | null>(() => loadSyncConfig());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const stateRef = useRef(state);
  const localMutationRef = useRef(0);
  const dirtyRef = useRef(false);
  const syncKeyRef = useRef<string | null>(null);
  const autoPulledRef = useRef(false);
  stateRef.current = state;

  // Sync theme to document root + meta theme-color
  useEffect(() => {
    applyThemeToDocument(state.settings.theme);
  }, [state.settings.theme]);

  // Request persistent storage & hydrate newer state from IndexedDB if available
  useEffect(() => {
    requestPersistentStorage();
    void loadStateFromIDB().then((idbState) => {
      if (idbState && !hydratedRef.current) {
        hydratedRef.current = true;
        setState(idbState);
        setActiveFeedIndex(
          getResumeFeedIndex(idbState.dailySession, idbState.topicProgress, idbState.settings.focusLevel || 'layman')
        );
      }
    });
  }, []);

  // Ensure today's daily session strictly matches todayKey, focusLevel, PILOT_VERSION, and feedModuleFilter
  useEffect(() => {
    const s = state.dailySession;
    const needsRebuild =
      !s ||
      s.dateKey !== todayKey ||
      s.focusLevel !== focusLevel ||
      s.pilotVersion !== PILOT_VERSION ||
      (s.feedModuleFilter ?? null) !== feedModuleFilter;

    if (needsRebuild) {
      const cardIds = buildDailyDeck({
        topics: ALL_TOPICS,
        topicProgress: state.topicProgress,
        questionReviews: state.questionReviews,
        batchSize: getFeedBatchSize(feedModuleFilter),
        focusLevel,
        todayKey,
        pilotModuleOnly: PILOT_MODULE_ONLY,
        maxModuleId: ACTIVE_MAX_MODULE,
        onlyModuleId: feedModuleFilter,
      });
      setState((prev) => {
        const next: PersistedState = {
          ...prev,
          dailySession: {
            dateKey: todayKey,
            focusLevel,
            pilotVersion: PILOT_VERSION,
            feedModuleFilter,
            cardIds,
            completedIds: [],
            bonusBatchesUnlocked: 0,
            unlockedSummaries: [],
          },
        };
        void persistState(next);
        return next;
      });
      setActiveFeedIndex(0);
    }
  }, [todayKey, focusLevel, feedModuleFilter, state.dailySession, state.topicProgress, state.questionReviews]);

  // Guard Interview tab when disabled in settings (including after import/reset)
  useEffect(() => {
    if (!state.settings.showInterviewTab && activeTab === 'interview') {
      setActiveTab('feed');
    }
  }, [state.settings.showInterviewTab, activeTab]);

  // Sync URL query params for fold/unfold/reload resilience
  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      sp.set('tab', activeTab);
      sp.set('topic', activeTopicId);
      sp.set('lens', deepLens);
      window.history.replaceState(null, '', `${window.location.pathname}?${sp.toString()}`);
    } catch {
      // ignore
    }
  }, [activeTab, activeTopicId, deepLens]);

  const updateAndPersist = (updater: (prev: PersistedState) => PersistedState) => {
    localMutationRef.current = Date.now();
    dirtyRef.current = true;
    setState((prev) => {
      const next = updater(prev);
      void persistState(next);
      return next;
    });
  };

  // Pre-compute the SHA-256 sync key so visibilitychange/pagehide can flush synchronously
  useEffect(() => {
    if (!syncConfig) {
      syncKeyRef.current = null;
      return;
    }
    let cancelled = false;
    void deriveSyncKey(syncConfig.email, syncConfig.pin).then((key) => {
      if (!cancelled) syncKeyRef.current = key;
    });
    return () => {
      cancelled = true;
    };
  }, [syncConfig]);

  // Write-batching flush: 1 KV write on app switch / lock, every 30 min, or manual Sync Now
  useEffect(() => {
    if (!syncConfig) return;

    const flushDirtySync = (useKeepalive: boolean) => {
      if (!dirtyRef.current || !syncKeyRef.current) return;
      dirtyRef.current = false;
      const key = syncKeyRef.current;
      const ts = localMutationRef.current || Date.now();
      void pushToCloud(syncConfig.endpoint, key, stateRef.current, ts, useKeepalive).then((res) => {
        if (res.status === 'ok') {
          const updatedCfg = { ...syncConfig, lastSyncedAt: res.updatedAt ?? ts };
          saveSyncConfig(updatedCfg);
          setSyncConfig(updatedCfg);
          setSyncStatus('synced');
          setSyncMessage('Synced');
        } else {
          dirtyRef.current = true;
          setSyncStatus(res.status === 'offline' ? 'offline' : 'error');
          setSyncMessage(res.error || 'Will retry on next sync');
        }
      });
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flushDirtySync(true);
    };
    const onPageHide = () => flushDirtySync(true);

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);
    const intervalId = window.setInterval(() => flushDirtySync(false), 30 * 60 * 1000);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
      window.clearInterval(intervalId);
    };
  }, [syncConfig]);

  const runSyncCycle = async (cfg: CloudSyncConfig): Promise<{ ok: boolean; message: string }> => {
    setSyncStatus('syncing');
    setSyncMessage('Syncing...');
    const key = await deriveSyncKey(cfg.email, cfg.pin);
    const pulled = await pullFromCloud(cfg.endpoint, key);

    if (pulled.status === 'offline') {
      setSyncStatus('offline');
      const msg = 'Offline — saved locally';
      setSyncMessage(msg);
      return { ok: false, message: msg };
    }
    if (pulled.status === 'error') {
      setSyncStatus('error');
      const msg = pulled.error || 'Could not reach sync worker';
      setSyncMessage(msg);
      return { ok: false, message: msg };
    }

    const now = Date.now();
    let merged = stateRef.current;
    if (pulled.status === 'found' && pulled.state) {
      merged = mergePersistedStates(
        stateRef.current,
        pulled.state,
        localMutationRef.current || cfg.lastSyncedAt || 0,
        pulled.updatedAt || 0
      );
      setState(merged);
      setActiveFeedIndex(
        getResumeFeedIndex(merged.dailySession, merged.topicProgress, merged.settings.focusLevel || 'layman')
      );
      void persistState(merged);
    }

    const pushed = await pushToCloud(cfg.endpoint, key, merged, now);
    if (pushed.status !== 'ok') {
      setSyncStatus(pushed.status === 'offline' ? 'offline' : 'error');
      const msg = pushed.error || 'Could not push progress';
      setSyncMessage(msg);
      return { ok: false, message: msg };
    }

    const updatedCfg: CloudSyncConfig = { ...cfg, lastSyncedAt: pushed.updatedAt ?? now };
    dirtyRef.current = false;
    syncKeyRef.current = key;
    saveSyncConfig(updatedCfg);
    setSyncConfig(updatedCfg);
    setSyncStatus('synced');
    const msg = pulled.status === 'found' ? 'Merged & synced!' : 'Cloud backup created & synced!';
    setSyncMessage(msg);
    return { ok: true, message: msg };
  };

  const connectCloudSync = async (endpoint: string, email: string, pin: string) => {
    const cleanEndpoint = normalizeEndpoint(endpoint);
    const cleanEmail = email.trim().toLowerCase();
    const cleanPin = pin.trim();
    if (!cleanEndpoint.startsWith('https://') && !cleanEndpoint.startsWith('http://localhost')) {
      return { ok: false, message: 'Enter a valid Worker URL (https://...)' };
    }
    if (!cleanEmail.includes('@')) {
      return { ok: false, message: 'Enter a valid email address.' };
    }
    if (cleanPin.length < 4) {
      return { ok: false, message: 'PIN must be at least 4 characters.' };
    }
    const cfg: CloudSyncConfig = { endpoint: cleanEndpoint, email: cleanEmail, pin: cleanPin, lastSyncedAt: null };
    return runSyncCycle(cfg);
  };

  const disconnectCloudSync = () => {
    dirtyRef.current = false;
    syncKeyRef.current = null;
    saveSyncConfig(null);
    setSyncConfig(null);
    setSyncStatus('idle');
    setSyncMessage(null);
  };

  const syncNow = async () => {
    if (!syncConfig) return;
    await runSyncCycle(syncConfig);
  };

  // Auto-sync once on boot when Cloud Sync is already connected
  useEffect(() => {
    if (syncConfig && !autoPulledRef.current) {
      autoPulledRef.current = true;
      void runSyncCycle(syncConfig);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [syncConfig]);

  const toggleTheme = () => {
    updateAndPersist((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        theme: prev.settings.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  };

  const setTheme = (theme: ThemeMode) => {
    updateAndPersist((prev) => ({
      ...prev,
      settings: { ...prev.settings, theme },
    }));
  };

  // Global Level Switch: strictly re-scopes Feed, Deep Dive, and Quiz immediately
  const setFocusLevel = (newLevel: Level) => {
    const baselineTrack: 'layman' | 'junior' | 'senior' =
      newLevel === 'layman' || newLevel === 'intern'
        ? 'layman'
        : newLevel === 'junior'
          ? 'junior'
          : 'senior';

    updateAndPersist((prev) => {
      const session = prev.dailySession;
      const keepDone =
        session?.dateKey === todayKey &&
        session.focusLevel === newLevel &&
        (session.feedModuleFilter ?? null) === feedModuleFilter
          ? session.completedIds
          : [];
      const remainingSlots = Math.max(1, getFeedBatchSize(feedModuleFilter) - keepDone.length);
      const freshIds = buildDailyDeck({
        topics: ALL_TOPICS,
        topicProgress: prev.topicProgress,
        questionReviews: prev.questionReviews,
        batchSize: remainingSlots,
        focusLevel: newLevel,
        excludeIds: keepDone,
        todayKey,
        pilotModuleOnly: PILOT_MODULE_ONLY,
        maxModuleId: ACTIVE_MAX_MODULE,
        onlyModuleId: feedModuleFilter,
      });

      return {
        ...prev,
        settings: {
          ...prev.settings,
          focusLevel: newLevel,
          baselineTrack,
        },
        dailySession: {
          dateKey: todayKey,
          focusLevel: newLevel,
          pilotVersion: PILOT_VERSION,
          feedModuleFilter,
          cardIds: [...keepDone, ...freshIds],
          completedIds: keepDone,
          bonusBatchesUnlocked: 0,
          unlockedSummaries: [],
        },
      };
    });

    setActiveFeedIndex(0);
    if (newLevel === 'layman' || newLevel === 'intern') {
      setDeepLens('levels');
    }
  };

  const setFeedModuleFilter = (nextMod: number | null) => {
    updateAndPersist((prev) => {
      const cardIds = buildDailyDeck({
        topics: ALL_TOPICS,
        topicProgress: prev.topicProgress,
        questionReviews: prev.questionReviews,
        batchSize: getFeedBatchSize(nextMod),
        focusLevel,
        todayKey,
        pilotModuleOnly: PILOT_MODULE_ONLY,
        maxModuleId: ACTIVE_MAX_MODULE,
        onlyModuleId: nextMod,
      });
      return {
        ...prev,
        settings: {
          ...prev.settings,
          feedModuleFilter: nextMod,
        },
        dailySession: {
          dateKey: todayKey,
          focusLevel,
          pilotVersion: PILOT_VERSION,
          feedModuleFilter: nextMod,
          cardIds,
          completedIds: [],
          bonusBatchesUnlocked: 0,
          unlockedSummaries: [],
        },
      };
    });
    setActiveFeedIndex(0);
  };

  const jumpToFeedTopic = (topicId: string) => {
    const target = TOPIC_MAP[topicId];
    if (!target) return;
    const modTopics = ALL_TOPICS.filter((t) => t.moduleId === target.moduleId);
    const topicIdx = Math.max(0, modTopics.findIndex((t) => t.id === target.id));
    const cardIds = modTopics
      .map((t) => {
        const pool = t.questions.filter((q) => q.level === focusLevel);
        const unseen = pool.find((q) => !state.questionReviews[q.id]);
        return (unseen || pool[0])?.id;
      })
      .filter((id): id is string => Boolean(id));

    updateAndPersist((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        feedModuleFilter: target.moduleId,
      },
      dailySession: {
        dateKey: todayKey,
        focusLevel,
        pilotVersion: PILOT_VERSION,
        feedModuleFilter: target.moduleId,
        cardIds,
        completedIds: [],
        bonusBatchesUnlocked: 0,
        unlockedSummaries: [],
      },
    }));
    setActiveTopicId(target.id);
    setActiveFeedIndex(Math.min(topicIdx, Math.max(0, cardIds.length - 1)));
  };

  const completeOnboarding: ArchDeckContextValue['completeOnboarding'] = ({ focusLevel: chosen, theme }) => {
    const baselineTrack: 'layman' | 'junior' | 'senior' =
      chosen === 'layman' || chosen === 'intern'
        ? 'layman'
        : chosen === 'junior'
          ? 'junior'
          : 'senior';

    const cardIds = buildDailyDeck({
      topics: ALL_TOPICS,
      topicProgress: state.topicProgress,
      questionReviews: state.questionReviews,
      batchSize: getFeedBatchSize(feedModuleFilter),
      focusLevel: chosen,
      todayKey,
      pilotModuleOnly: PILOT_MODULE_ONLY,
      maxModuleId: ACTIVE_MAX_MODULE,
      onlyModuleId: feedModuleFilter,
    });

    updateAndPersist((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        focusLevel: chosen,
        baselineTrack,
        theme,
        onboardingCompleted: true,
      },
      dailySession: {
        dateKey: todayKey,
        focusLevel: chosen,
        pilotVersion: PILOT_VERSION,
        feedModuleFilter,
        cardIds,
        completedIds: [],
        bonusBatchesUnlocked: 0,
        unlockedSummaries: [],
      },
    }));
    setActiveFeedIndex(0);
    setDeepLens('levels');
  };

  const updateSettings = (partial: Partial<AppSettings>) => {
    updateAndPersist((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
  };

  const getTopicProgress = (topicId: string): TopicProgress => {
    return state.topicProgress[topicId] ?? createInitialTopicProgress(topicId, focusLevel);
  };

  const setTopicActiveLevel = (topicId: string, level: Level) => {
    updateAndPersist((prev) => {
      const current = prev.topicProgress[topicId] ?? createInitialTopicProgress(topicId, focusLevel);
      return {
        ...prev,
        topicProgress: {
          ...prev.topicProgress,
          [topicId]: { ...current, activeLevel: level },
        },
      };
    });
  };

  const toggleBookmark = (topicId: string) => {
    updateAndPersist((prev) => {
      const current = prev.topicProgress[topicId] ?? createInitialTopicProgress(topicId, focusLevel);
      return {
        ...prev,
        topicProgress: {
          ...prev.topicProgress,
          [topicId]: { ...current, savedForDeepRead: !current.savedForDeepRead },
        },
      };
    });
  };

  const recordAnswer: ArchDeckContextValue['recordAnswer'] = (question, outcome, markFeedDone = false) => {
    const prevProg = state.topicProgress[question.topicId];
    const masteryRes = applyAnswerToTopicProgress(prevProg, question, outcome, focusLevel);
    const nextRev = updateQuestionSM2(state.questionReviews[question.id], question, outcome, todayKey);

    updateAndPersist((prev) => {
      const activityLog = prev.activityLog.includes(todayKey)
        ? prev.activityLog
        : [...prev.activityLog, todayKey];

      let dailySession = prev.dailySession;
      if (dailySession && dailySession.dateKey === todayKey) {
        const completedIds =
          markFeedDone && !dailySession.completedIds.includes(question.id)
            ? [...dailySession.completedIds, question.id]
            : dailySession.completedIds;
        const unlockedSummaries = [...dailySession.unlockedSummaries];
        if (masteryRes.promotedTo) {
          const tName = TOPIC_MAP[question.topicId]?.title || question.topicId;
          const note = `${tName} — ${question.level.toUpperCase()} mastered!`;
          if (!unlockedSummaries.includes(note)) unlockedSummaries.push(note);
        }
        dailySession = { ...dailySession, completedIds, unlockedSummaries };
      }

      return {
        ...prev,
        topicProgress: {
          ...prev.topicProgress,
          [question.topicId]: masteryRes.progress,
        },
        questionReviews: {
          ...prev.questionReviews,
          [question.id]: nextRev,
        },
        activityLog,
        dailySession,
      };
    });

    return { promotedTo: masteryRes.promotedTo, streakDelta: masteryRes.streakDelta };
  };

  const unlockBonus5Cards = () => {
    updateAndPersist((prev) => {
      const session = prev.dailySession;
      const existing = session?.dateKey === todayKey ? session.cardIds : [];
      const more = buildDailyDeck({
        topics: ALL_TOPICS,
        topicProgress: prev.topicProgress,
        questionReviews: prev.questionReviews,
        batchSize: 5,
        focusLevel,
        excludeIds: existing,
        todayKey,
        pilotModuleOnly: PILOT_MODULE_ONLY,
        maxModuleId: ACTIVE_MAX_MODULE,
        onlyModuleId: feedModuleFilter,
      });
      const nextIds = [...existing, ...more];
      return {
        ...prev,
        dailySession: {
          dateKey: todayKey,
          focusLevel,
          pilotVersion: PILOT_VERSION,
          feedModuleFilter,
          cardIds: nextIds,
          completedIds: session?.dateKey === todayKey ? session.completedIds : [],
          bonusBatchesUnlocked: (session?.bonusBatchesUnlocked ?? 0) + 1,
          unlockedSummaries: session?.dateKey === todayKey ? session.unlockedSummaries : [],
        },
      };
    });
    const currentLen = state.dailySession?.dateKey === todayKey ? state.dailySession.cardIds.length : 0;
    setActiveFeedIndex(currentLen);
  };

  const injectGoDeeperCard = (topicId: string, currentLevel: Level) => {
    const levels: Level[] = ['layman', 'intern', 'junior', 'senior', 'staff'];
    const nextIdx = Math.min(levels.length - 1, levels.indexOf(currentLevel) + 1);
    const targetLevel = levels[nextIdx];
    setFocusLevel(targetLevel);
    setActiveTopicId(topicId);
  };

  const openDeepDive = (topicId: string, lens: DeepLens = 'levels') => {
    setActiveBonusSlug(null);
    setActiveTopicId(topicId);
    setDeepLens(focusLevel === 'layman' || focusLevel === 'intern' ? 'levels' : lens);
    setDeepSubTab('reader');
    setActiveTab('deep');
  };

  const launchQuiz: ArchDeckContextValue['launchQuiz'] = (mode, topicId) => {
    if (topicId) setActiveTopicId(topicId);
    setPendingQuizLaunch({ mode, topicId });
    setActiveTab('quiz');
  };

  const importFullState = (next: PersistedState) => {
    hydratedRef.current = true;
    applyThemeToDocument(next.settings.theme);
    void persistState(next);
    setState(next);
    setActiveFeedIndex(0);
  };

  const resetAllProgress = () => {
    const fresh = defaultPersistedState();
    fresh.settings.theme = state.settings.theme;
    void persistState(fresh);
    setState(fresh);
    setActiveFeedIndex(0);
  };

  return (
    <ArchDeckContext.Provider
      value={{
        state,
        todayKey,
        focusLevel,
        setFocusLevel,
        feedModuleFilter,
        setFeedModuleFilter,
        jumpToFeedTopic,
        activeTab,
        setActiveTab,
        activeTopicId,
        setActiveTopicId,
        deepLens,
        setDeepLens,
        deepSubTab,
        setDeepSubTab,
        deepZen,
        setDeepZen,
        activeBonusSlug,
        setActiveBonusSlug,
        activeFeedIndex,
        setActiveFeedIndex,
        pendingQuizLaunch,
        launchQuiz,
        clearPendingQuiz: () => setPendingQuizLaunch(null),
        activeVocabTerm,
        openVocab: setActiveVocabTerm,
        closeVocab: () => setActiveVocabTerm(null),
        progressOpen,
        setProgressOpen,
        settingsOpen,
        setSettingsOpen,
        toggleTheme,
        setTheme,
        completeOnboarding,
        updateSettings,
        getTopicProgress,
        setTopicActiveLevel,
        toggleBookmark,
        recordAnswer,
        unlockBonus5Cards,
        injectGoDeeperCard,
        openDeepDive,
        importFullState,
        resetAllProgress,
        syncConfig,
        syncStatus,
        syncMessage,
        connectCloudSync,
        disconnectCloudSync,
        syncNow,
      }}
    >
      {children}
    </ArchDeckContext.Provider>
  );
}

export function useArchDeck(): ArchDeckContextValue {
  const ctx = useContext(ArchDeckContext);
  if (!ctx) throw new Error('useArchDeck must be used inside ArchDeckProvider');
  return ctx;
}
