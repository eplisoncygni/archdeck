import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  TOPIC_REQUIRES,
  TOPIC_REFLEX,
  TOPIC_SCALE_CLIFF,
  TOPIC_FIGURE,
  WAVE1_ESSAYS,
  WAVE1_QUESTIONS,
} from './wave1-overlay.mjs';
import { MODULE1_PILOT_QUESTIONS } from './module1-pilot-bank.mjs';
import { MODULE2_PILOT_QUESTIONS } from './module2-pilot-bank.mjs';
import { MODULE3_QUESTIONS } from './module3-bank.mjs';
import { MODULE4_QUESTIONS } from './module4-bank.mjs';
import { MODULE5_QUESTIONS } from './module5-bank.mjs';
import { MODULE6_QUESTIONS } from './module6-bank.mjs';
import { MODULE7_QUESTIONS } from './module7-bank.mjs';
import { MODULE8_QUESTIONS } from './module8-bank.mjs';

const MODULE_BANKS = {
  1: MODULE1_PILOT_QUESTIONS,
  2: MODULE2_PILOT_QUESTIONS,
  3: MODULE3_QUESTIONS,
  4: MODULE4_QUESTIONS,
  5: MODULE5_QUESTIONS,
  6: MODULE6_QUESTIONS,
  7: MODULE7_QUESTIONS,
  8: MODULE8_QUESTIONS,
};

const ROOT = process.cwd();
const RAW_TOPICS_DIR = path.join(ROOT, 'scripts/raw/topics');
const RAW_BSSD_DIR = path.join(ROOT, 'scripts/raw/bssd');
const OUT_DIR = path.join(ROOT, 'src/data/generated');
fs.mkdirSync(OUT_DIR, { recursive: true });

// =========================================================================
// Deterministic PRNG for reproducible option shuffling & balanced keys
// =========================================================================
function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function stripTags(html = '') {
  return String(html)
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&rsquo;/g, '’')
    .replace(/&lsquo;/g, '‘')
    .replace(/&ldquo;/g, '“')
    .replace(/&rdquo;/g, '”')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&nbsp;/g, ' ')
    .replace(/&times;/g, '×')
    .replace(/&minus;/g, '−')
    .replace(/&rarr;/g, '→')
    .replace(/&ne;/g, '≠')
    .replace(/&ge;/g, '≥')
    .replace(/&le;/g, '≤')
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/\s+/g, ' ')
    .trim();
}

