import { describe, expect, it } from 'vitest';
import { ALL_QUESTIONS, ALL_TOPICS, ALL_VOCAB, BONUS_ESSAYS } from '../data/content';
import {
  applyAnswerToTopicProgress,
  buildDailyDeck,
  createInitialTopicProgress,
  shuffleQuestionChoices,
  updateQuestionSM2,
} from '../lib/learningEngine';
import { countActiveInLast7, getLast7Days } from '../lib/consistency';
import { defaultPersistedState } from '../lib/storage';
import { mergePersistedStates } from '../lib/cloudSync';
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

  it('gives all 55 topics (Modules 1–8) >=3 questions at every level with short L0 options', () => {
    expect(ALL_TOPICS.length).toBe(55);
    for (const t of ALL_TOPICS) {
      for (const lvl of LEVEL_ORDER) {
        const qs = t.questions.filter((q) => q.level === lvl);
        expect(qs.length, `${t.id}:${lvl}`).toBeGreaterThanOrEqual(3);
      }
      for (const q of t.questions.filter((x) => x.level === 'layman')) {
        for (const opt of q.options) {
          expect(opt.length, `${q.id}`).toBeLessThanOrEqual(78);
        }
      }
    }
  });

  it('caps due reviews at <=35% of daily batch and strictly isolates focusLevel to Modules 1–2', () => {
    const l3Reviews = Object.fromEntries(
      ALL_QUESTIONS.filter((q) => q.level === 'senior')
        .slice(0, 15)
        .map((q) => [q.id, updateQuestionSM2(undefined, q, 'wrong', '2026-12-27')])
    );
    const l0Reviews = Object.fromEntries(
      ALL_TOPICS.filter((t) => t.moduleId <= 2)
        .flatMap((t) => t.questions.filter((q) => q.level === 'layman'))
        .slice(0, 5)
        .map((q) => [q.id, updateQuestionSM2(undefined, q, 'wrong', '2026-12-27')])
    );
    const fakeReviews = { ...l3Reviews, ...l0Reviews };

    const deck = buildDailyDeck({
      topics: ALL_TOPICS,
      topicProgress: {},
      questionReviews: fakeReviews,
      batchSize: 7,
      focusLevel: 'layman',
      maxModuleId: 2,
      todayKey: '2026-12-27',
    });

    expect(deck.length).toBe(7);
    // ZERO L3 reviews or module 3+ topics may leak into an L0 Modules 1–2 deck!
    for (const id of deck) {
      const q = ALL_QUESTIONS.find((x) => x.id === id)!;
      expect(q.level).toBe('layman');
      const t = ALL_TOPICS.find((x) => x.id === q.topicId)!;
      expect(t.moduleId).toBeLessThanOrEqual(2);
    }
    const dueIncluded = deck.filter((id) => Boolean(fakeReviews[id])).length;
    expect(dueIncluded).toBeLessThanOrEqual(3);

    const bonus = buildDailyDeck({
      topics: ALL_TOPICS,
      topicProgress: {},
      questionReviews: fakeReviews,
      batchSize: 5,
      focusLevel: 'layman',
      maxModuleId: 2,
      excludeIds: deck,
      todayKey: '2026-12-27',
    });
    expect(bonus.length).toBe(5);
    expect(bonus.some((id) => deck.includes(id))).toBe(false);
    for (const id of bonus) {
      const q = ALL_QUESTIONS.find((x) => x.id === id)!;
      expect(q.level).toBe('layman');
      expect(ALL_TOPICS.find((x) => x.id === q.topicId)!.moduleId).toBeLessThanOrEqual(2);
    }
  });

  it('tracks forgiving rolling 7-day consistency without resetting on missed days', () => {
    const log = ['2026-12-21', '2026-12-22', '2026-12-24', '2026-12-25', '2026-12-27'];
    expect(countActiveInLast7(log, '2026-12-27')).toBe(5);
    expect(getLast7Days(log, '2026-12-27').length).toBe(7);
  });

  it('hides the Interview Prep tab by default unless enabled in settings', () => {
    expect(defaultPersistedState().settings.showInterviewTab).toBe(false);
  });

  it('scopes daily deck strictly to a single module when onlyModuleId is set', () => {
    const deck = buildDailyDeck({
      topics: ALL_TOPICS,
      topicProgress: {},
      questionReviews: {},
      batchSize: 7,
      focusLevel: 'layman',
      maxModuleId: 2,
      onlyModuleId: 2,
      todayKey: '2026-12-27',
    });
    expect(deck.length).toBe(7);
    for (const id of deck) {
      const q = ALL_QUESTIONS.find((x) => x.id === id)!;
      expect(q.level).toBe('layman');
      expect(ALL_TOPICS.find((t) => t.id === q.topicId)!.moduleId).toBe(2);
    }
  });

  it('merges local and remote sync states without losing mastery, dates, or SM-2 history', () => {
    const base = defaultPersistedState();
    const local = {
      ...base,
      activityLog: ['2026-12-25', '2026-12-27'],
      topicProgress: {
        dns: {
          topicId: 'dns',
          activeLevel: 'layman' as const,
          savedForDeepRead: false,
          levelMastery: {
            ...createInitialTopicProgress('dns', 'layman').levelMastery,
            layman: { streakCount: 2, coveredAngles: ['problem' as const, 'flow' as const], mastered: false },
          },
        },
      },
      questionReviews: {
        'm2-dns-l0-p': {
          questionId: 'm2-dns-l0-p',
          topicId: 'dns',
          repetitionCount: 2,
          intervalDays: 4,
          easinessFactor: 2.5,
          nextReviewDate: '2026-12-31',
          lastOutcome: 'confident-correct' as const,
          timesSeen: 3,
          timesMissed: 0,
        },
      },
    };
    const remote = {
      ...base,
      activityLog: ['2026-12-26', '2026-12-27'],
      topicProgress: {
        dns: {
          topicId: 'dns',
          activeLevel: 'intern' as const,
          savedForDeepRead: true,
          levelMastery: {
            ...createInitialTopicProgress('dns', 'layman').levelMastery,
            layman: { streakCount: 3, coveredAngles: ['failure' as const], mastered: true },
          },
        },
      },
      questionReviews: {
        'm2-dns-l0-p': {
          questionId: 'm2-dns-l0-p',
          topicId: 'dns',
          repetitionCount: 1,
          intervalDays: 1,
          easinessFactor: 2.3,
          nextReviewDate: '2026-12-28',
          lastOutcome: 'wrong' as const,
          timesSeen: 1,
          timesMissed: 1,
        },
      },
    };

    const merged = mergePersistedStates(local, remote, 1000, 2000);
    expect(merged.activityLog).toEqual(['2026-12-25', '2026-12-26', '2026-12-27']);
    expect(merged.topicProgress.dns.levelMastery.layman.mastered).toBe(true);
    expect(merged.topicProgress.dns.levelMastery.layman.streakCount).toBe(3);
    expect(merged.topicProgress.dns.levelMastery.layman.coveredAngles.sort()).toEqual(['failure', 'flow', 'problem']);
    expect(merged.topicProgress.dns.savedForDeepRead).toBe(true);
    // Keep higher timesSeen SM-2 entry (local: 3 vs remote: 1)
    expect(merged.questionReviews['m2-dns-l0-p'].timesSeen).toBe(3);
  });

  it('schedules 3d then 7d on confident-correct SM-2 and preserves correct answer when shuffling options', () => {
    const first = updateQuestionSM2(undefined, sampleQ, 'confident-correct', '2026-12-29');
    expect(first.intervalDays).toBe(3);
    expect(first.nextReviewDate).toBe('2027-01-01');

    const second = updateQuestionSM2(first, sampleQ, 'confident-correct', '2027-01-01');
    expect(second.intervalDays).toBe(7);
    expect(second.nextReviewDate).toBe('2027-01-08');

    const expectedText = sampleQ.options[sampleQ.correctIndex];
    for (let i = 0; i < 10; i++) {
      const shuffled = shuffleQuestionChoices(sampleQ);
      expect(shuffled.options.length).toBe(sampleQ.options.length);
      expect(shuffled.options[shuffled.correctIndex]).toBe(expectedText);
    }
  });
});
