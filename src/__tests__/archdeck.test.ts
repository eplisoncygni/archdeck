import { describe, expect, it } from 'vitest';
import { ALL_QUESTIONS, ALL_TOPICS, ALL_VOCAB, BONUS_ESSAYS } from '../data/content';
import {
  applyAnswerToTopicProgress,
  buildDailyDeck,
  createInitialTopicProgress,
  updateQuestionSM2,
} from '../lib/learningEngine';
import { countActiveInLast7, getLast7Days } from '../lib/consistency';
import { LEVEL_ORDER } from '../types/archdeck';

describe('ArchDeck Content Integrity & De-Biasing', () => {
  it('bundles all 55 topics and bonus byte-size essays with complete 01-07 essays & vocab', () => {
    expect(ALL_TOPICS.length).toBe(55);
    expect(BONUS_ESSAYS.length).toBe(6);
    expect(ALL_VOCAB.length).toBeGreaterThanOrEqual(390);

    for (const t of ALL_TOPICS) {
      expect(t.essay.title.length).toBeGreaterThan(0);
      expect(t.essay.oneSentenceSummary.length).toBeGreaterThan(0);
      expect(t.essay.problemParagraphs.length).toBeGreaterThan(0);
      expect(t.ste100).toBeTruthy();
      for (const lvl of LEVEL_ORDER) {
        expect(t.questions.some((q) => q.level === lvl)).toBe(true);
      }
      for (const v of t.vocab) {
        expect(v.whyItMatters.length).toBeGreaterThan(0);
      }
    }
  });

  it('removes hardcoded "Distributed Cache" node labels from non-caching topics', () => {
    const offenders: string[] = [];
    for (const t of ALL_TOPICS) {
      if (t.id === 'caching') continue;
      for (const sp of t.simulatorPatterns) {
        if (sp.graph.nodes.some((n) => n.label === 'Distributed Cache')) {
          offenders.push(`${t.id}:${sp.id}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it('de-biases MCQ answer positions (18%-32% each) and longest-option tell (<45%)', () => {
    const mcqs = ALL_QUESTIONS.filter((q) => q.kind !== 'tap-bottleneck');
    const dist = [0, 0, 0, 0];
    let longestOk = 0;

    for (const q of mcqs) {
      dist[q.correctIndex] += 1;
      const maxLen = Math.max(...q.options.map((o) => o.length));
      if (q.options[q.correctIndex].length === maxLen) longestOk += 1;
    }

    for (let i = 0; i < 4; i++) {
      const pct = dist[i] / mcqs.length;
      expect(pct).toBeGreaterThanOrEqual(0.18);
      expect(pct).toBeLessThanOrEqual(0.32);
    }
    expect(longestOk / mcqs.length).toBeLessThan(0.45);
  });
});

describe('ArchDeck Learning Engine, Streak Freeze & SM-2', () => {
  const sampleQ = ALL_TOPICS[0].questions[0];

  it('promotes level after 3 confident correct answers', () => {
    let prog = createInitialTopicProgress(sampleQ.topicId, sampleQ.level);
    let lastPromoted = null;
    for (let i = 0; i < 3; i++) {
      const res = applyAnswerToTopicProgress(prog, { ...sampleQ, angle: (['problem', 'flow', 'failure'] as const)[i] }, 'confident-correct');
      prog = res.progress;
      lastPromoted = res.promotedTo;
    }
    expect(prog.levelMastery[sampleQ.level].mastered).toBe(true);
    if (sampleQ.level !== 'staff') {
      expect(lastPromoted).not.toBeNull();
    }
  });

  it('freezes streak (+0) on lucky-guess and partial-poison-miss without resetting', () => {
    let prog = createInitialTopicProgress(sampleQ.topicId, sampleQ.level);
    prog = applyAnswerToTopicProgress(prog, sampleQ, 'confident-correct').progress;
    prog = applyAnswerToTopicProgress(prog, sampleQ, 'confident-correct').progress;
    expect(prog.levelMastery[sampleQ.level].streakCount).toBe(2);

    const lucky = applyAnswerToTopicProgress(prog, sampleQ, 'lucky-guess');
    expect(lucky.streakDelta).toBe(0);
    expect(lucky.progress.levelMastery[sampleQ.level].streakCount).toBe(2);

    const poison = applyAnswerToTopicProgress(lucky.progress, sampleQ, 'partial-poison-miss');
    expect(poison.streakDelta).toBe(0);
    expect(poison.progress.levelMastery[sampleQ.level].streakCount).toBe(2);

    const sm2Lucky = updateQuestionSM2(undefined, sampleQ, 'lucky-guess', '2026-12-27');
    expect(sm2Lucky.intervalDays).toBe(1);
    expect(sm2Lucky.nextReviewDate).toBe('2026-12-28');
  });

  it('resets streak to 0 and queues immediate review on wrong or not-sure', () => {
    let prog = createInitialTopicProgress(sampleQ.topicId, sampleQ.level);
    prog = applyAnswerToTopicProgress(prog, sampleQ, 'confident-correct').progress;
    const missed = applyAnswerToTopicProgress(prog, sampleQ, 'wrong');
    expect(missed.streakDelta).toBe(-1);
    expect(missed.progress.levelMastery[sampleQ.level].streakCount).toBe(0);

    const sm2Miss = updateQuestionSM2(undefined, sampleQ, 'not-sure', '2026-12-27');
    expect(sm2Miss.intervalDays).toBe(0);
    expect(sm2Miss.nextReviewDate).toBe('2026-12-27');
  });

  it('caps due reviews at <=35% of daily batch and supports +5 bonus batches cleanly', () => {
    const fakeReviews = Object.fromEntries(
      ALL_QUESTIONS.slice(0, 20).map((q) => [
        q.id,
        updateQuestionSM2(undefined, q, 'wrong', '2026-12-27'),
      ])
    );

    const deck = buildDailyDeck({
      topics: ALL_TOPICS,
      topicProgress: {},
      questionReviews: fakeReviews,
      batchSize: 7,
      baseline: 'layman',
      todayKey: '2026-12-27',
    });

    expect(deck.length).toBe(7);
    const dueIncluded = deck.filter((id) => Boolean(fakeReviews[id])).length;
    expect(dueIncluded).toBeLessThanOrEqual(3);

    const bonus = buildDailyDeck({
      topics: ALL_TOPICS,
      topicProgress: {},
      questionReviews: fakeReviews,
      batchSize: 5,
      baseline: 'layman',
      excludeIds: deck,
      todayKey: '2026-12-27',
    });
    expect(bonus.length).toBe(5);
    expect(bonus.some((id) => deck.includes(id))).toBe(false);
  });

  it('tracks forgiving rolling 7-day consistency without resetting on missed days', () => {
    const log = ['2026-12-21', '2026-12-22', '2026-12-24', '2026-12-25', '2026-12-27'];
    expect(countActiveInLast7(log, '2026-12-27')).toBe(5);
    expect(getLast7Days(log, '2026-12-27').length).toBe(7);
  });
});
