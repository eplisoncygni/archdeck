import {
  LEVEL_ORDER,
  type AnswerOutcome,
  type Level,
  type LevelMasteryState,
  type Question,
  type QuestionAngle,
  type QuestionReviewState,
  type Topic,
  type TopicProgress,
} from '../types/archdeck';
import { addDaysToDateKey, getLocalDateKey } from './consistency';

export function emptyLevelMastery(): Record<Level, LevelMasteryState> {
  return {
    layman: { streakCount: 0, coveredAngles: [], mastered: false },
    intern: { streakCount: 0, coveredAngles: [], mastered: false },
    junior: { streakCount: 0, coveredAngles: [], mastered: false },
    senior: { streakCount: 0, coveredAngles: [], mastered: false },
    staff: { streakCount: 0, coveredAngles: [], mastered: false },
  };
}

export function createInitialTopicProgress(topicId: string, baseline: Level = 'layman'): TopicProgress {
  const baseIdx = LEVEL_ORDER.indexOf(baseline);
  const levelMastery = emptyLevelMastery();
  // Credit lower levels softly only if baseline > layman (never locks user out of dropping down)
  if (baseIdx > 0) {
    for (let i = 0; i < baseIdx; i++) {
      levelMastery[LEVEL_ORDER[i]] = { streakCount: 3, coveredAngles: ['problem', 'flow', 'failure'], mastered: false };
    }
  }
  return {
    topicId,
    activeLevel: baseline,
    savedForDeepRead: false,
    levelMastery,
  };
}

export function getNextLevel(level: Level): Level | null {
  const idx = LEVEL_ORDER.indexOf(level);
  if (idx < 0 || idx >= LEVEL_ORDER.length - 1) return null;
  return LEVEL_ORDER[idx + 1];
}

export function createDefaultReview(question: Question, todayKey: string): QuestionReviewState {
  return {
    questionId: question.id,
    topicId: question.topicId,
    repetitionCount: 0,
    intervalDays: 0,
    easinessFactor: 2.5,
    nextReviewDate: todayKey,
    lastOutcome: 'wrong',
    timesSeen: 0,
    timesMissed: 0,
  };
}

/**
 * SM-2 update tailored for ArchDeck's asymmetric zero-penalty & Lucky-Guess Freeze rules.
 */
export function updateQuestionSM2(
  prev: QuestionReviewState | undefined,
  question: Question,
  outcome: AnswerOutcome,
  todayKey: string = getLocalDateKey()
): QuestionReviewState {
  const base = prev ?? createDefaultReview(question, todayKey);
  const qualityMap: Record<AnswerOutcome, number> = {
    'confident-correct': 4,
    'lucky-guess': 3,
    'partial-poison-miss': 2,
    wrong: 1,
    'not-sure': 1,
  };
  const q = qualityMap[outcome];
  let ef = base.easinessFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  if (ef < 1.3) ef = 1.3;

  let repetitionCount = base.repetitionCount;
  let intervalDays = base.intervalDays;
  let timesMissed = base.timesMissed;

  if (outcome === 'confident-correct') {
    repetitionCount += 1;
    if (repetitionCount === 1) intervalDays = 3;
    else if (repetitionCount === 2) intervalDays = 7;
    else intervalDays = Math.max(2, Math.round(intervalDays * ef));
  } else if (outcome === 'lucky-guess' || outcome === 'partial-poison-miss') {
    // Freeze growth: schedule review tomorrow without wiping repetition history badly
    intervalDays = 1;
    if (outcome === 'partial-poison-miss') timesMissed += 1;
  } else {
    // Wrong or "Not sure" -> queue immediately into Daily Weak-Spot Blitz
    repetitionCount = 0;
    intervalDays = 0;
    timesMissed += 1;
  }

  return {
    questionId: question.id,
    topicId: question.topicId,
    repetitionCount,
    intervalDays,
    easinessFactor: Number(ef.toFixed(2)),
    nextReviewDate: addDaysToDateKey(todayKey, intervalDays),
    lastOutcome: outcome,
    timesSeen: base.timesSeen + 1,
    timesMissed,
  };
}

export interface MasteryUpdateResult {
  progress: TopicProgress;
  promotedTo: Level | null;
  streakDelta: 1 | 0 | -1;
}