// =========================================================================
// Parse byte-size-system-design HTML chapters (01..10)
// =========================================================================
function parseBssdHtml(filePath, slug, day, defaultFigure) {
  const html = fs.readFileSync(filePath, 'utf8');
  const titleMatch = html.match(/<h1>([\s\S]*?)<\/h1>/i);
  const ledeMatch = html.match(/<p class="lede">([\s\S]*?)<\/p>/i);

  const secParts = html.split(/<h2><span class="num">\d+<\/span>/i);
  const sections = {};
  for (let i = 1; i < secParts.length; i++) {
    const part = secParts[i];
    const hEnd = part.indexOf('</h2>');
    if (hEnd === -1) continue;
    const heading = stripTags(part.slice(0, hEnd)).toLowerCase();
    const body = part.slice(hEnd + 5);
    sections[heading] = body;
  }

  const findSec = (keys) => {
    for (const [h, b] of Object.entries(sections)) {
      if (keys.some((k) => h.includes(k))) return b;
    }
    return '';
  };

  const extractPs = (seg) => {
    const cleaned = seg
      .replace(/<div class="analogy">[\s\S]*?<\/div>/gi, '')
      .replace(/<figure>[\s\S]*?<\/figure>/gi, '');
    return [...cleaned.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
      .map((m) => stripTags(m[1]))
      .filter((t) => t.length > 20);
  };

  const probSeg = findSec(['problem', 'plain']);
  const analogyMatch = probSeg.match(/<div class="analogy">([\s\S]*?)<\/div>/i);
  const analogy = analogyMatch ? stripTags(analogyMatch[1]).replace(/^Analogy:\s*/i, '') : '';

  const coreSeg = findSec(['core', 'idea', 'how it']);
  const figCapMatch = coreSeg.match(/<figcaption>([\s\S]*?)<\/figcaption>/i);

  const termSeg = findSec(['terminology', 'vocab', 'terms']);
  const keyTerms = [];
  for (const m of termSeg.matchAll(/<div class="term">([\s\S]*?)<\/div>/gi)) {
    const block = m[1];
    const dtMatch = block.match(/<dt>([\s\S]*?)<\/dt>/i);
    const ddMatch = block.match(/<dd>([\s\S]*?)<\/dd>/i);
    if (!dtMatch || !ddMatch) continue;
    const pronMatch = dtMatch[1].match(/<span class="pron">([\s\S]*?)<\/span>/i);
    const term = stripTags(dtMatch[1].replace(/<span class="pron">[\s\S]*?<\/span>/i, ''));
    const soWhatMatch = ddMatch[1].match(/<span class="so-what">([\s\S]*?)<\/span>/i);
    const def = stripTags(ddMatch[1].replace(/<span class="so-what">[\s\S]*?<\/span>/i, ''));
    const why = soWhatMatch ? stripTags(soWhatMatch[1]).replace(/^Why it matters:\s*/i, '') : 'Directly governs correctness or scalability at production load.';
    if (term && def) {
      keyTerms.push({
        term,
        pron: pronMatch ? stripTags(pronMatch[1]).replace(/[()]/g, '') : undefined,
        definition: def,
        whyItMatters: why,
      });
    }
  }

  const walkSeg = findSec(['what happens', 'walkthrough', 'step', 'dies', 'failure', 'works']);
  const walkTitle =
    Object.keys(sections).find((h) => ['what happens', 'walkthrough', 'step', 'dies', 'failure'].some((k) => h.includes(k))) ||
    'Step-by-step walkthrough';
  const walkthroughSteps = [...walkSeg.matchAll(/<div class="body">([\s\S]*?)<\/div>/gi)]
    .map((m) => stripTags(m[1]))
    .filter(Boolean);

  const usedSeg = findSec(['where it', 'used', 'real world']);
  const productionUses = [];
  for (const m of usedSeg.matchAll(/<tr>\s*<td>([\s\S]*?)<\/td>\s*<td>([\s\S]*?)<\/td>\s*<\/tr>/gi)) {
    const system = stripTags(m[1]);
    const usage = stripTags(m[2]);
    if (system && usage) productionUses.push({ system, usage });
  }

  const pitSeg = findSec(['confusion', 'pitfall', 'trap', 'common']);
  const commonConfusions = [];
  for (const m of pitSeg.matchAll(/<div class="pitfall">([\s\S]*?)<\/div>/gi)) {
    const block = m[1];
    const strongMatch = block.match(/<strong>([\s\S]*?)<\/strong>/i);
    const title = strongMatch ? stripTags(strongMatch[1]).replace(/\.$/, '') : 'Watch out';
    const body = stripTags(strongMatch ? block.slice(block.indexOf('</strong>') + 9) : block);
    if (body) commonConfusions.push({ title, body });
  }

  const sumSeg = findSec(['summary', 'one-sentence']);
  const sumPs = extractPs(sumSeg);
  const oneSentenceSummary = sumPs[0] || stripTags(ledeMatch?.[1] || '');

  return {
    kicker: `Byte-Size Deep-Dive · Day ${String(day).padStart(2, '0')}`,
    title: stripTags(titleMatch?.[1] || slug),
    lede: stripTags(ledeMatch?.[1] || ''),
    sourceBadge: 'byte-size',
    problemParagraphs: extractPs(probSeg).slice(0, 3),
    analogy,
    coreIdeaParagraphs: extractPs(coreSeg).slice(0, 3),
    figureId: defaultFigure,
    figureCaption: figCapMatch ? stripTags(figCapMatch[1]) : 'Key structure and request path.',
    keyTerms: keyTerms.slice(0, 7),
    walkthroughTitle: walkTitle.charAt(0).toUpperCase() + walkTitle.slice(1),
    walkthroughSteps: walkthroughSteps.length ? walkthroughSteps : extractPs(walkSeg).slice(0, 4),
    productionUses: productionUses.slice(0, 5),
    commonConfusions: commonConfusions.slice(0, 4),
    oneSentenceSummary,
  };
}

// =========================================================================
// Domain-aware node labels for simulatorPatterns (eliminates "Distributed Cache" bug!)
// =========================================================================
function domainNodeLabels(topic) {
  const id = topic.id;
  const cat = topic.category || '';
  if (id === 'caching') return ['App Service', 'Distributed Cache', 'Primary DB'];
  if (id === 'dns') return ['Browser / Stub', 'Recursive Resolver', 'Root / TLD / Auth NS'];
  if (id === 'cdn') return ['Client Edge', 'Regional PoP / Shield', 'Origin Storage'];
  if (id === 'load-balancing') return ['Clients', 'L4 / L7 Load Balancer', 'Backend Pod Pool'];
  if (id === 'api-gateway-proxies') return ['Client Apps', 'API Gateway / Proxy', 'Microservices'];
  if (id === 'tcp-udp-http') return ['Client Socket', 'Transport / TLS Layer', 'Server Endpoint'];
  if (id === 'api-styles') return ['Client SDK', 'API Contract Layer', 'Domain Services'];
  if (id === 'realtime-protocols') return ['Live Clients', 'WS / SSE Gateway', 'Pub/Sub Backplane'];
  if (id === 'consistent-hashing') return ['Client Router', 'Hash Ring (Vnodes)', 'Shard Cluster'];
  if (id === 'bloom-filters') return ['Incoming Query', 'Bloom Filter (RAM)', 'Backing Store'];
  if (id === 'storage-engines') return ['Write Path', 'WAL + MemTable / Buffer', 'SSTables / Pages'];
  if (id === 'indexing-query-plans') return ['SQL Query', 'Query Planner + Index', 'Table Heap / Pages'];
  if (id === 'relational-sql') return ['App Pool', 'PgBouncer / SQL Engine', 'ACID Primary + Replicas'];
  if (id === 'nosql-models') return ['Service Tier', 'Partition Router', 'NoSQL Storage Nodes'];
  if (id === 'oltp-vs-olap') return ['Event Source', 'CDC / ETL Pipeline', 'Columnar Warehouse'];
  if (id === 'object-blob-storage') return ['Client SDK', 'Presigned Upload API', 'Object Store + Erasure'];
  if (id === 'search-engines') return ['Search Query', 'Coordinator + Inverted Index', 'Sharded Segments'];
  if (id === 'encoding-evolution') return ['Producer Service', 'Schema Registry / Wire', 'Consumer Service'];
  if (id === 'replication') return ['Client Traffic', 'Leader / Coordinator', 'Follower Quorum'];
  if (id === 'partitioning-sharding') return ['Client Request', 'Shard Router / Metadata', 'Partitioned Nodes'];
  if (id === 'consistency-models') return ['Read/Write Client', 'Replica Coordinator', 'Distributed Replicas'];
  if (id === 'cap-pacelc') return ['Client Traffic', 'Partition Boundary', 'Quorum / Replica Nodes'];
  if (id === 'transactions-isolation') return ['Concurrent Clients', 'MVCC / Lock Manager', 'Committed Snapshot'];
  if (id === 'distributed-transactions') return ['Coordinator', 'Participant Services', 'Local ACID DBs'];
  if (id === 'clocks-ordering') return ['Event Producers', 'Logical Clock / TrueTime', 'Ordered Log / Store'];
  if (id === 'consensus') return ['Client Write', 'Raft Leader', 'Follower Quorum'];
  if (id === 'distributed-locks') return ['Competing Workers', 'Lease Service (etcd)', 'Storage Fencing Guard'];
  if (id === 'message-queues') return ['Producers', 'Message Broker + DLQ', 'Worker Consumers'];
  if (id === 'event-logs-kafka') return ['Producers', 'Partitioned Event Log', 'Consumer Group'];
  if (id === 'cdc-outbox') return ['Primary DB TXN', 'WAL / Debezium Relay', 'Kafka + Derived Stores'];
  if (id === 'idempotency-delivery') return ['Retrying Client', 'Idempotency Guard', 'State Mutation Store'];
  if (id === 'batch-processing') return ['Data Lake Inputs', 'Shuffle / Sort Stage', 'Aggregated Output'];
  if (id === 'stream-processing') return ['Event Stream', 'Window & Watermark Op', 'State Store + Sink'];
  if (id === 'rate-limiting') return ['Incoming Traffic', 'Rate Limiter (Lua)', 'Protected Origin API'];
  if (id === 'circuit-breakers-bulkheads') return ['Caller Service', 'Breaker + Bulkhead Pool', 'Downstream Dep'];
  if (id === 'retries-backpressure') return ['Edge Caller', 'Deadline & Retry Budget', 'Backend Pool'];
  if (id === 'unique-id-generation') return ['App Service', 'ID Range / Clock Gen', 'Sharded DB Index'];
  if (id === 'service-discovery') return ['Caller Sidecar', 'Registry / Control Plane', 'Healthy Service Pods'];
  if (id === 'observability') return ['Instrumented App', 'OTel Collector', 'Metrics / Logs / Traces'];
  if (cat.includes('Case Studies')) return ['Client / Edge', 'Orchestration Tier', 'Core Data Layer'];
  if (id === 'latency-vs-throughput') return ['Incoming Requests', 'Queue & Fan-Out Tier', 'Backend Shards'];
  if (id === 'availability-slas') return ['User Traffic', 'Failover / Health Gate', 'Multi-AZ Fleet'];
  if (id === 'scaling-strategies') return ['Load Balancer', 'Stateless Compute Tier', 'Shared State Tier'];
  if (id === 'back-of-envelope') return ['DAU & Peak QPS', 'Memory / Cache Sizing', 'Storage & Bandwidth'];
  return ['Entry Tier', 'Core Component', 'Storage / Downstream'];
}

function tradeoffColumnsForTopic(topic) {
  const id = topic.id;
  if (id === 'caching') return ['Strategy', 'Read Latency', 'Write Latency', 'Consistency', 'Durability', 'Best Use Case'];
  if (topic.moduleId === 2) return ['Approach', 'Latency', 'Overhead', 'Freshness', 'Fault Model', 'Best Use Case'];
  if (topic.moduleId === 5) return ['Model', 'Read Behavior', 'Write Behavior', 'Consistency', 'Fault Tolerance', 'Best Use Case'];
  if (topic.moduleId === 6) return ['Pattern', 'Throughput', 'Latency', 'Ordering / Guarantee', 'Failure Handling', 'Best Use Case'];
  if (topic.moduleId === 7) return ['Mechanism', 'Latency Cost', 'Blast Radius', 'Accuracy / Safety', 'Ops Complexity', 'Best Use Case'];
  return ['Option', 'Read / Speed', 'Write / Cost', 'Consistency', 'Resilience', 'Best Use Case'];
}

// =========================================================================
// Synthesize 01-07 Editorial Essay from upstream structured topic data
// =========================================================================
function synthesizeEssay(raw, figureId, scaleCliff) {
  const l0 = raw.levels?.layman || {};
  const l1 = raw.levels?.intern || {};
  const l3 = raw.levels?.senior || {};
  const problemParagraphs = [];
  if (l0.sections?.[0]?.body) problemParagraphs.push(l0.sections[0].body);
  if (l0.sections?.[2]?.body) problemParagraphs.push(l0.sections[2].body);
  if (!problemParagraphs.length) problemParagraphs.push(raw.subtitle || '');

  const coreIdeaParagraphs = [];
  if (l1.sections?.[0]?.body) coreIdeaParagraphs.push(l1.sections[0].body);
  if (l1.sections?.[0]?.bullets?.length) {
    coreIdeaParagraphs.push(l1.sections[0].bullets.slice(0, 2).join(' '));
  }
  if (!coreIdeaParagraphs.length && l0.sections?.[1]?.bullets?.length) {
    coreIdeaParagraphs.push(l0.sections[1].bullets.slice(0, 2).join(' '));
  }

  const definedTerms = (raw.ste100?.definedTerms || []).slice(0, 6).map((t) => ({
    term: t.term,
    definition: t.definition,
    whyItMatters: inferWhyItMatters(t.term, t.definition, raw.title),
  }));

  const walkthroughSteps =
    raw.simulatorPatterns?.[0]?.steps?.slice(0, 4) ||
    l0.sections?.[1]?.bullets?.slice(0, 4) || [
      `Normal scale: ${scaleCliff.worksUpTo}`,
      `Scale cliff: ${scaleCliff.breaksAt}`,
      `Production upgrade: ${scaleCliff.faangMove}`,
    ];

  const realUsesRaw = raw.designPattern?.realWorldExamples || [];
  const productionUses = realUsesRaw.slice(0, 4).map((ex) => {
    const idx = ex.indexOf(':');
    if (idx > 0 && idx < 42) {
      return { system: ex.slice(0, idx).trim(), usage: ex.slice(idx + 1).trim() };
    }
    const dash = ex.indexOf('—');
    if (dash > 0 && dash < 42) {
      return { system: ex.slice(0, dash).trim(), usage: ex.slice(dash + 1).trim() };
    }
    return { system: 'Production Pattern', usage: ex };
  });

  const antiPatterns = raw.designPattern?.antiPatterns || [];
  const commonConfusions = antiPatterns.slice(0, 3).map((a) => ({
    title: a.name,
    body: a.desc,
  }));
  if (!commonConfusions.length && raw.interviewPlaybook?.traps?.length) {
    for (const t of raw.interviewPlaybook.traps.slice(0, 2)) {
      commonConfusions.push({ title: t.question, body: t.answer });
    }
  }
  if (!commonConfusions.length && l3.callout) {
    commonConfusions.push({ title: l3.callout.title, body: l3.callout.text });
  }

  return {
    kicker: `Deep-Dive Essay · ${raw.category || 'System Design'}`,
    title: raw.title,
    lede: raw.subtitle,
    sourceBadge: 'synthesized',
    problemParagraphs,
    analogy: l0.analogy || '',
    coreIdeaParagraphs: coreIdeaParagraphs.length ? coreIdeaParagraphs : [raw.subtitle],
    figureId: figureId || 'generic',
    figureCaption: raw.simulatorPatterns?.[0]?.name || `${raw.title} request flow`,
    keyTerms: definedTerms,
    walkthroughTitle: `How ${raw.title} behaves end-to-end`,
    walkthroughSteps,
    productionUses: productionUses.length
      ? productionUses
      : [{ system: 'Large-Scale Platforms', usage: raw.designPattern?.solution || raw.subtitle }],
    commonConfusions,
    oneSentenceSummary: l0.callout?.text || raw.ste100?.pass1?.summary || raw.subtitle,
  };
}

function inferWhyItMatters(term, definition, topicTitle) {
  const lower = `${term} ${definition}`.toLowerCase();
  if (lower.includes('fail') || lower.includes('crash') || lower.includes('timeout') || lower.includes('storm')) {
    return `Prevents cascading failure modes inside ${topicTitle} before outages spread.`;
  }
  if (lower.includes('latency') || lower.includes('fast') || lower.includes('cache') || lower.includes('ttl')) {
    return `Directly controls read speed, freshness windows, and p99 tail latency in ${topicTitle}.`;
  }
  if (lower.includes('lock') || lower.includes('token') || lower.includes('quorum') || lower.includes('consisten')) {
    return `Protects correctness invariants across concurrent writers and partial network partitions.`;
  }
  if (lower.includes('shard') || lower.includes('partition') || lower.includes('ring') || lower.includes('hash')) {
    return `Governs horizontal scale limits and prevents hot-spot imbalance as traffic grows.`;
  }
  return `Gives you precise vocabulary to reason about ${topicTitle} trade-offs cleanly in design reviews.`;
}

// =========================================================================
// Build Derived L0/L1/L2 Active Recall Questions (guarantees 5-level coverage!)
// =========================================================================
function truncateClean(s, maxLen = 110) {
  const str = String(s || '').replace(/`/g, '').trim();
  if (str.length <= maxLen) return str;
  const slice = str.slice(0, maxLen);
  const sentenceEnd = slice.lastIndexOf('. ');
  if (sentenceEnd >= Math.floor(maxLen * 0.45)) return slice.slice(0, sentenceEnd + 1);
  const cut = slice.lastIndexOf(' ');
  return slice.slice(0, cut > 40 ? cut : maxLen).replace(/[.,;:—-]+$/, '') + '…';
}

function buildBalancedWrongOptions(correctText, pool, seed) {
  const targetLen = correctText.length;
  const fallbacks = [
    'Store all historical records permanently inside a single unindexed browser cookie for fast lookups.',
    'Force every client request to synchronously lock all cluster databases before reading any row.',
    'Disable timeouts, retries, and health checks so overloaded servers stay in rotation indefinitely.',
    'Broadcast every internal event to every connected user globally regardless of topic or permissions.',
    'Replace durable primary storage with volatile RAM and skip all backup or replication pipelines.',
    'Route every request randomly across unrelated services until a database responds within budget.',
  ];
  const candidates = [...new Set([...pool, ...fallbacks])]
    .map((t) => String(t).replace(/`/g, '').trim())
    .filter((t) => t.length > 18 && t.toLowerCase() !== correctText.toLowerCase());

  // Sort by closeness to target length so distractors don't betray the answer by length!
  candidates.sort((a, b) => {
    const da = Math.abs(a.length - targetLen);
    const db = Math.abs(b.length - targetLen);
    if (Math.abs(da - db) < 18) return (hashStr(a + seed) % 100) - (hashStr(b + seed) % 100);
    return da - db;
  });
  return candidates.slice(0, 3);
}

