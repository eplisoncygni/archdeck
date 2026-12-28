import { LEVEL_ORDER, type PersistedState, type QuestionAngle, type QuestionReviewState, type TopicProgress } from '../types/archdeck';
import { defaultPersistedState } from './storage';

const SYNC_CONFIG_KEY = 'archdeck_sync_config_v1';

export const DEFAULT_SYNC_ENDPOINT = 'https://archdeck-sync.eplisoncygni.workers.dev';

export interface CloudSyncConfig {
  endpoint: string; // e.g. https://archdeck-sync.<subdomain>.workers.dev
  email: string;
  pin: string;
  lastSyncedAt: number | null;
}

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

export function normalizeEndpoint(raw: string): string {
  return raw.trim().replace(/\/+$/, '');
}

export function loadSyncConfig(): CloudSyncConfig | null {
  try {
    const raw = localStorage.getItem(SYNC_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CloudSyncConfig>;
    if (!parsed.endpoint || !parsed.email || !parsed.pin) return null;
    return {
      endpoint: normalizeEndpoint(parsed.endpoint),
      email: parsed.email.trim().toLowerCase(),
      pin: parsed.pin.trim(),
      lastSyncedAt: typeof parsed.lastSyncedAt === 'number' ? parsed.lastSyncedAt : null,
    };
  } catch {
    return null;
  }
}

export function saveSyncConfig(cfg: CloudSyncConfig | null): void {
  try {
    if (!cfg) {
      localStorage.removeItem(SYNC_CONFIG_KEY);
    } else {
      localStorage.setItem(SYNC_CONFIG_KEY, JSON.stringify(cfg));
    }
  } catch {
    // ignore storage errors
  }
}

/**
 * Derives a 64-char hex SHA-256 sync key purely on the client.
 * Raw email and PIN are never transmitted or stored in Cloudflare KV.
 */
export async function deriveSyncKey(email: string, pin: string): Promise<string> {
  const input = `${email.trim().toLowerCase()}:${pin.trim()}`;
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Offline-first smart merge so phone and laptop never wipe each other's progress:
 * - activityLog: sorted deduplicated union of YYYY-MM-DD dates
 * - topicProgress: keep mastered = a || b, max streakCount, union of coveredAngles
 * - questionReviews: keep higher timesSeen (tie-break by newer nextReviewDate)
 * - settings: newer timestamp wins (onboardingCompleted = local || remote)
 */
export function mergePersistedStates(
  local: PersistedState,
  remote: PersistedState,
  localUpdatedAt: number,
  remoteUpdatedAt: number
): PersistedState {
  const def = defaultPersistedState();
  const useRemoteSettings = remoteUpdatedAt > localUpdatedAt;

  const activityLog = Array.from(new Set([...(local.activityLog || []), ...(remote.activityLog || [])])).sort();

  const topicIds = new Set([...Object.keys(local.topicProgress || {}), ...Object.keys(remote.topicProgress || {})]);
  const topicProgress: Record<string, TopicProgress> = {};
  for (const id of topicIds) {
    const a = local.topicProgress?.[id];
    const b = remote.topicProgress?.[id];
    if (a && !b) {
      topicProgress[id] = a;
      continue;
    }
    if (b && !a) {
      topicProgress[id] = b;
      continue;
    }
    if (a && b) {
      const mergedMastery = { ...a.levelMastery };
      for (const lvl of LEVEL_ORDER) {
        const ma = a.levelMastery[lvl];
        const mb = b.levelMastery[lvl];
        const coveredAngles = Array.from(
          new Set<QuestionAngle>([...(ma?.coveredAngles || []), ...(mb?.coveredAngles || [])])
        );
        mergedMastery[lvl] = {
          mastered: Boolean(ma?.mastered || mb?.mastered),
          streakCount: Math.max(ma?.streakCount ?? 0, mb?.streakCount ?? 0),
          coveredAngles,
        };
      }
      topicProgress[id] = {
        topicId: id,
        activeLevel: useRemoteSettings ? b.activeLevel : a.activeLevel,
        savedForDeepRead: Boolean(a.savedForDeepRead || b.savedForDeepRead),
        levelMastery: mergedMastery,
      };
    }
  }

  const reviewIds = new Set([...Object.keys(local.questionReviews || {}), ...Object.keys(remote.questionReviews || {})]);
  const questionReviews: Record<string, QuestionReviewState> = {};
  for (const qId of reviewIds) {
    const ra = local.questionReviews?.[qId];
    const rb = remote.questionReviews?.[qId];
    if (ra && !rb) {
      questionReviews[qId] = ra;
    } else if (rb && !ra) {
      questionReviews[qId] = rb;
    } else if (ra && rb) {
      if (rb.timesSeen > ra.timesSeen) {
        questionReviews[qId] = rb;
      } else if (rb.timesSeen === ra.timesSeen && rb.nextReviewDate > ra.nextReviewDate) {
        questionReviews[qId] = rb;
      } else {
        questionReviews[qId] = ra;
      }
    }
  }

  const chosenSettings = useRemoteSettings
    ? { ...def.settings, ...local.settings, ...remote.settings }
    : { ...def.settings, ...remote.settings, ...local.settings };
  chosenSettings.onboardingCompleted = Boolean(
    local.settings?.onboardingCompleted || remote.settings?.onboardingCompleted
  );

  return {
    version: 1,
    settings: chosenSettings,
    topicProgress,
    questionReviews,
    activityLog,
    dailySession: useRemoteSettings ? (remote.dailySession ?? local.dailySession) : (local.dailySession ?? remote.dailySession),
  };
}

export interface PullResult {
  status: 'found' | 'not-found' | 'offline' | 'error';
  state?: PersistedState;
  updatedAt?: number;
  error?: string;
}

export async function pullFromCloud(endpoint: string, syncKey: string): Promise<PullResult> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { status: 'offline' };
  }
  try {
    const res = await fetch(`${normalizeEndpoint(endpoint)}/sync/${syncKey}`, {
      method: 'GET',
      cache: 'no-store',
    });
    if (res.status === 404) return { status: 'not-found' };
    if (!res.ok) return { status: 'error', error: `Server returned HTTP ${res.status}` };
    const data = (await res.json()) as { state?: PersistedState; updatedAt?: number };
    if (!data?.state || typeof data.state !== 'object') {
      return { status: 'error', error: 'Invalid cloud payload' };
    }
    return {
      status: 'found',
      state: data.state,
      updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : 0,
    };
  } catch {
    return { status: 'offline', error: 'Could not reach sync worker' };
  }
}

export interface PushResult {
  status: 'ok' | 'offline' | 'error';
  updatedAt?: number;
  error?: string;
}

export async function pushToCloud(
  endpoint: string,
  syncKey: string,
  state: PersistedState,
  updatedAt: number = Date.now(),
  keepalive: boolean = false
): Promise<PushResult> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { status: 'offline' };
  }
  try {
    const body = JSON.stringify({ state, updatedAt });
    const res = await fetch(`${normalizeEndpoint(endpoint)}/sync/${syncKey}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: Boolean(keepalive && body.length < 60_000),
    });
    if (!res.ok) return { status: 'error', error: `Server returned HTTP ${res.status}` };
    return { status: 'ok', updatedAt };
  } catch {
    return { status: 'offline', error: 'Could not reach sync worker' };
  }
}
