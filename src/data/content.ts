import rawTopics from './generated/topics.json';
import rawBonusEssays from './generated/bonusEssays.json';
import type { BonusEssay, Question, Topic, VocabTerm } from '../types/archdeck';

export const ALL_TOPICS: Topic[] = rawTopics as unknown as Topic[];
export const BONUS_ESSAYS: BonusEssay[] = rawBonusEssays as unknown as BonusEssay[];

export const TOPIC_MAP: Record<string, Topic> = Object.fromEntries(
  ALL_TOPICS.map((t) => [t.id, t])
);

export const ALL_QUESTIONS: Question[] = ALL_TOPICS.flatMap((t) => t.questions);

export const QUESTION_MAP: Record<string, Question> = Object.fromEntries(
  ALL_QUESTIONS.map((q) => [q.id, q])
);

export const ALL_VOCAB: VocabTerm[] = ALL_TOPICS.flatMap((t) => t.vocab);

// Build fast case-insensitive lookup prioritizing longer multi-word terms first
const vocabByKey = new Map<string, VocabTerm>();
for (const v of ALL_VOCAB) {
  const full = v.term.toLowerCase();
  if (!vocabByKey.has(full)) vocabByKey.set(full, v);
  const base = v.term.split('(')[0].trim().toLowerCase();
  if (base.length >= 4 && !vocabByKey.has(base)) {
    vocabByKey.set(base, v);
  }
}

export function findVocabTerm(name: string): VocabTerm | undefined {
  const key = name.trim().toLowerCase();
  return vocabByKey.get(key) || vocabByKey.get(key.split('(')[0].trim());
}

export const MODULES = Array.from(
  ALL_TOPICS.reduce((map, t) => {
    if (!map.has(t.moduleId)) {
      map.set(t.moduleId, { id: t.moduleId, title: t.category, topics: [] as Topic[] });
    }
    map.get(t.moduleId)!.topics.push(t);
    return map;
  }, new Map<number, { id: number; title: string; topics: Topic[] }>())
    .values()
).sort((a, b) => a.id - b.id);

export const HIGHLIGHT_VOCAB_LIST: VocabTerm[] = (() => {
  // Handpicked high-signal terms so inline matching stays crisp & fast without over-underlining common words
  const seen = new Set<string>();
  const curated: VocabTerm[] = [];
  const skip = new Set(['term', 'time', 'node', 'data', 'logs', 'keys', 'hash', 'read', 'write', 'cache', 'index', 'queue', 'locks', 'proxy', 'shard', 'quorum', 'batch', 'alert']);
  for (const v of ALL_VOCAB) {
    const base = v.term.split('(')[0].trim();
    const low = base.toLowerCase();
    if (base.length < 7 || skip.has(low) || seen.has(low)) continue;
    // Prefer 2+ word terms or iconic technical names
    if (base.includes(' ') || ['singleflight', 'debezium', 'redlock', 'snowflake', 'anycast', 'memcached', 'wal', 'mvcc', 'pacelc', 'idempotency', 'hyperloglog', 'bloom'].some((k) => low.includes(k))) {
      seen.add(low);
      curated.push({ ...v, term: base });
    }
  }
  return curated.sort((a, b) => b.term.length - a.term.length).slice(0, 140);
})();