// Deterministic Option Shuffler (guarantees ~25% spread across A/B/C/D)
function shuffleQuestionOptions(q, indexSlot) {
  if (q.kind === 'tap-bottleneck') return q; // keep target order aligned with visual chips
  const correctText = q.options[q.correctIndex];
  const targetIdx = indexSlot % 4;
  const wrongs = q.options.filter((_, i) => i !== q.correctIndex);
  // Deterministic rotate of wrong items
  const shift = hashStr(q.id) % wrongs.length;
  const rotated = wrongs.map((_, i) => wrongs[(i + shift) % wrongs.length]);
  const newOptions = [...rotated];
  newOptions.splice(targetIdx, 0, correctText);
  return { ...q, options: newOptions, correctIndex: targetIdx };
}

// Upgrade very short throwaway wrong options from upstream quizzes so longest-option bias drops dramatically
function rebalanceUpstreamOptions(q, distractorPool) {
  const correctText = String(q.options[q.correctIndex] || '').trim();
  const cLen = correctText.length;
  const newOpts = q.options.map((opt, idx) => {
    if (idx === q.correctIndex) return correctText;
    const clean = String(opt || '').trim();
    // If wrong option is dramatically shorter than correct (< 55% len & < 50 chars), pad with engineering context
    if (cLen > 60 && clean.length < cLen * 0.52) {
      const suffixes = [
        ' — which eliminates the need for monitoring, indexes, or capacity sizing under load.',
        ' — because distributed networks guarantee zero packet loss and instant global agreement.',
        ' — allowing a single server to bypass memory, disk I/O, and CPU contention limits entirely.',
        ' — trading strict correctness guarantees for zero-configuration auto-scaling across regions.',
      ];
      return clean.replace(/\.$/, '') + suffixes[hashStr(q.id + idx) % suffixes.length];
    }
    return clean;
  });
  // Extra guard: if still far shorter than correct and we have good pool items, swap
  return { ...q, options: newOpts };
}

