export type ThemeMode = 'dark' | 'light';

export type TabId = 'feed' | 'deep' | 'quiz' | 'interview';

export type Level = 'layman' | 'intern' | 'junior' | 'senior' | 'staff';

export const LEVEL_ORDER: Level[] = ['layman', 'intern', 'junior', 'senior', 'staff'];

export const LEVEL_LABELS: Record<Level, { tag: string; name: string; short: string; tagline: string; colorVar: string }> = {
  layman: {
    tag: 'L0',
    name: 'Layman',
    short: 'L0 Layman',
    tagline: 'Pure real-world intuition, zero jargon.',
    colorVar: 'var(--emerald-text)',
  },
  intern: {
    tag: 'L1',
    name: 'Intern',
    short: 'L1 Intern',
    tagline: 'Core nouns, request flow, and latency numbers.',
    colorVar: 'var(--sky-text)',
  },
  junior: {
    tag: 'L2',
    name: 'Junior',
    short: 'L2 Junior',
    tagline: 'Production patterns, knobs, and first trade-offs.',
    colorVar: 'var(--indigo-text)',
  },
  senior: {
    tag: 'L3',
    name: 'Senior',
    short: 'L3 Senior',
    tagline: 'Failure modes, tail latency, and consistency traps.',
    colorVar: 'var(--amber-text)',
  },
  staff: {
    tag: 'L4',
    name: 'Staff',
    short: 'L4 Staff',
    tagline: 'Multi-region topology, economics, and scale limits.',
    colorVar: 'var(--rose-text)',
  },
};

export type QuestionAngle = 'problem' | 'flow' | 'failure';

export type QuestionKind = 'standard' | 'constraint-shift' | 'tap-bottleneck';

export type DeepLens = 'essay' | 'ste100' | 'levels';

export interface ArchGraphNode {
  id: string;
  label: string;
  sublabel?: string;
  metric?: string;
  status?: 'normal' | 'hot' | 'ok';
}

export interface ArchGraphEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
  hot?: boolean;
}

export interface ArchGraph {
  nodes: ArchGraphNode[];
  edges: ArchGraphEdge[];
}