/**
 * Updates per-topic, per-level 3-in-a-row streak across angles (problem / flow / failure).
 * Asymmetric rules:
 *  - confident-correct: +1 streak (promotes & marks mastered at 3)
 *  - lucky-guess / partial-poison-miss: +0 FREEZE (never resets!)
 *  - wrong / not-sure: resets current level streak to 0
 */
export function applyAnswerToTopicProgress(
  prev: TopicProgress | undefined,
  question: Question,
  outcome: AnswerOutcome,
  baseline: Level = 'layman'
): MasteryUpdateResult {
  const base = prev ? structuredClone(prev) : createInitialTopicProgress(question.topicId, baseline);
  const lvlState = base.levelMastery[question.level];
  let promotedTo: Level | null = null;
  let streakDelta: 1 | 0 | -1 = 0;

  if (outcome === 'confident-correct') {
    lvlState.streakCount += 1;
    streakDelta = 1;
    if (!lvlState.coveredAngles.includes(question.angle)) {
      lvlState.coveredAngles.push(question.angle);
    }
    if (lvlState.streakCount >= 3 && !lvlState.mastered) {
      lvlState.mastered = true;
      const next = getNextLevel(question.level);
      if (next) {
        // Track per-topic unlocked rung without silently forcing global focusLevel upward
        promotedTo = next;
      }
    }
  } else if (outcome === 'lucky-guess' || outcome === 'partial-poison-miss') {
    // Freeze (+0) — rewards honesty without false unlocks
    streakDelta = 0;
  } else {
    lvlState.streakCount = 0;
    lvlState.coveredAngles = [];
    streakDelta = -1;
  }

  return { progress: base, promotedTo, streakDelta };
}

/**
 * Shuffles a question's answer choices using Fisher-Yates while keeping correctIndex accurate.
 */
export function shuffleQuestionChoices(q: Question): Question {
  if (q.kind === 'tap-bottleneck' || q.options.length < 2) return q;
  const indexed = q.options.map((text, idx) => ({ text, isCorrect: idx === q.correctIndex }));
  for (let i = indexed.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
  }
  const newCorrect = indexed.findIndex((item) => item.isCorrect);
  return {
    ...q,
    options: indexed.map((item) => item.text),
    correctIndex: newCorrect >= 0 ? newCorrect : q.correctIndex,
  };
}

/**
 * Checks whether a question is due for SM-2 review on todayKey.
 */
export function isReviewDue(rev: QuestionReviewState | undefined, todayKey: string): boolean {
  if (!rev) return false;
  return rev.nextReviewDate <= todayKey || rev.lastOutcome === 'wrong' || rev.lastOutcome === 'not-sure';
}

export function getDueReviewQuestions(
  allQuestions: Question[],
  reviews: Record<string, QuestionReviewState>,
  todayKey: string = getLocalDateKey()
): Question[] {
  return allQuestions
    .filter((q) => isReviewDue(reviews[q.id], todayKey))
    .sort((a, b) => {
      const ra = reviews[a.id];
      const rb = reviews[b.id];
      const score = (r: QuestionReviewState) => {
        if (r.lastOutcome === 'wrong' || r.lastOutcome === 'not-sure') return 0;
        if (r.lastOutcome === 'partial-poison-miss') return 1;
        if (r.lastOutcome === 'lucky-guess') return 2;
        return 3;
      };
      const diff = score(ra) - score(rb);
      if (diff !== 0) return diff;
      return ra.nextReviewDate.localeCompare(rb.nextReviewDate);
    });
}

/**
 * Builds a finite, STRICTLY level-isolated Breadth-First daily batch (or +5 bonus batch):
 *  - Every single card returned strictly matches `focusLevel` (never leaks harder/easier jargon!).
 *  - Caps due SM-2 reviews (at `focusLevel`) at Math.min(3, Math.ceil(batchSize * 0.35)).
 *  - Sweeps unmastered topics at `focusLevel` breadth-first before reusing mastered topics at `focusLevel`.
 *  - Excludes already queued/completed IDs so bonus batches always deliver fresh material.
 */
