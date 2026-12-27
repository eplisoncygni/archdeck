import { useEffect, useState } from 'react';
import { ArrowRight, Check, HelpCircle, Sparkles, BookOpen } from 'lucide-react';
import { useArchDeck } from '../../context/ArchDeckContext';
import { QUESTION_MAP, TOPIC_MAP } from '../../data/content';
import { LEVEL_LABELS, type AnswerOutcome, type Level } from '../../types/archdeck';
import { getLast7Days, countActiveInLast7 } from '../../lib/consistency';
import { ArchGraphView } from '../diagrams/ArchGraphView';
import { InlineVocabText } from '../common/InlineVocabText';

export function FeedView() {
  const {
    state,
    todayKey,
    activeFeedIndex,
    setActiveFeedIndex,
    setActiveTopicId,
    getTopicProgress,
    recordAnswer,
    unlockBonus5Cards,
    injectGoDeeperCard,
    openDeepDive,
    launchQuiz,
  } = useArchDeck();

  const session = state.dailySession;
  const cardIds = session?.cardIds ?? [];
  const completedSet = new Set(session?.completedIds ?? []);
  const currentQId = cardIds[activeFeedIndex];
  const question = currentQId ? QUESTION_MAP[currentQId] : undefined;
  const topic = question ? TOPIC_MAP[question.topicId] : undefined;

  // Per-card local interactive state
  const [stage, setStage] = useState<1 | 2 | 3 | 4>(1);
  const [selectedOpt, setSelectedOpt] = useState<number | 'unsure' | null>(null);
  const [bnTarget, setBnTarget] = useState<string | null>(null);
  const [bnChecked, setBnChecked] = useState(false);
  const [showLayman, setShowLayman] = useState(false);
  const [poisonOpt, setPoisonOpt] = useState<number | null>(null);
  const [luckyFreeze, setLuckyFreeze] = useState(false);
  const [lastOutcome, setLastOutcome] = useState<AnswerOutcome | null>(null);
  const [lastResult, setLastResult] = useState<{ promotedTo: Level | null; streakDelta: 1 | 0 | -1 } | null>(null);
  const [committedForCard, setCommittedForCard] = useState(false);

  // Sync top header topic pill with active Feed card
  useEffect(() => {
    if (topic) setActiveTopicId(topic.id);
    setStage(1);
    setSelectedOpt(null);
    setBnTarget(null);
    setBnChecked(false);
    setShowLayman(false);
    setPoisonOpt(null);
    setLuckyFreeze(false);
    setLastOutcome(null);
    setLastResult(null);
    setCommittedForCard(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQId]);

  const commitOnce = (outcome: AnswerOutcome) => {
    if (!question || committedForCard) return;
    setCommittedForCard(true);
    setLastOutcome(outcome);
    const res = recordAnswer(question, outcome, true);
    setLastResult(res);
  };

  // --- HARD STOP: "You're Caught Up for Today" ---
  if (!question || !topic || activeFeedIndex >= cardIds.length) {
    const days = getLast7Days(state.activityLog, todayKey);
    const activeCount = countActiveInLast7(state.activityLog, todayKey);
    const savedTopics = Object.values(state.topicProgress)
      .filter((p) => p.savedForDeepRead && TOPIC_MAP[p.topicId])
      .map((p) => TOPIC_MAP[p.topicId]);

    return (
      <div className="flex-1 min-h-0 overflow-y-auto arch-scroll px-4 py-6 flex items-center justify-center">
        <div className="w-full max-w-lg arch-card rounded-2xl p-6 text-center space-y-5 anim-in">
          <div className="w-12 h-12 rounded-2xl bg-[var(--emerald-soft)] border border-[var(--emerald-border)] text-[var(--emerald-text)] mx-auto flex items-center justify-center">
            <Check className="w-6 h-6" />
          </div>

          <div>
            <h1 className="text-xl font-bold text-[var(--text-primary)]">You’re Caught Up for Today</h1>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              Finite session complete · {completedSet.size} card{completedSet.size === 1 ? '' : 's'} done
              {(session?.bonusBatchesUnlocked ?? 0) > 0 && ` · Bonus #${session?.bonusBatchesUnlocked}`} · Zero infinite scroll.
            </p>
          </div>

          {(session?.unlockedSummaries?.length ?? 0) > 0 && (
            <div className="rounded-xl border border-[var(--emerald-border)] bg-[var(--emerald-soft)] p-3 text-left text-xs space-y-1">
              <div className="font-bold text-[var(--emerald-text)] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Unlocked Today
              </div>
              {session!.unlockedSummaries.map((s) => (
                <div key={s} className="text-[var(--text-primary)]">• {s}</div>
              ))}
            </div>
          )}

          {/* Forgiving Rolling 7-Day Consistency */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5 text-left space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--text-primary)]">Rolling Consistency (Forgiving)</span>
              <span className="font-bold text-[var(--emerald-text)] tabular-nums">{activeCount} of last 7 days</span>
            </div>
            <div className="grid grid-cols-7 gap-1.5 text-center text-xs">
              {days.map((d) => (
                <div
                  key={d.dateKey}
                  className={`py-1.5 rounded-lg font-bold border ${
                    d.active
                      ? 'bg-[var(--emerald-soft)] border-[var(--emerald-border)] text-[var(--emerald-text)]'
                      : d.isToday
                        ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
                        : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-muted)]'
                  }`}
                >
                  {d.label}
                </div>
              ))}
            </div>
          </div>

          {savedTopics.length > 0 && (
            <div className="space-y-1.5 text-left">
              <div className="text-xs font-semibold text-[var(--text-muted)]">Saved 10m Deep-Dives</div>
              {savedTopics.slice(0, 3).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => openDeepDive(t.id, 'essay')}
                  className="w-full py-2.5 px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text-primary)] flex items-center justify-between cursor-pointer"
                >
                  <span className="truncate">{t.title}</span>
                  <span className="text-[var(--accent-text)] shrink-0">Read →</span>
                </button>
              ))}
            </div>
          )}

          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={unlockBonus5Cards}
              className="w-full py-3 px-4 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-sm font-bold cursor-pointer transition-colors"
            >
              +5 Bonus Cards (Only +5 at a time)
            </button>
            <button
              type="button"
              onClick={() => launchQuiz('blitz')}
              className="w-full py-2.5 px-4 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
            >
              Or run Daily Weak-Spot Blitz →
            </button>
          </div>
        </div>
      </div>
    );
  }

  const progress = getTopicProgress(topic.id);
  const lv = LEVEL_LABELS[question.level];
  const levelContent = topic.levels[question.level];
  const isBottleneck = question.kind === 'tap-bottleneck' && question.bottleneckGraph;
  const vocabBridgeTerms = topic.vocab.slice(0, 3);
  const hasPoison = Boolean(question.poisonFollowUp);

  const stageLabels = hasPoison
    ? ['1. Intro', '2. Recall', '3. Poison', '4. Recap']
    : ['1. Intro', '2. Recall', '4. Recap'];

  const handleSelectMcq = (idx: number | 'unsure') => {
    if (selectedOpt !== null) return;
    setSelectedOpt(idx);
    if (idx === 'unsure') {
      setShowLayman(true);
      commitOnce('not-sure');
    } else if (idx === question.correctIndex) {
      if (hasPoison) {
        setStage(3);
      } else {
        commitOnce('confident-correct');
      }
    } else {
      commitOnce('wrong');
    }
  };

  const handleCheckBottleneck = () => {
    if (!bnTarget || bnChecked) return;
    setBnChecked(true);
    const ok = bnTarget === question.correctTargetId;
    if (ok) {
      if (hasPoison) setStage(3);
      else commitOnce('confident-correct');
    } else {
      commitOnce('wrong');
    }
  };

  const handleSelectPoison = (idx: number) => {
    if (poisonOpt !== null || !question.poisonFollowUp) return;
    setPoisonOpt(idx);
    const ok = idx === question.poisonFollowUp.correctIndex;
    commitOnce(ok ? 'confident-correct' : 'partial-poison-miss');
  };

  const handleLuckyGuess = () => {
    if (luckyFreeze) return;
    setLuckyFreeze(true);
    // Freeze streak (+0) instead of granting false promotion
    recordAnswer(question, 'lucky-guess', true);
    setLastOutcome('lucky-guess');
    setLastResult({ promotedTo: null, streakDelta: 0 });
  };

  const advanceNext = () => {
    setActiveFeedIndex(activeFeedIndex + 1);
  };

  const bnTargetChips = question.bottleneckGraph
    ? [
        ...question.bottleneckGraph.nodes.map((n) => ({ id: n.id, label: n.label })),
        ...question.bottleneckGraph.edges.filter((e) => e.hot || e.id === question.correctTargetId).map((e) => ({ id: e.id, label: e.label || `${e.from} → ${e.to}` })),
      ].slice(0, 4)
    : [];

  // LEFT / UPPER CONTEXT PANE
  const contextPane = (
    <div className="space-y-3">
      {/* Stage pills + meta */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 flex-wrap">
          {stageLabels.map((lbl) => {
            const num = Number(lbl[0]) as 1 | 2 | 3 | 4;
            const active = stage === num;
            const done = stage > num;
            return (
              <span
                key={lbl}
                className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                  active
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : done
                      ? 'bg-[var(--emerald-soft)] text-[var(--emerald-text)]'
                      : 'bg-[var(--bg-subtle)] text-[var(--text-muted)] border border-[var(--border-subtle)]'
                }`}
              >
                {lbl}
              </span>
            );
          })}
        </div>
        <span className="text-xs font-medium text-[var(--text-muted)] tabular-nums">
          Card {activeFeedIndex + 1}/{cardIds.length} · {question.angle}
        </span>
      </div>

      {/* Main Card Surface */}
      <div className="arch-card rounded-2xl p-4 sm:p-5 space-y-3 anim-in">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-bold uppercase tracking-wide" style={{ color: lv.colorVar }}>
            {lv.short} · {topic.title.split('(')[0].trim()}
          </span>
          <span className="px-2 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
            Reflex #{topic.reflexId}
          </span>
        </div>

        {/* Constraint-Shift banner if present */}
        {question.constraintShift && stage >= 2 && (
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-1.5 text-xs">
            <span className="px-2 py-0.5 rounded-full bg-[var(--bg-subtle)] border border-[var(--border)] text-[var(--text-secondary)]">
              Baseline: {question.constraintShift.baseline}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[var(--rose-soft)] border border-[var(--rose-border)] text-[var(--rose-text)] font-semibold">
              → Twist: {question.constraintShift.mutation}
            </span>
          </div>
        )}

        {/* STAGE 1: Intro + Vocab Bridge */}
        {stage === 1 && (
          <div className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] leading-snug">
              {levelContent.headline}
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              <InlineVocabText
                text={(() => {
                  const body = levelContent.sections[0]?.body?.trim() || '';
                  if (body && !body.endsWith(':')) return body;
                  return levelContent.analogy || topic.subtitle;
                })()}
              />
            </p>
            {vocabBridgeTerms.length > 0 && (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-secondary)] space-y-1.5">
                <div className="font-bold text-[var(--emerald-text)]">Vocab Bridge (tap any term)</div>
                <div className="flex flex-wrap gap-2">
                  {vocabBridgeTerms.map((vt) => (
                    <InlineVocabText key={vt.id} text={vt.term.split('(')[0].trim()} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* STAGE 2: Active Recall */}
        {stage === 2 && (
          <div className="space-y-3">
            <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)] leading-snug">
              <InlineVocabText text={question.prompt} />
            </h2>

            {isBottleneck && (
              <div className="md:hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2">
                <ArchGraphView
                  graph={question.bottleneckGraph!}
                  orientation="vertical"
                  interactive={!bnChecked}
                  selectedTargetId={bnTarget}
                  correctTargetId={question.correctTargetId}
                  revealed={bnChecked}
                  onSelectTarget={(id) => !bnChecked && setBnTarget(id)}
                />
              </div>
            )}

            {/* Inline Feedback on wrong / not sure / correct (without poison) */}
            {(selectedOpt !== null || bnChecked) && (
              <div
                className={`rounded-xl border p-3 text-xs leading-relaxed space-y-2 anim-in ${
                  selectedOpt === question.correctIndex || (bnChecked && bnTarget === question.correctTargetId)
                    ? 'bg-[var(--emerald-soft)] border-[var(--emerald-border)] text-[var(--text-primary)]'
                    : 'bg-[var(--amber-soft)] border-[var(--amber-border)] text-[var(--text-primary)]'
                }`}
              >
                <div className="font-bold">
                  {selectedOpt === question.correctIndex || (bnChecked && bnTarget === question.correctTargetId)
                    ? '✓ Correct!'
                    : selectedOpt === 'unsure'
                      ? 'No penalty — let’s build the mental model:'
                      : 'Zero-penalty miss — here is why:'}
                </div>
                <p>{showLayman ? question.laymanHint : question.explanation}</p>
                {selectedOpt !== question.correctIndex && (
                  <button
                    type="button"
                    onClick={() => setShowLayman((v) => !v)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--amber-border)] bg-[var(--bg-card)] text-[var(--amber-text)] font-semibold cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    {showLayman ? 'Show technical explanation' : 'Still confused? Show Layman analogy'}
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* STAGE 3: Poison Follow-Up */}
        {stage === 3 && question.poisonFollowUp && (
          <div className="space-y-3">
            <div className="rounded-xl border border-[var(--emerald-border)] bg-[var(--emerald-soft)] px-3 py-2 text-xs font-semibold text-[var(--emerald-text)]">
              ✓ Main call right! Now wire the trade-off:
            </div>
            <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)] leading-snug">
              {question.poisonFollowUp.prompt}
            </h2>
            {poisonOpt !== null && (
              <div
                className={`rounded-xl border p-3 text-xs leading-relaxed anim-in ${
                  poisonOpt === question.poisonFollowUp.correctIndex
                    ? 'bg-[var(--emerald-soft)] border-[var(--emerald-border)]'
                    : 'bg-[var(--amber-soft)] border-[var(--amber-border)]'
                }`}
              >
                <div className="font-bold mb-1">
                  {poisonOpt === question.poisonFollowUp.correctIndex
                    ? '✓ Senior trade-off locked in!'
                    : 'Partial mastery — streak frozen (+0), scheduled for tomorrow.'}
                </div>
                <p className="text-[var(--text-primary)]">{question.poisonFollowUp.explanation}</p>
              </div>
            )}
          </div>
        )}

        {/* STAGE 4: Crisp 1-Sentence STE-100+ Recap */}
        {stage === 4 && (
          <div className="space-y-3">
            <div className="border-l-4 border-[var(--emerald)] bg-[var(--bg-subtle)] rounded-r-xl p-3.5 text-sm leading-relaxed text-[var(--text-primary)]">
              <strong>Recap: </strong>
              <InlineVocabText text={question.explanation} />
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
                <div className="text-[var(--text-muted)]">Streak Update</div>
                <div
                  className="font-bold mt-0.5 tabular-nums"
                  style={{
                    color:
                      lastResult?.streakDelta === 1
                        ? 'var(--emerald-text)'
                        : lastResult?.streakDelta === 0
                          ? 'var(--amber-text)'
                          : 'var(--text-primary)',
                  }}
                >
                  {lastResult?.promotedTo
                    ? `Unlocked ${LEVEL_LABELS[lastResult.promotedTo].short}!`
                    : lastOutcome === 'lucky-guess' || lastOutcome === 'partial-poison-miss'
                      ? 'Frozen (+0 · 1d review)'
                      : lastResult?.streakDelta === 1
                        ? `+1 (${progress.levelMastery[question.level].streakCount}/3)`
                        : 'Reset (0/3 · queued)'}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
                <div className="text-[var(--text-muted)]">Scale Cliff</div>
                <div className="font-semibold text-[var(--text-primary)] mt-0.5 line-clamp-2 leading-snug">
                  {topic.scaleCliff.breaksAt}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  // RIGHT / BOTTOM-THIRD ONE-THUMB CONTROLS PANE
  let controlsPane: React.ReactNode = null;

  if (stage === 1) {
    controlsPane = (
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => setStage(2)}
          className="w-full py-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          Got it — Active Recall <ArrowRight className="w-4 h-4" />
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => launchQuiz('gate', topic.id)}
            className="py-2.5 px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
          >
            Know this? Test out
          </button>
          <button
            type="button"
            onClick={() => openDeepDive(topic.id, 'essay')}
            className="py-2.5 px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer flex items-center justify-center gap-1"
          >
            <BookOpen className="w-3.5 h-3.5" /> 10m Read
          </button>
        </div>
      </div>
    );
  } else if (stage === 2) {
    if (isBottleneck) {
      controlsPane = (
        <div className="space-y-2">
          <div className="hidden md:block rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3">
            <ArchGraphView
              graph={question.bottleneckGraph!}
              orientation="vertical"
              interactive={!bnChecked}
              selectedTargetId={bnTarget}
              correctTargetId={question.correctTargetId}
              revealed={bnChecked}
              onSelectTarget={(id) => !bnChecked && setBnTarget(id)}
            />
          </div>
          <div className="text-xs text-[var(--text-muted)]">Tap the bottleneck (diagram or chip):</div>
          <div className="grid grid-cols-2 gap-2">
            {bnTargetChips.map((chip) => {
              const active = bnTarget === chip.id;
              const isOk = bnChecked && chip.id === question.correctTargetId;
              const isBad = bnChecked && active && chip.id !== question.correctTargetId;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => !bnChecked && setBnTarget(chip.id)}
                  className={`py-2.5 px-2.5 rounded-xl border text-xs font-semibold text-left cursor-pointer transition-colors ${
                    isOk
                      ? 'bg-[var(--emerald-soft)] border-[var(--emerald)] text-[var(--emerald-text)]'
                      : isBad
                        ? 'bg-[var(--amber-soft)] border-[var(--amber)] text-[var(--amber-text)]'
                        : active
                          ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)]'
                          : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--text-primary)]'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
          <div className="flex gap-2">
            {!bnChecked ? (
              <button
                type="button"
                disabled={!bnTarget}
                onClick={handleCheckBottleneck}
                className={`flex-1 py-3 rounded-xl text-sm font-bold transition-colors ${
                  bnTarget
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] cursor-pointer hover:bg-[var(--accent-hover)]'
                    : 'bg-[var(--bg-subtle)] text-[var(--text-muted)] border border-[var(--border)] cursor-not-allowed'
                }`}
              >
                Lock Target
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStage(4)}
                className="flex-1 py-3 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-bold cursor-pointer"
              >
                See Recap →
              </button>
            )}
          </div>
        </div>
      );
    } else {
      controlsPane = (
        <div className="space-y-2">
          {question.options.map((opt, idx) => {
            const answered = selectedOpt !== null;
            const isCorrect = idx === question.correctIndex;
            const isChosen = selectedOpt === idx;
            return (
              <button
                key={idx}
                type="button"
                disabled={answered}
                onClick={() => handleSelectMcq(idx)}
                className={`w-full py-2.5 px-3 rounded-xl border text-xs sm:text-sm leading-snug text-left flex items-start gap-2.5 transition-colors ${
                  answered && isCorrect
                    ? 'bg-[var(--emerald-soft)] border-[var(--emerald)] text-[var(--text-primary)]'
                    : answered && isChosen && !isCorrect
                      ? 'bg-[var(--amber-soft)] border-[var(--amber)] text-[var(--text-primary)]'
                      : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer'
                }`}
              >
                <span className="font-bold text-[var(--accent-text)] shrink-0">
                  {String.fromCharCode(65 + idx)}.
                </span>
                <span>{opt}</span>
              </button>
            );
          })}
          <div className="flex gap-2 pt-1">
            {selectedOpt === null ? (
              <button
                type="button"
                onClick={() => handleSelectMcq('unsure')}
                className="flex-1 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                Not sure — show me
              </button>
            ) : (
              <>
                {selectedOpt === question.correctIndex && !luckyFreeze && (
                  <button
                    type="button"
                    onClick={handleLuckyGuess}
                    className="flex-1 py-2.5 rounded-xl border border-[var(--amber-border)] bg-[var(--amber-soft)] text-xs font-semibold text-[var(--amber-text)] cursor-pointer"
                  >
                    Lucky guess? Freeze (+0)
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setStage(4)}
                  className="flex-1 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-bold cursor-pointer"
                >
                  Continue to Recap →
                </button>
              </>
            )}
          </div>
        </div>
      );
    }
  } else if (stage === 3 && question.poisonFollowUp) {
    controlsPane = (
      <div className="space-y-2">
        {question.poisonFollowUp.options.map((opt, idx) => {
          const answered = poisonOpt !== null;
          const isOk = idx === question.poisonFollowUp!.correctIndex;
          const isSel = poisonOpt === idx;
          return (
            <button
              key={idx}
              type="button"
              disabled={answered}
              onClick={() => handleSelectPoison(idx)}
              className={`w-full py-2.5 px-3 rounded-xl border text-xs sm:text-sm leading-snug text-left transition-colors ${
                answered && isOk
                  ? 'bg-[var(--emerald-soft)] border-[var(--emerald)] text-[var(--text-primary)]'
                  : answered && isSel && !isOk
                    ? 'bg-[var(--amber-soft)] border-[var(--amber)] text-[var(--text-primary)]'
                    : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer'
              }`}
            >
              {opt}
            </button>
          );
        })}
        <div className="flex gap-2 pt-1">
          {!luckyFreeze && poisonOpt === question.poisonFollowUp.correctIndex && (
            <button
              type="button"
              onClick={handleLuckyGuess}
              className="flex-1 py-2.5 rounded-xl border border-[var(--amber-border)] bg-[var(--amber-soft)] text-xs font-semibold text-[var(--amber-text)] cursor-pointer"
            >
              Lucky guess? Freeze (+0)
            </button>
          )}
          {poisonOpt !== null && (
            <button
              type="button"
              onClick={() => setStage(4)}
              className="flex-1 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-bold cursor-pointer"
            >
              Recap →
            </button>
          )}
        </div>
      </div>
    );
  } else {
    controlsPane = (
      <div className="space-y-2">
        <button
          type="button"
          onClick={advanceNext}
          className="w-full py-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          {activeFeedIndex + 1 >= cardIds.length ? 'Finish Today’s Deck' : 'Next Card'} <ArrowRight className="w-4 h-4" />
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => openDeepDive(topic.id, 'essay')}
            className="py-2.5 px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
          >
            Read 10m breakdown →
          </button>
          <button
            type="button"
            onClick={() => injectGoDeeperCard(topic.id, question.level)}
            className="py-2.5 px-3 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] text-xs font-bold text-[var(--accent-text)] cursor-pointer"
          >
            Go Deeper on This
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 overflow-y-auto arch-scroll px-3.5 sm:px-6 pt-3 pb-6">
      <div className="max-w-5xl mx-auto flex flex-col gap-3.5 md:min-h-full md:grid md:grid-cols-2 md:gap-8 md:items-center">
        <div className="min-w-0">{contextPane}</div>
        <div className="min-w-0 pb-2 md:self-end md:pb-4">{controlsPane}</div>
      </div>
    </div>
  );
}