export interface PoisonFollowUp {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Question {
  id: string;
  topicId: string;
  level: Level;
  angle: QuestionAngle;
  kind: QuestionKind;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  laymanHint: string;
  constraintShift?: {
    baseline: string;
    mutation: string;
  };
  bottleneckGraph?: ArchGraph;
  correctTargetId?: string;
  poisonFollowUp?: PoisonFollowUp;
  source?: 'wave1' | 'upstream-debiased' | 'derived';
  version: number;
}

export interface VocabTerm {
  id: string;
  term: string;
  topicId: string;
  level: Level;
  flowPosition: string;
  definition: string;
  whyItMatters: string;
  laymanAnalogy?: string;
  related?: string[];
}

export interface ConceptFigureId {
  id:
    | 'hash-ring'
    | 'bloom-filter'
    | 'lsm-vs-btree'
    | 'raft-quorum'
    | 'wal-log'
    | 'merkle-tree'
    | 'cache-latency'
    | 'token-bucket'
    | 'news-feed-hybrid'
    | 'cdn-shield'
    | 'replication-quorum'
    | 'retry-storm'
    | 'generic';
}

export interface EssayChapter {
  kicker: string;
  title: string;
  lede: string;
  sourceBadge?: 'byte-size' | 'archdeck-original' | 'synthesized';
  problemParagraphs: string[];
  analogy: string;
  coreIdeaParagraphs: string[];
  figureId: ConceptFigureId['id'];
  figureCaption: string;
  keyTerms: Array<{
    term: string;
    pron?: string;
    definition: string;
    whyItMatters: string;
  }>;
  walkthroughTitle: string;
  walkthroughSteps: string[];
  productionUses: Array<{
    system: string;
    usage: string;
  }>;
  commonConfusions: Array<{
    title: string;
    body: string;
  }>;
  oneSentenceSummary: string;
}

export interface TopicLevelSection {
  title: string;
  body?: string;
  bullets?: string[];
}

export interface TopicLevelContent {
  headline: string;
  analogy: string;
  sections: TopicLevelSection[];
  code?: string;
  callout?: {
    type: string;
    title: string;
    text: string;
  };
}

export interface SimulatorPattern {
  id: string;
  name: string;
  bestFor: string;
  graph: ArchGraph;
  steps: string[];
  tradeoff: string;
  pros: string;
  failureModes: string;
}

export interface TradeoffRow {
  strategy: string;
  col1: string;
  col2: string;
  col3: string;
  col4: string;
  bestUseCase: string;
}

export interface Ste100Pass {
  title: string;
  summary: string;
  sections: Array<{
    heading: string;
    text?: string;
    steps?: string[];
    rules?: string[];
  }>;
}

export interface ScaleCliff {
  worksUpTo: string;
  breaksAt: string;
  faangMove: string;
}

export interface Topic {
  id: string;
  moduleId: number;
  category: string;
  title: string;
  subtitle: string;
  readingTime: string;
  sources: string[];
  requires: string[];
  reflexId: number;
  scaleCliff: ScaleCliff;
  essay: EssayChapter;
  ste100: {
    definedTerms: Array<{ term: string; definition: string }>;
    pass1: Ste100Pass;
    pass2: Ste100Pass;
    pass3: Ste100Pass;
    pass4: Ste100Pass;
  };
  levels: Record<Level, TopicLevelContent>;
  simulatorTitle: string;
  simulatorPatterns: SimulatorPattern[];
  tradeoffTitle: string;
  tradeoffColumns: [string, string, string, string, string, string];
  tradeoffMatrix: TradeoffRow[];
  capacityMath: {
    scenario: string;
    steps: string[];
  };
  interviewPlaybook: {
    scripts: Array<{ level: string; prompt: string; answer: string }>;
    traps: Array<{ question: string; answer: string }>;
  };
  vocab: VocabTerm[];
  questions: Question[];
  bonusEssaySlug?: string;
}

export interface BonusEssay {
  slug: string;
  day: number;
  title: string;
  blurb: string;
  linkedTopicId: string;
  essay: EssayChapter;
}

export interface QuestionReviewState {
  questionId: string;
  topicId: string;
  repetitionCount: number;
  intervalDays: number;
  easinessFactor: number;
  nextReviewDate: string; // YYYY-MM-DD
  lastOutcome: 'confident-correct' | 'lucky-guess' | 'partial-poison-miss' | 'wrong' | 'not-sure';
  timesSeen: number;
  timesMissed: number;
}

export interface LevelMasteryState {
  streakCount: number;
  coveredAngles: QuestionAngle[];
  mastered: boolean;
}

export interface TopicProgress {
  topicId: string;
  activeLevel: Level;
  savedForDeepRead: boolean;
  levelMastery: Record<Level, LevelMasteryState>;
}

export type AnswerOutcome =
  | 'confident-correct'
  | 'lucky-guess'
  | 'partial-poison-miss'
  | 'wrong'
  | 'not-sure';

export interface DailySessionState {
  dateKey: string; // YYYY-MM-DD
  focusLevel?: Level;
  pilotVersion?: number;
  feedModuleFilter?: number | null;
  cardIds: string[]; // fixed sequence for today (+5 appended per bonus batch)
  completedIds: string[];
  bonusBatchesUnlocked: number;
  unlockedSummaries: string[];
}

export interface AppSettings {
  theme: ThemeMode;
  dailyGoal: 5 | 7 | 10;
  focusLevel: Level;
  baselineTrack: 'layman' | 'junior' | 'senior';
  onboardingCompleted: boolean;
  fontScale: 'normal' | 'large';
  showInterviewTab: boolean;
  feedModuleFilter?: number | null;
}

export interface PersistedState {
  version: number;
  settings: AppSettings;
  topicProgress: Record<string, TopicProgress>;
  questionReviews: Record<string, QuestionReviewState>;
  activityLog: string[]; // YYYY-MM-DD strings
  dailySession: DailySessionState | null;
}

export interface ReflexItem {
  id: number;
  name: string;
  tag: string;
  trigger: string;
  recipe: string;
  avoidTrap: string;
  topicIds: string[];
}

export interface SpotReflexDrill {
  id: string;
  systemPrompt: string;
  constraint: string;
  correctReflexId: number;
  options: number[]; // reflex IDs
  explanation: string;
}

export interface BossPhase {
  window: string;
  title: string;
  prompt: string;
  bullets: string[];
  graph: ArchGraph;
  decision?: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
  l5Note: string;
}

export interface BossCaseStudy {
  topicId: string;
  title: string;
  subtitle: string;
  reflexIds: number[];
  isFlagship: boolean;
  phases: BossPhase[];
}

export interface L4vsL5Drill {
  id: string;
  topicId: string;
  interviewerQuestion: string;
  optionA: string;
  optionB: string;
  l5Is: 'A' | 'B';
  l4Critique: string;
  l5Highlight: string;
}

export interface NapkinMathDrill {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  derivation: string;
  takeaway: string;
}

export interface SiblingContrastDrill {
  id: string;
  topicId: string;
  groupLabel: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  laymanHint: string;
}