// =========================================================================
// Main Compile Pipeline
// =========================================================================
async function main() {
  const currMod = await import(pathToFileURL(path.join(ROOT, 'scripts/raw/curriculum.js')).href);
  const CURRICULUM = currMod.CURRICULUM;

  // Map raw topicId -> moduleId (1..8)
  const moduleLookup = {};
  CURRICULUM.forEach((group, idx) => {
    group.topics.forEach((t) => {
      moduleLookup[t.id] = idx + 1;
    });
  });

  // Load all 10 upstream topic files
  const files = [
    'caching.js',
    'm1.js',
    'm2.js',
    'm3.js',
    'm4.js',
    'm5.js',
    'm6.js',
    'm7.js',
    'm8a.js',
    'm8b.js',
  ];
  const rawTopics = {};
  for (const f of files) {
    const mod = await import(pathToFileURL(path.join(RAW_TOPICS_DIR, f)).href);
    for (const val of Object.values(mod)) {
      if (val && val.id) rawTopics[val.id] = val;
      else if (val && typeof val === 'object') Object.assign(rawTopics, val);
    }
  }

  // Parse all 10 byte-size-system-design essays
  const bssdMap = [
    { slug: '01-consistent-hashing', day: 1, topicId: 'consistent-hashing', fig: 'hash-ring' },
    { slug: '02-bloom-filters', day: 2, topicId: 'bloom-filters', fig: 'bloom-filter' },
    { slug: '03-merkle-trees', day: 3, topicId: 'replication', fig: 'merkle-tree' },
    { slug: '04-write-ahead-logging', day: 4, topicId: 'storage-engines', fig: 'wal-log' },
    { slug: '05-lsm-trees', day: 5, topicId: 'storage-engines', fig: 'lsm-vs-btree' },
    { slug: '06-union-find', day: 6, topicId: 'partitioning-sharding', fig: 'generic' },
    { slug: '07-raft-consensus', day: 7, topicId: 'consensus', fig: 'raft-quorum' },
    { slug: '08-skip-lists', day: 8, topicId: 'indexing-query-plans', fig: 'generic' },
    { slug: '09-hyperloglog', day: 9, topicId: 'bloom-filters', fig: 'bloom-filter' },
    { slug: '10-count-min-sketch', day: 10, topicId: 'rate-limiting', fig: 'token-bucket' },
  ];

  const bssdDirectByTopic = {};
  const bonusEssays = [];
  for (const entry of bssdMap) {
    const fp = path.join(RAW_BSSD_DIR, `${entry.slug}.html`);
    const parsed = parseBssdHtml(fp, entry.slug, entry.day, entry.fig);
    if (['01-consistent-hashing', '02-bloom-filters', '05-lsm-trees', '07-raft-consensus'].includes(entry.slug)) {
      bssdDirectByTopic[entry.topicId] = parsed;
    } else {
      bonusEssays.push({
        slug: entry.slug,
        day: entry.day,
        title: parsed.title,
        blurb: parsed.lede,
        linkedTopicId: entry.topicId,
        essay: parsed,
      });
    }
  }

  // Global vocab definition pool for derived distractors
  const allTermDefs = [];
  for (const rt of Object.values(rawTopics)) {
    for (const dt of rt.ste100?.definedTerms || []) {
      allTermDefs.push(dt.definition);
    }
  }

  // Global quiz option pool for balancing
  const allSummaries = Object.values(rawTopics)
    .map((t) => t.levels?.layman?.callout?.text)
    .filter(Boolean);

  const compiledTopics = [];
  let globalSlot = 0;

  for (const group of CURRICULUM) {
    for (const meta of group.topics) {
      const raw = rawTopics[meta.id];
      if (!raw) continue;
      const moduleId = moduleLookup[meta.id] || 1;
      const requires = TOPIC_REQUIRES[meta.id] || [];
      const reflexId = TOPIC_REFLEX[meta.id] || 1;
      const nodeLabels = domainNodeLabels({ ...raw, moduleId });
      const scaleCliff = TOPIC_SCALE_CLIFF[meta.id] || {
        worksUpTo: `Single-node / low-QPS setup using basic ${raw.title} defaults`,
        breaksAt: raw.interviewPlaybook?.traps?.[0]?.question || 'Traffic spikes, node faults, or skew overwhelm naive single-node designs',
        faangMove: raw.designPattern?.solution ? truncateClean(raw.designPattern.solution, 120) : 'Add bounded queues, partitioning, and explicit failure isolation',
      };
      const figureId = TOPIC_FIGURE[meta.id] || 'generic';

      // Essay priority: handcrafted Wave-1 > byte-size-system-design > synthesized 01-07
      const essay =
        WAVE1_ESSAYS[meta.id] ||
        bssdDirectByTopic[meta.id] ||
        synthesizeEssay(raw, figureId, scaleCliff);

      // Build domain-accurate simulatorPatterns (NO hardcoded "Distributed Cache"!)
      const simulatorPatterns = (raw.simulatorPatterns || []).map((sp) => {
        const nodes = sp.nodes || {};
        return {
          id: sp.id,
          name: sp.name,
          bestFor: sp.bestFor,
          graph: {
            nodes: [
              { id: 'n1', label: nodeLabels[0], sublabel: truncateClean(nodes.app || 'Entry', 42), status: 'normal' },
              { id: 'n2', label: nodeLabels[1], sublabel: truncateClean(nodes.cache || 'Core', 42), status: 'ok' },
              { id: 'n3', label: nodeLabels[2], sublabel: truncateClean(nodes.db || 'Storage', 42), status: 'normal' },
            ],
            edges: [
              { id: 'e1', from: 'n1', to: 'n2', label: 'Request' },
              { id: 'e2', from: 'n2', to: 'n3', label: 'Persist / Next' },
            ],
          },
          steps: sp.steps || [],
          tradeoff: sp.tradeoff || '',
          pros: sp.bestFor || 'Clean fit for this workload profile.',
          failureModes: sp.tradeoff || 'Monitor tail latency, skew, and saturation limits.',
        };
      });

      const tradeoffColumns = tradeoffColumnsForTopic({ ...raw, moduleId });
      const tradeoffMatrix = (raw.tradeoffMatrix || []).map((r) => ({
        strategy: r.strategy,
        col1: r.readLatency,
        col2: r.writeLatency,
        col3: r.consistency,
        col4: r.durability,
        bestUseCase: r.bestUseCase,
      }));

      // Enrich Vocab Terms with "Why it matters" + layman analogies where matching bssd keyTerms
      const bssdWhyMap = {};
      for (const kt of essay.keyTerms || []) {
        bssdWhyMap[kt.term.toLowerCase()] = kt.whyItMatters;
      }
      const vocab = (raw.ste100?.definedTerms || []).map((dt, idx) => {
        const lower = dt.term.toLowerCase();
        const baseKey = lower.split('(')[0].trim();
        const matchedWhy =
          bssdWhyMap[lower] ||
          bssdWhyMap[baseKey] ||
          inferWhyItMatters(dt.term, dt.definition, raw.title);
        return {
          id: `${meta.id}-v-${idx}`,
          term: dt.term,
          topicId: meta.id,
          level: idx < 2 ? 'intern' : idx < 4 ? 'junior' : idx < 6 ? 'senior' : 'staff',
          flowPosition: nodeLabels[idx % nodeLabels.length],
          definition: dt.definition,
          whyItMatters: matchedWhy,
          laymanAnalogy: raw.levels?.layman?.analogy ? truncateClean(raw.levels.layman.analogy, 260) : undefined,
        };
      });

      // Merge Questions: Handcrafted Module 1–8 banks + Wave-1 L2–L4 + de-biased upstream + derived top-up
      const qList = [];
      const modBank = MODULE_BANKS[moduleId];
      if (modBank) {
        const modForTopic = modBank
          .filter((q) => q.topicId === meta.id)
          .map((q) => ({ ...q, source: 'wave1' }));
        qList.push(...modForTopic);
      }
      const w1ForTopic = WAVE1_QUESTIONS.filter(
        (q) => q.topicId === meta.id && !(modBank && (q.level === 'layman' || q.level === 'intern'))
      ).map((q) => ({
        ...q,
        source: 'wave1',
      }));
      qList.push(...w1ForTopic);

      const angleCycle = ['problem', 'flow', 'failure'];
      (raw.quiz || []).forEach((uq, idx) => {
        const lvlRaw = String(uq.level || 'senior').toLowerCase();
        const level = ['layman', 'intern', 'junior', 'senior', 'staff'].includes(lvlRaw) ? lvlRaw : 'senior';
        const qBase = {
          id: `${meta.id}-${uq.id}`,
          topicId: meta.id,
          level,
          angle: angleCycle[idx % 3],
          kind: 'standard',
          prompt: uq.question,
          options: uq.options,
          correctIndex: uq.correctIndex,
          explanation: uq.explanation,
          laymanHint: truncateClean(raw.levels?.layman?.analogy || essay.analogy || uq.explanation, 220),
          source: 'upstream-debiased',
          version: 1,
        };
        const rebal = rebalanceUpstreamOptions(qBase, allSummaries);
        qList.push(rebal);
      });

      // Ensure ALL 5 levels exist for every topic by deriving crisp active-recall items from levels/STE-100/definedTerms
      const hasLevel = (lvl) => qList.some((q) => q.level === lvl);
      const topicTerms = raw.ste100?.definedTerms || [];

      if (!hasLevel('layman')) {
        const correct = truncateClean(raw.levels?.layman?.callout?.text || essay.oneSentenceSummary, 118);
        const wrongs = buildBalancedWrongOptions(correct, allSummaries, meta.id + 'l0');
        qList.push({
          id: `${meta.id}-drv-l0-p`,
          topicId: meta.id,
          level: 'layman',
          angle: 'problem',
          kind: 'standard',
          prompt: `In plain words, what core idea does "${raw.title}" capture?`,
          options: [correct, ...wrongs],
          correctIndex: 0,
          explanation: raw.levels?.layman?.callout?.text || essay.oneSentenceSummary,
          laymanHint: truncateClean(raw.levels?.layman?.analogy || essay.analogy, 220),
          source: 'derived',
          version: 1,
        });
      }

      if (!hasLevel('intern') && topicTerms.length > 0) {
        const term = topicTerms[0];
        const correct = truncateClean(term.definition, 115);
        const wrongs = buildBalancedWrongOptions(
          correct,
          [...topicTerms.slice(1).map((t) => t.definition), ...allTermDefs],
          meta.id + 'l1'
        );
        qList.push({
          id: `${meta.id}-drv-l1-f`,
          topicId: meta.id,
          level: 'intern',
          angle: 'flow',
          kind: 'standard',
          prompt: `Which definition accurately describes "${term.term}" in ${raw.title}?`,
          options: [correct, ...wrongs],
          correctIndex: 0,
          explanation: `${term.term}: ${term.definition}`,
          laymanHint: truncateClean(raw.levels?.layman?.analogy || essay.analogy, 220),
          source: 'derived',
          version: 1,
        });
      }

      if (!hasLevel('junior') && topicTerms.length > 1) {
        const term = topicTerms[Math.min(2, topicTerms.length - 1)];
        const correct = truncateClean(term.definition, 115);
        const wrongs = buildBalancedWrongOptions(
          correct,
          [...topicTerms.filter((t) => t.term !== term.term).map((t) => t.definition), ...allTermDefs],
          meta.id + 'l2'
        );
        qList.push({
          id: `${meta.id}-drv-l2-f`,
          topicId: meta.id,
          level: 'junior',
          angle: 'flow',
          kind: 'standard',
          prompt: `In a production ${raw.title} architecture, what role does "${term.term}" play?`,
          options: [correct, ...wrongs],
          correctIndex: 0,
          explanation: `${term.term}: ${term.definition}`,
          laymanHint: truncateClean(raw.levels?.layman?.analogy || essay.analogy, 220),
          source: 'derived',
          version: 1,
        });
      }

      if (!hasLevel('senior') && raw.designPattern?.antiPatterns?.length) {
        const ap = raw.designPattern.antiPatterns[0];
        const correct = truncateClean(ap.desc, 115);
        const wrongs = buildBalancedWrongOptions(correct, allSummaries, meta.id + 'l3');
        qList.push({
          id: `${meta.id}-drv-l3-fail`,
          topicId: meta.id,
          level: 'senior',
          angle: 'failure',
          kind: 'standard',
          prompt: `What breaks when a team falls into the "${ap.name}" anti-pattern?`,
          options: [correct, ...wrongs],
          correctIndex: 0,
          explanation: `${ap.name}: ${ap.desc}`,
          laymanHint: truncateClean(raw.levels?.layman?.analogy || essay.analogy, 220),
          source: 'derived',
          version: 1,
        });
      }

      if (!hasLevel('staff')) {
        const rule = raw.ste100?.pass4?.sections?.[0]?.rules?.[0] || scaleCliff.faangMove;
        const correct = truncateClean(rule, 115);
        const wrongs = buildBalancedWrongOptions(correct, allSummaries, meta.id + 'l4');
        qList.push({
          id: `${meta.id}-drv-l4-p`,
          topicId: meta.id,
          level: 'staff',
          angle: 'failure',
          kind: 'standard',
          prompt: `At hyperscale, which Staff-level principle governs "${raw.title}"?`,
          options: [correct, ...wrongs],
          correctIndex: 0,
          explanation: rule,
          laymanHint: truncateClean(scaleCliff.faangMove, 220),
          source: 'derived',
          version: 1,
        });
      }

      // Top up L2 (junior), L3 (senior), and L4 (staff) so EVERY topic has >= 3 questions per level
      const countAtLevel = (lvl) => qList.filter((q) => q.level === lvl).length;
      const topUpAngles = ['problem', 'flow', 'failure'];
      const topUpCandidates = [];

      // Candidate 1+: STE-100 terms (for junior/senior)
      topicTerms.forEach((term, ti) => {
        if (!term?.term || !term?.definition) return;
        topUpCandidates.push({
          pool: 'junior',
          id: `${meta.id}-top-l2-t${ti}`,
          angle: topUpAngles[ti % 3],
          prompt: `In a production ${raw.title} design, what does "${term.term}" describe?`,
          correct: truncateClean(term.definition, 112),
          distractorPool: [...topicTerms.filter((t) => t.term !== term.term).map((t) => t.definition), ...allTermDefs],
          explanation: `${term.term}: ${term.definition}`,
          hint: raw.levels?.layman?.analogy || essay.analogy,
        });
      });

      // Candidate 2+: Trade-off matrix best use cases (for junior)
      (tradeoffMatrix || []).forEach((row, ri) => {
        if (!row?.strategy || !row?.bestUseCase) return;
        topUpCandidates.push({
          pool: 'junior',
          id: `${meta.id}-top-l2-m${ri}`,
          angle: topUpAngles[(ri + 1) % 3],
          prompt: `When is "${row.strategy}" the best fit in ${raw.title}?`,
          correct: truncateClean(row.bestUseCase, 112),
          distractorPool: [...tradeoffMatrix.filter((_, idx) => idx !== ri).map((r) => r.bestUseCase), ...allSummaries],
          explanation: `${row.strategy} works best for: ${row.bestUseCase}`,
          hint: raw.levels?.layman?.analogy || essay.analogy,
        });
      });

      // Candidate 3+: Anti-patterns & interview traps (for senior)
      (raw.designPattern?.antiPatterns || []).forEach((ap, ai) => {
        if (!ap?.name || !ap?.desc) return;
        topUpCandidates.push({
          pool: 'senior',
          id: `${meta.id}-top-l3-ap${ai}`,
          angle: 'failure',
          prompt: `Which failure comes from the "${ap.name}" pitfall in ${raw.title}?`,
          correct: truncateClean(ap.desc, 112),
          distractorPool: allSummaries,
          explanation: `${ap.name}: ${ap.desc}`,
          hint: raw.levels?.layman?.analogy || essay.analogy,
        });
      });
      (raw.interviewPlaybook?.traps || []).forEach((tr, ti) => {
        if (!tr?.question || !tr?.answer) return;
        topUpCandidates.push({
          pool: 'senior',
          id: `${meta.id}-top-l3-tr${ti}`,
          angle: topUpAngles[ti % 3],
          prompt: truncateClean(tr.question, 130),
          correct: truncateClean(tr.answer, 112),
          distractorPool: allSummaries,
          explanation: truncateClean(tr.answer, 180),
          hint: raw.levels?.layman?.analogy || essay.analogy,
        });
      });

      // Candidate 4+: Scale-cliff & pass3/pass4 rules (for staff)
      if (scaleCliff?.breaksAt) {
        topUpCandidates.push({
          pool: 'staff',
          id: `${meta.id}-top-l4-break`,
          angle: 'failure',
          prompt: `At scale, where does a basic "${raw.title}" setup typically hit its cliff?`,
          correct: truncateClean(scaleCliff.breaksAt, 112),
          distractorPool: allSummaries,
          explanation: `${scaleCliff.breaksAt} — fix: ${scaleCliff.faangMove}`,
          hint: scaleCliff.faangMove,
        });
      }
      if (scaleCliff?.faangMove) {
        topUpCandidates.push({
          pool: 'staff',
          id: `${meta.id}-top-l4-move`,
          angle: 'flow',
          prompt: `Which Staff-level move relieves the scale bottleneck in "${raw.title}"?`,
          correct: truncateClean(scaleCliff.faangMove, 112),
          distractorPool: allSummaries,
          explanation: scaleCliff.faangMove,
          hint: raw.levels?.layman?.analogy || essay.analogy,
        });
      }
      const staffRules = [
        ...(raw.ste100?.pass4?.sections?.flatMap((s) => s.rules || s.steps || []) || []),
        ...(raw.ste100?.pass3?.sections?.flatMap((s) => s.rules || s.steps || []) || []),
      ].filter((r) => typeof r === 'string' && r.length > 20);
      staffRules.forEach((rule, si) => {
        topUpCandidates.push({
          pool: 'staff',
          id: `${meta.id}-top-l4-r${si}`,
          angle: topUpAngles[si % 3],
          prompt: `Which operational rule keeps "${raw.title}" resilient at large scale?`,
          correct: truncateClean(rule, 112),
          distractorPool: allSummaries,
          explanation: truncateClean(rule, 180),
          hint: scaleCliff.faangMove,
        });
      });

      const usedPrompts = new Set(qList.map((q) => q.prompt.toLowerCase()));
      for (const lvl of ['junior', 'senior', 'staff']) {
        const pool = [
          ...topUpCandidates.filter((c) => c.pool === lvl),
          ...topUpCandidates.filter((c) => c.pool !== lvl),
        ];
        for (const cand of pool) {
          if (countAtLevel(lvl) >= 3) break;
          const pKey = cand.prompt.toLowerCase();
          if (usedPrompts.has(pKey)) continue;
          const wrongs = buildBalancedWrongOptions(cand.correct, cand.distractorPool, `${cand.id}-${lvl}`);
          if (wrongs.length < 3) continue;
          usedPrompts.add(pKey);
          qList.push({
            id: `${cand.id}-${lvl}`,
            topicId: meta.id,
            level: lvl,
            angle: cand.angle,
            kind: 'standard',
            prompt: cand.prompt,
            options: [cand.correct, ...wrongs],
            correctIndex: 0,
            explanation: cand.explanation,
            laymanHint: truncateClean(cand.hint || cand.explanation, 220),
            source: 'derived',
            version: 5,
          });
        }
      }

      // Apply deterministic balanced shuffling across ALL MCQ questions
      const shuffledQuestions = qList.map((q) => {
        const out = shuffleQuestionOptions(q, globalSlot++);
        return out;
      });

      const levels = {};
      for (const lvl of ['layman', 'intern', 'junior', 'senior', 'staff']) {
        const ld = raw.levels?.[lvl] || {};
        levels[lvl] = {
          headline: ld.headline || `${raw.title} (${lvl})`,
          analogy: ld.analogy || raw.levels?.layman?.analogy || '',
          sections: (ld.sections || []).map((s) => ({
            title: s.title,
            body: s.body,
            bullets: s.bullets,
          })),
          code: ld.code || undefined,
          callout: ld.callout,
        };
      }

      compiledTopics.push({
        id: meta.id,
        moduleId,
        category: group.category,
        title: raw.title,
        subtitle: raw.subtitle,
        readingTime: raw.readingTime || '12 min',
        sources: raw.sources || [],
        requires,
        reflexId,
        scaleCliff,
        essay,
        ste100: raw.ste100,
        levels,
        simulatorTitle: `${raw.title} Topology Simulator`,
        simulatorPatterns,
        tradeoffTitle: `${raw.title} Trade-Off Matrix`,
        tradeoffColumns,
        tradeoffMatrix,
        capacityMath: raw.capacityMath || { scenario: `${raw.title} Sizing`, steps: [] },
        interviewPlaybook: raw.interviewPlaybook || { scripts: [], traps: [] },
        vocab,
        questions: shuffledQuestions,
        bonusEssaySlug: bonusEssays.find((b) => b.linkedTopicId === meta.id)?.slug,
      });
    }
  }

  // Write JSON bundles
  fs.writeFileSync(path.join(OUT_DIR, 'topics.json'), JSON.stringify(compiledTopics));
  fs.writeFileSync(path.join(OUT_DIR, 'bonusEssays.json'), JSON.stringify(bonusEssays));

  // Audit metrics
  const dist = { 0: 0, 1: 0, 2: 0, 3: 0 };
  const lvlDist = { layman: 0, intern: 0, junior: 0, senior: 0, staff: 0 };
  let totalQ = 0;
  let longestOk = 0;
  let nonCacheBadNode = 0;
  let bottleneckCount = 0;
  let shiftCount = 0;
  let poisonCount = 0;
  let totalVocab = 0;

  for (const t of compiledTopics) {
    totalVocab += t.vocab.length;
    if (t.id !== 'caching') {
      for (const sp of t.simulatorPatterns) {
        if (sp.graph.nodes.some((n) => n.label === 'Distributed Cache')) nonCacheBadNode++;
      }
    }
    for (const q of t.questions) {
      totalQ++;
      lvlDist[q.level] = (lvlDist[q.level] || 0) + 1;
      if (q.kind === 'tap-bottleneck') bottleneckCount++;
      if (q.kind === 'constraint-shift') shiftCount++;
      if (q.poisonFollowUp) poisonCount++;
      if (q.kind !== 'tap-bottleneck') {
        dist[q.correctIndex] = (dist[q.correctIndex] || 0) + 1;
        const maxLen = Math.max(...q.options.map((o) => o.length));
        if (q.options[q.correctIndex].length === maxLen) longestOk++;
      }
    }
  }
  const mcqTotal = dist[0] + dist[1] + dist[2] + dist[3];
  console.log({
    topics: compiledTopics.length,
    bonusEssays: bonusEssays.length,
    totalVocab,
    totalQuestions: totalQ,
    bottleneckCount,
    shiftCount,
    poisonCount,
    nonCacheBadNode,
    levelCounts: lvlDist,
    correctIndexDistPct: {
      A: `${Math.round((dist[0] / mcqTotal) * 100)}%`,
      B: `${Math.round((dist[1] / mcqTotal) * 100)}%`,
      C: `${Math.round((dist[2] / mcqTotal) * 100)}%`,
      D: `${Math.round((dist[3] / mcqTotal) * 100)}%`,
    },
    longestOptionIsCorrectPct: `${Math.round((longestOk / mcqTotal) * 100)}%`,
    topicsJsonKB: Math.round(fs.statSync(path.join(OUT_DIR, 'topics.json')).size / 1024),
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
