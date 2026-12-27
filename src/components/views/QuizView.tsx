import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Flame, HelpCircle, Timer, Zap } from 'lucide-react';
import { useArchDeck } from '../../context/ArchDeckContext';
import { ALL_QUESTIONS, TOPIC_MAP } from '../../data/content';
import { SIBLING_CONTRAST_DRILLS } from '../../data/interviewLab';
import { getDueReviewQuestions } from '../../lib/learningEngine';
import { LEVEL_LABELS, type Question } from '../../types/archdeck';
import { InlineVocabText } from '../common/InlineVocabText';

type QuizMode = 'blitz' | 'gate' | 'lightning' | 'rapid' | 'contrast';

export function QuizView() {
  const {
    state,
    todayKey,
    activeTopicId,
    getTopicProgress,
    recordAnswer,
    pendingQuizLaunch,
    clearPendingQuiz,
    openDeepDive,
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

  const dueCount = useMemo(
    () => getDueReviewQuestions(ALL_QUESTIONS, state.questionReviews, todayKey).length,
    [state.questionReviews, todayKey]
  );

  const startMode = (nextMode: QuizMode, topicOverride?: string) => {
    const tId = topicOverride || activeTopicId;
    let questions: Question[] = [];

    if (nextMode === 'blitz') {
      const due = getDueReviewQuestions(ALL_QUESTIONS, state.questionReviews, todayKey);
      questions = due.length > 0 ? due.slice(0, 8) : ALL_QUESTIONS.filter((q) => q.kind !== 'tap-bottleneck').slice(0, 6);
    } else if (nextMode === 'gate') {
      const t = TOPIC_MAP[tId] || TOPIC_MAP.caching;
      const lvl = getTopicProgress(t.id).activeLevel;
      const atLvl = t.questions.filter((q) => q.level === lvl && q.kind !== 'tap-bottleneck');
      const rest = t.questions.filter((q) => q.level !== lvl && q.kind !== 'tap-bottleneck');
      questions = [...atLvl, ...rest].slice(0, 6);
    } else if (nextMode === 'contrast') {
      questions = SIBLING_CONTRAST_DRILLS.map((d) => ({
        id: d.id,
        topicId: d.topicId,
        level: 'senior',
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
      // lightning & rapid randomize across standard MCQs (keep interactive & fast)
      const pool = ALL_QUESTIONS.filter((q) => q.kind !== 'tap-bottleneck');
      questions = [...pool].sort(() => Math.random() - 0.5).slice(0, nextMode === 'rapid' ? 20 : 8);
    }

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

  // Honor cross-tab launches (e.g. "[ Test me on this -> ]")
  useEffect(() => {
    if (pendingQuizLaunch) {
      startMode(pendingQuizLaunch.mode, pendingQuizLaunch.topicId);
      clearPendingQuiz();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingQuizLaunch]);

  // 60s countdown for Rapid Fire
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
    // Only record SM-2 for real topic questions (contrast uses local sprint scoring cleanly too!)
    if (mode !== 'contrast') {
      const res = recordAnswer(current, outcome, false);
      if (res.promotedTo) {
        setPromotedBanner(`${TOPIC_MAP[current.topicId]?.title || current.topicId} promoted to ${LEVEL_LABELS[res.promotedTo].short}!`);
      }
    }
  };

  const nextQ = () => {
    if (idx + 1 >= deck.length) {
      setFinished(true);
      return;
    }
    setIdx((i) => i + 1);
    setSelected(null);
    setShowLayman(false);
  };

  // --- HUB ---
  if (!mode) {
    const activeTopic = TOPIC_MAP[activeTopicId];
    const prog = activeTopic ? getTopicProgress(activeTopic.id) : null;
    const modes: Array<{ id: QuizMode; title: string; badge: string; desc: string; color: string }> = [
      {
        id: 'blitz',
        title: 'Daily Weak-Spot Blitz',
        badge: `${dueCount} due`,
        desc: 'Targets missed, skipped, lucky-guess freezes, and SM-2 scheduled reviews.',
        color: 'var(--amber-text)',
      },
      {
        id: 'gate',
        title: 'Level-Up Gate Quiz',
        badge: prog ? `${LEVEL_LABELS[prog.activeLevel].tag} · ${prog.levelMastery[prog.activeLevel].streakCount}/3` : '3-in-a-row',
        desc: `Focused sprint on ${activeTopic?.title || 'current topic'} to unlock the next rung.`,
        color: 'var(--emerald-text)',
      },
      {
        id: 'lightning',
        title: 'Mixed-Topic Lightning',
        badge: '8 Qs',
        desc: 'Randomizes across primitives for interview-style context switching.',
        color: 'var(--accent-text)',
      },
      {
        id: 'rapid',
        title: 'Rapid Fire (60s Sprint)',
        badge: 'Timed',
        desc: 'High-tempo intuition reps built for commutes and waiting rooms.',
        color: 'var(--sky-text)',
      },
    ];

    return (
      <div className="flex-1 min-h-0 overflow-y-auto arch-scroll px-4 sm:px-6 py-5">
        <div className="max-w-4xl mx-auto space-y-5">
          <div>
            <h1 className="text-xl font-bold text-[var(--text-primary)]">Retention Sprints</h1>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              Reuses the de-biased 5-tier question pool (balanced A/B/C/D keys) across fast active-recall modes.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {modes.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => startMode(m.id)}
                className="arch-card text-left rounded-2xl p-4 hover:border-[var(--accent)] cursor-pointer transition-colors space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[var(--text-primary)]">{m.title}</span>
                  <span
                    className="px-2.5 py-0.5 rounded-full text-xs font-bold tabular-nums bg-[var(--bg-subtle)] border border-[var(--border-subtle)]"
                    style={{ color: m.color }}
                  >
                    {m.badge}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">{m.desc}</p>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => startMode('contrast')}
            className="w-full text-left rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-4 hover:opacity-95 cursor-pointer transition-opacity space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-[var(--accent-text)] flex items-center gap-1.5">
                <Zap className="w-4 h-4" /> Sibling Vocab Contrast Drill (12 Qs)
              </span>
              <span className="text-xs font-semibold text-[var(--text-primary)]">Launch →</span>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Stampede vs. Avalanche vs. Penetration · L4 vs. L7 · Forward vs. Reverse Proxy · Lease vs. Fencing Token · Bloom vs. HyperLogLog.
            </p>
          </button>
        </div>
      </div>
    );
  }

  // --- SUMMARY ---
  if (finished || !current) {
    return (
      <div className="flex-1 min-h-0 overflow-y-auto arch-scroll px-4 py-6 flex items-center justify-center">
        <div className="w-full max-w-md arch-card rounded-2xl p-6 text-center space-y-4 anim-in">
          <div className="w-12 h-12 rounded-2xl bg-[var(--emerald-soft)] border border-[var(--emerald-border)] text-[var(--emerald-text)] mx-auto flex items-center justify-center">
            <Flame className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-[var(--text-primary)]">Sprint Complete!</h2>
          <p className="text-sm text-[var(--text-secondary)] tabular-nums">
            Scored <strong className="text-[var(--emerald-text)]">{score}</strong> / {Math.max(1, doneCount)}
          </p>
          {promotedBanner && (
            <div className="rounded-xl bg-[var(--emerald-soft)] border border-[var(--emerald-border)] p-3 text-xs font-bold text-[var(--emerald-text)]">
              {promotedBanner}
            </div>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setMode(null)}
              className="flex-1 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              All Sprints
            </button>
            <button
              type="button"
              onClick={() => startMode(mode)}
              className="flex-1 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-bold cursor-pointer"
            >
              Run Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  const topic = TOPIC_MAP[current.topicId];

  return (
    <div className="flex-1 min-h-0 overflow-y-auto arch-scroll px-3.5 sm:px-6 py-4">
      <div className="max-w-4xl mx-auto min-h-full flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setMode(null)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold text-[var(--text-secondary)] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Sprints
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
            <div className="rounded-xl bg-[var(--emerald-soft)] border border-[var(--emerald-border)] p-2.5 text-xs font-bold text-[var(--emerald-text)]">
              {promotedBanner}
            </div>
          )}

          <div className="arch-card rounded-2xl p-4 sm:p-5 space-y-3 anim-in">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[var(--accent-text)] uppercase">{topic?.title || 'System Design'}</span>
              <span className="text-[var(--text-muted)]">{LEVEL_LABELS[current.level].tag} · {current.angle}</span>
            </div>
            <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)] leading-snug">
              <InlineVocabText text={current.prompt} />
            </h2>
            {selected !== null && (
              <div
                className={`rounded-xl border p-3 text-xs leading-relaxed space-y-2 anim-in ${
                  selected === current.correctIndex
                    ? 'bg-[var(--emerald-soft)] border-[var(--emerald-border)]'
                    : 'bg-[var(--amber-soft)] border-[var(--amber-border)]'
                }`}
              >
                <div className="font-bold">
                  {selected === current.correctIndex ? '✓ Correct!' : 'Zero-penalty miss — here is why:'}
                </div>
                <p className="text-[var(--text-primary)]">{showLayman ? current.laymanHint : current.explanation}</p>
                {selected !== current.correctIndex && (
                  <button
                    type="button"
                    onClick={() => setShowLayman((v) => !v)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--amber-border)] bg-[var(--bg-card)] text-[var(--amber-text)] font-semibold cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    {showLayman ? 'Show technical why' : 'Still confused? Layman analogy'}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Bottom-Third Answer Controls */}
        <div className="space-y-2 pb-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {current.options.map((opt, oIdx) => {
              const answered = selected !== null;
              const isOk = oIdx === current.correctIndex;
              const isBad = selected === oIdx && !isOk;
              return (
                <button
                  key={oIdx}
                  type="button"
                  disabled={answered}
                  onClick={() => handlePick(oIdx)}
                  className={`p-3 rounded-xl border text-xs sm:text-sm text-left leading-snug flex items-start gap-2 transition-colors ${
                    answered && isOk
                      ? 'bg-[var(--emerald-soft)] border-[var(--emerald)] text-[var(--text-primary)]'
                      : answered && isBad
                        ? 'bg-[var(--amber-soft)] border-[var(--amber)] text-[var(--text-primary)]'
                        : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer'
                  }`}
                >
                  <span className="font-bold text-[var(--accent-text)] shrink-0">
                    {String.fromCharCode(65 + oIdx)}.
                  </span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>

          <div className="flex gap-2">
            {selected === null ? (
              <button
                type="button"
                onClick={() => handlePick('unsure')}
                className="flex-1 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--text-muted)] cursor-pointer"
              >
                Not sure — show me
              </button>
            ) : (
              <>
                {topic && (
                  <button
                    type="button"
                    onClick={() => openDeepDive(topic.id, 'essay')}
                    className="py-2.5 px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                  >
                    Read 10m →
                  </button>
                )}
                <button
                  type="button"
                  onClick={nextQ}
                  className="flex-1 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {idx + 1 >= deck.length ? 'Finish Sprint' : 'Next'} <ArrowRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
