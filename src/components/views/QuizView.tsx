import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Flame, HelpCircle, Timer, Zap } from 'lucide-react';
import { ACTIVE_MAX_MODULE, useArchDeck } from '../../context/ArchDeckContext';
import { ALL_TOPICS, TOPIC_MAP } from '../../data/content';
import { SIBLING_CONTRAST_DRILLS } from '../../data/interviewLab';
import { getDueReviewQuestions, shuffleQuestionChoices } from '../../lib/learningEngine';
import { LEVEL_LABELS, type Question } from '../../types/archdeck';

type QuizMode = 'blitz' | 'gate' | 'lightning' | 'rapid' | 'contrast';

export function QuizView() {
  const {
    state,
    todayKey,
    focusLevel,
    activeTopicId,
    getTopicProgress,
    recordAnswer,
    pendingQuizLaunch,
    clearPendingQuiz,
    openDeepDive,
    setActiveTab,
  } = useArchDeck();

  const [mode, setMode] = useState<QuizMode | null>(null);
  const [deck, setDeck] = useState<Question[]>([]);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | 'unsure' | null>(null);
  const [showLayman, setShowLayman] = useState(false);
  const [score, setScore] = useState(0);
  const [doneCount, setDoneCount] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [finished, setFinished] = useState(false);
  const [promotedBanner, setPromotedBanner] = useState<string | null>(null);

  const lv = LEVEL_LABELS[focusLevel];
  const isLayman = focusLevel === 'layman';

  // Strictly scoped to active modules + focusLevel!
  const levelPool = useMemo(
    () =>
      ALL_TOPICS.filter((t) => t.moduleId <= ACTIVE_MAX_MODULE).flatMap((t) =>
        t.questions.filter((q) => q.level === focusLevel && q.kind !== 'tap-bottleneck')
      ),
    [focusLevel]
  );

  const dueCount = useMemo(
    () => getDueReviewQuestions(levelPool, state.questionReviews, todayKey).length,
    [levelPool, state.questionReviews, todayKey]
  );

  const startMode = (nextMode: QuizMode, topicOverride?: string) => {
    const tId = topicOverride || activeTopicId;
    let questions: Question[] = [];

    if (nextMode === 'blitz') {
      const due = getDueReviewQuestions(levelPool, state.questionReviews, todayKey);
      questions = due.length > 0 ? due.slice(0, 10) : levelPool.slice(0, 6);
    } else if (nextMode === 'gate') {
      const t = TOPIC_MAP[tId] || ALL_TOPICS[0];
      questions = t.questions.filter((q) => q.level === focusLevel && q.kind !== 'tap-bottleneck');
      if (!questions.length) questions = levelPool.slice(0, 3);
    } else if (nextMode === 'contrast') {
      questions = SIBLING_CONTRAST_DRILLS.map((d) => ({
        id: d.id,
        topicId: d.topicId,
        level: focusLevel,
        angle: 'failure',
        kind: 'standard',
        prompt: `[${d.groupLabel}] ${d.prompt}`,
        options: d.options,
        correctIndex: d.correctIndex,
        explanation: d.explanation,
        laymanHint: d.laymanHint,
        version: 1,
      }));
    } else {
      questions = [...levelPool].sort(() => Math.random() - 0.5).slice(0, nextMode === 'rapid' ? 12 : 8);
    }

    // Randomize option positions on every quiz run so repeat reviews test real recall
    questions = questions.map(shuffleQuestionChoices);

    setMode(nextMode);
    setDeck(questions);
    setIdx(0);
    setSelected(null);
    setShowLayman(false);
    setScore(0);
    setDoneCount(0);
    setSecondsLeft(60);
    setFinished(false);
    setPromotedBanner(null);
  };

  useEffect(() => {
    if (pendingQuizLaunch) {
      startMode(pendingQuizLaunch.mode, pendingQuizLaunch.topicId);
      clearPendingQuiz();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingQuizLaunch]);

  // Reset open quiz if user switches focusLevel mid-sprint
  useEffect(() => {
    setMode(null);
  }, [focusLevel]);

  useEffect(() => {
    if (mode !== 'rapid' || finished) return;
    const t = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setFinished(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [mode, finished]);

  const current = deck[idx];

  const handlePick = (opt: number | 'unsure') => {
    if (selected !== null || !current) return;
    setSelected(opt);
    setDoneCount((d) => d + 1);
    const ok = opt === current.correctIndex;
    if (ok) setScore((s) => s + 1);
    if (opt === 'unsure') setShowLayman(true);
    const outcome = opt === 'unsure' ? 'not-sure' : ok ? 'confident-correct' : 'wrong';
    if (mode !== 'contrast') {
      const res = recordAnswer(current, outcome, false);
      if (res.promotedTo) {
        setPromotedBanner(`${TOPIC_MAP[current.topicId]?.title.split('(')[0].trim()} — ${lv.short} mastered!`);
      }
    }
  };

  // --- HUB ---
  if (!mode) {
    const activeTopics = ALL_TOPICS.filter((t) => t.moduleId <= ACTIVE_MAX_MODULE);
    const activeTopic =
      TOPIC_MAP[activeTopicId]?.moduleId <= ACTIVE_MAX_MODULE ? TOPIC_MAP[activeTopicId] : activeTopics[0];
    const activeProg = getTopicProgress(activeTopic.id).levelMastery[focusLevel];
    const nextUnmastered = activeTopics.find((t) => !getTopicProgress(t.id).levelMastery[focusLevel].mastered);
    const gateTopic = !activeProg.mastered ? activeTopic : nextUnmastered ?? activeTopic;
    const prog = getTopicProgress(gateTopic.id).levelMastery[focusLevel];
    const allTopicsMastered = !nextUnmastered && activeTopics.length > 0;

    const modes: Array<{
      id: QuizMode;
      title: string;
      badge: string;
      desc: string;
      color: string;
      disabled?: boolean;
      cardClass?: string;
      topicOverride?: string;
    }> = [
      {
        id: 'blitz',
        title: `${lv.tag} Weak-Spot Review`,
        badge: dueCount > 0 ? `${dueCount} due` : 'All clear ✓',
        desc:
          dueCount > 10
            ? `10 per sprint — missed questions first, then oldest due.`
            : dueCount > 0
              ? `Focus here first — replays missed or due ${lv.short} questions.`
              : `No missed questions due — jump into Mixed Round or Rapid Fire.`,
        color: dueCount > 0 ? 'var(--amber-text)' : 'var(--emerald-text)',
        disabled: dueCount === 0,
        cardClass:
          dueCount > 0
            ? 'rounded-2xl border border-[var(--amber-border)] bg-[var(--amber-soft)]'
            : 'rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] opacity-60 cursor-default',
      },
      {
        id: 'gate',
        title: allTopicsMastered
          ? `All ${activeTopics.length} Mastered`
          : `${gateTopic.title.split('(')[0].trim()} Check`,
        badge: allTopicsMastered ? '✓ Done' : `${prog.streakCount}/3`,
        desc: allTopicsMastered
          ? `Every topic mastered at ${lv.short} — try Mixed Round or Rapid Fire to stay sharp.`
          : `Hit 3 ${lv.tag} questions in a row to master this topic.`,
        color: allTopicsMastered ? 'var(--emerald-text)' : 'var(--text-primary)',
        disabled: allTopicsMastered,
        topicOverride: gateTopic.id,
        cardClass: allTopicsMastered
          ? 'rounded-2xl border border-[var(--emerald-border)] bg-[var(--emerald-soft)] cursor-default'
          : undefined,
      },
      {
        id: 'lightning',
        title: `Mixed ${lv.tag} Round`,
        badge: `${Math.min(8, levelPool.length)} Qs`,
        desc: `Randomizes across all ${activeTopics.length} topics in Modules 1–${ACTIVE_MAX_MODULE} at ${lv.short} only.`,
        color: 'var(--accent-text)',
      },
      {
        id: 'rapid',
        title: 'Rapid Fire (60s)',
        badge: 'Timed',
        desc: `Quick ${lv.short} reps for waiting rooms and commutes.`,
        color: 'var(--sky-text)',
      },
    ];

    return (
      <div className="flex-1 min-h-0 overflow-y-auto arch-scroll px-4 sm:px-6 py-6">
        <div className="max-w-3xl mx-auto space-y-5">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider" style={{ color: lv.colorVar }}>
              Showing {lv.short} Only · All {ACTIVE_MAX_MODULE} Modules
            </div>
            <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1">Practice Quiz</h1>
            <p className="text-base text-[var(--text-muted)] mt-1">
              Every sprint pulls strictly from {lv.short} questions — zero harder jargon.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {modes.map((m) => (
              <button
                key={m.id}
                type="button"
                disabled={m.disabled}
                onClick={() => !m.disabled && startMode(m.id, m.topicOverride)}
                className={`text-left p-4 transition-colors space-y-2 ${
                  m.cardClass ?? 'arch-card rounded-2xl hover:border-[var(--accent)] cursor-pointer'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base font-bold text-[var(--text-primary)]">{m.title}</span>
                  <span
                    className="px-2.5 py-0.5 rounded-full text-xs font-bold tabular-nums bg-[var(--bg-subtle)] shrink-0"
                    style={{ color: m.color }}
                  >
                    {m.badge}
                  </span>
                </div>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed">{m.desc}</p>
              </button>
            ))}
          </div>

          {/* Hide Senior/Jargon Sibling Vocab Contrast at L0 */}
          {!isLayman && (
            <button
              type="button"
              onClick={() => startMode('contrast')}
              className="w-full text-left rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-4 cursor-pointer space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-base font-bold text-[var(--accent-text)] flex items-center gap-1.5">
                  <Zap className="w-4 h-4" /> Term Contrast Drill (12 Qs)
                </span>
                <span className="text-xs font-semibold text-[var(--text-primary)]">Launch →</span>
              </div>
              <p className="text-sm text-[var(--text-secondary)]">
                Spot the difference between easily confused engineering terms.
              </p>
            </button>
          )}
        </div>
      </div>
    );
  }

  // --- FINISHED ---
  if (finished || !current) {
    return (
      <div className="flex-1 min-h-0 overflow-y-auto arch-scroll px-4 py-6 flex items-center justify-center">
        <div className="w-full max-w-md arch-card rounded-2xl p-6 text-center space-y-4 anim-in">
          <div className="w-12 h-12 rounded-2xl bg-[var(--emerald-soft)] border border-[var(--emerald-border)] text-[var(--emerald-text)] mx-auto flex items-center justify-center">
            <Flame className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-[var(--text-primary)]">All Done!</h2>
          <p className="text-base text-[var(--text-secondary)] tabular-nums">
            Scored <strong className="text-[var(--emerald-text)]">{score}</strong> / {Math.max(1, doneCount)}
          </p>
          {promotedBanner && (
            <div className="rounded-xl bg-[var(--emerald-soft)] border border-[var(--emerald-border)] p-3 text-sm font-bold text-[var(--emerald-text)]">
              {promotedBanner}
            </div>
          )}
          {doneCount - score > 0 && mode !== 'contrast' && (
            <p className="text-xs text-[var(--text-muted)]">
              {doneCount - score} missed — queued for Weak-Spot Review.
            </p>
          )}
          <div className="flex gap-2">
            {mode === 'blitz' ? (
              dueCount > 0 && (
                <button
                  type="button"
                  onClick={() => startMode('blitz')}
                  className="flex-1 py-3 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-sm font-semibold text-[var(--text-primary)] cursor-pointer hover:border-[var(--accent)] transition-colors"
                >
                  +{Math.min(10, dueCount)} More ({dueCount} left)
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={() => startMode(mode)}
                className="flex-1 py-3 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-sm font-semibold text-[var(--text-primary)] cursor-pointer hover:border-[var(--accent)] transition-colors"
              >
                Run Again
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMode(null);
                setActiveTab('feed');
              }}
              className="flex-1 py-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-sm font-bold cursor-pointer transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    );
  }

  const topic = TOPIC_MAP[current.topicId];
  const answered = selected !== null;

  return (
    <div className="flex-1 min-h-0 overflow-y-auto arch-scroll px-4 sm:px-6 py-5">
      <div className="max-w-[62ch] mx-auto min-h-full flex flex-col justify-between gap-6">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setMode(null)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold text-[var(--text-secondary)] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
            <div className="flex items-center gap-2 text-xs font-bold tabular-nums">
              {mode === 'rapid' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--rose-soft)] text-[var(--rose-text)]">
                  <Timer className="w-3.5 h-3.5" /> {secondsLeft}s
                </span>
              )}
              <span className="px-2.5 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent-text)]">
                {idx + 1}/{deck.length} · Score {score}
              </span>
            </div>
          </div>

          {promotedBanner && (
            <div className="rounded-xl bg-[var(--emerald-soft)] border border-[var(--emerald-border)] p-3 text-sm font-bold text-[var(--emerald-text)]">
              {promotedBanner}
            </div>
          )}

          <div className="space-y-4 anim-in">
            <div className="text-xs font-bold uppercase tracking-wider" style={{ color: lv.colorVar }}>
              {lv.short} · {topic?.title.split('(')[0].trim()}
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] leading-snug">
              {current.prompt}
            </h2>
            {answered && (
              <div
                className={`rounded-2xl border p-4 text-base leading-7 space-y-2 anim-in ${
                  selected === current.correctIndex
                    ? 'bg-[var(--emerald-soft)] border-[var(--emerald-border)]'
                    : 'bg-[var(--amber-soft)] border-[var(--amber-border)]'
                }`}
              >
                <div className="text-sm font-bold text-[var(--text-primary)]">
                  {selected === current.correctIndex ? '✓ Nice!' : 'No worries — here is why:'}
                </div>
                <p className="text-[var(--text-primary)]">{showLayman ? current.laymanHint : current.explanation}</p>
                {selected !== current.correctIndex && (
                  <button
                    type="button"
                    onClick={() => setShowLayman((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[var(--amber-text)] underline cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    {showLayman ? 'Show plain answer' : 'Still confused? Another analogy'}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-2.5 pb-2">
          <div className="space-y-2.5">
            {current.options.map((opt, oIdx) => {
              const isOk = answered && oIdx === current.correctIndex;
              const isBad = answered && selected === oIdx && !isOk;
              return (
                <button
                  key={oIdx}
                  type="button"
                  disabled={answered}
                  onClick={() => handlePick(oIdx)}
                  className={`w-full py-3.5 px-4 rounded-xl border text-[15px] text-left leading-snug transition-colors ${
                    isOk
                      ? 'bg-[var(--emerald-soft)] border-[var(--emerald)] text-[var(--text-primary)] font-semibold'
                      : isBad
                        ? 'bg-[var(--amber-soft)] border-[var(--amber)] text-[var(--text-primary)]'
                        : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {!answered ? (
            <button
              type="button"
              onClick={() => handlePick('unsure')}
              className="w-full py-2.5 rounded-xl text-sm font-semibold text-[var(--text-muted)] cursor-pointer"
            >
              Not sure — show me
            </button>
          ) : (
            <div className="flex gap-2">
              {topic && (
                <button
                  type="button"
                  onClick={() => openDeepDive(topic.id, 'levels')}
                  className="py-3 px-4 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-sm font-semibold text-[var(--text-primary)] cursor-pointer"
                >
                  {lv.tag} Guide
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (idx + 1 >= deck.length) setFinished(true);
                  else {
                    setIdx((i) => i + 1);
                    setSelected(null);
                    setShowLayman(false);
                  }
                }}
                className="flex-1 py-3.5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-base font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {idx + 1 >= deck.length ? 'Finish' : 'Next'} <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