export function buildDailyDeck(params: {
  topics: Topic[];
  topicProgress: Record<string, TopicProgress>;
  questionReviews: Record<string, QuestionReviewState>;
  batchSize: number;
  focusLevel: Level;
  baseline?: Level;
  excludeIds?: string[];
  todayKey?: string;
  pilotModuleOnly?: boolean;
  maxModuleId?: number;
  onlyModuleId?: number | null;
}): string[] {
  const {
    topics,
    topicProgress,
    questionReviews,
    batchSize,
    focusLevel,
    excludeIds = [],
    todayKey = getLocalDateKey(),
    pilotModuleOnly = false,
    maxModuleId,
    onlyModuleId = null,
  } = params;

  const scopedTopics = onlyModuleId
    ? topics.filter((t) => t.moduleId === onlyModuleId)
    : maxModuleId
      ? topics.filter((t) => t.moduleId <= maxModuleId)
      : pilotModuleOnly
        ? topics.filter((t) => t.moduleId === 1)
        : topics;
  const excluded = new Set(excludeIds);
  const picked: string[] = [];
  const levelQuestions = scopedTopics.flatMap((t) => t.questions.filter((q) => q.level === focusLevel));

  // 1. Pull capped SM-2 due reviews STRICTLY at focusLevel (max 35% of batch, hard cap 3)
  const reviewCap = Math.min(3, Math.ceil(batchSize * 0.35));
  const allDue = getDueReviewQuestions(levelQuestions, questionReviews, todayKey).filter((q) => !excluded.has(q.id));
  const dueIdSet = new Set(allDue.map((q) => q.id));
  for (const q of allDue.slice(0, reviewCap)) {
    picked.push(q.id);
    excluded.add(q.id);
  }

  // Exclude remaining overdue items during forward-progress sweep so review cap is strictly respected
  const isEligibleForward = (q: Question) => q.level === focusLevel && !excluded.has(q.id) && !dueIdSet.has(q.id);

  // 2. Topic ordering strictly at focusLevel:
  //    - Single-module focus (onlyModuleId): preserve natural module topic order so Card 1..N matches Deep Dive!
  //    - All modules (breadth-first): unmastered primitives -> unmastered bosses -> mastered topics
  const candidates = scopedTopics.map((t) => {
    const prog = topicProgress[t.id];
    const lvlState = prog?.levelMastery[focusLevel];
    const masteredHere = Boolean(lvlState?.mastered);
    const streakHere = lvlState?.streakCount ?? 0;
    const isBoss = t.moduleId === 8;
    const hasWave1 = t.questions.some((q) => q.level === focusLevel && q.source === 'wave1');
    return { topic: t, masteredHere, streakHere, isBoss, hasWave1 };
  });

  if (!onlyModuleId) {
    candidates.sort((a, b) => {
      if (a.masteredHere !== b.masteredHere) return a.masteredHere ? 1 : -1;
      if (a.isBoss !== b.isBoss) return a.isBoss ? 1 : -1;
      // Slight preference for topics already started at this level (momentum) then module order
      if (a.streakHere !== b.streakHere) return b.streakHere - a.streakHere;
      if (a.hasWave1 !== b.hasWave1) return a.hasWave1 ? -1 : 1;
      return a.topic.moduleId - b.topic.moduleId;
    });
  }

  const preferredAngles: QuestionAngle[] = ['problem', 'flow', 'failure'];

  // Pick at most 1 fresh question per topic per sweep so daily feed stays diverse!
  for (const pass of [0, 1, 2]) {
    if (picked.length >= batchSize) break;
    for (const c of candidates) {
      if (picked.length >= batchSize) break;
      const prog = topicProgress[c.topic.id];
      const covered = new Set(prog?.levelMastery[focusLevel]?.coveredAngles ?? []);

      const pool = c.topic.questions.filter(isEligibleForward);
      if (!pool.length) continue;

      const scored = [...pool].sort((a, b) => {
        const score = (q: Question) => {
          let s = 0;
          if (!questionReviews[q.id]) s += 10;
          if (!covered.has(q.angle)) s += 6;
          if (q.angle === preferredAngles[pass % 3]) s += 3;
          // At L2+, gently bubble up interactive cards; at L0/L1 keep crisp standard questions first
          if (focusLevel !== 'layman' && focusLevel !== 'intern' && q.kind !== 'standard') s += 3;
          if (q.source === 'wave1') s += 2;
          return s;
        };
        return score(b) - score(a);
      });

      const chosen = scored[0];
      if (chosen) {
        picked.push(chosen.id);
        excluded.add(chosen.id);
      }
    }
  }

  // Final pass strictly within focusLevel (never crosses into another level!)
  if (picked.length < batchSize) {
    for (const q of levelQuestions) {
      if (picked.length >= batchSize) break;
      if (!excluded.has(q.id)) {
        picked.push(q.id);
        excluded.add(q.id);
      }
    }
  }

  return picked.slice(0, batchSize);
}
