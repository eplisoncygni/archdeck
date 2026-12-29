import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, CheckCircle2, ChevronDown, Circle, HelpCircle, Sparkles, X, Zap } from 'lucide-react';
import { ACTIVE_MAX_MODULE, useArchDeck } from '../../context/ArchDeckContext';
import { ALL_TOPICS, QUESTION_MAP, TOPIC_MAP } from '../../data/content';
import { LEVEL_LABELS, type AnswerOutcome } from '../../types/archdeck';
import { countActiveInLast7, getLast7Days } from '../../lib/consistency';
import { ArchGraphView } from '../diagrams/ArchGraphView';
import { InlineVocabText } from '../common/InlineVocabText';

export function FeedView() {
  const {
    state,
    todayKey,
    focusLevel,
    feedModuleFilter,
    setFeedModuleFilter,
    jumpToFeedTopic,
    activeFeedIndex,
    setActiveFeedIndex,
    setActiveTopicId,
    getTopicProgress,
    recordAnswer,
    unlockBonus5Cards,
    openDeepDive,
    launchQuiz,
  } = useArchDeck();

  const [modulePickerOpen, setModulePickerOpen] = useState(false);
  const [expandedModules, setExpandedModules] = useState<number[]>([]);

  const activeTopics = useMemo(() => ALL_TOPICS.filter((t) => t.moduleId <= ACTIVE_MAX_MODULE), []);
  const activeModules = useMemo(() => {
    const groups = new Map<number, { id: number; title: string; shortTitle: string; topics: typeof activeTopics }>();
    for (const t of activeTopics) {
      if (!groups.has(t.moduleId)) {
        const shortTitle = t.category.split(',')[0].split('&')[0].trim();
        groups.set(t.moduleId, { id: t.moduleId, title: t.category, shortTitle, topics: [] });
      }
      groups.get(t.moduleId)!.topics.push(t);
    }
    return [...groups.values()].sort((a, b) => a.id - b.id);
  }, [activeTopics]);

  const masteredAll = activeTopics.filter((t) => getTopicProgress(t.id).levelMastery[focusLevel].mastered).length;
  const selectedModule = activeModules.find((m) => m.id === feedModuleFilter) ?? null;
  const selectedMastered = selectedModule
    ? selectedModule.topics.filter((t) => getTopicProgress(t.id).levelMastery[focusLevel].mastered).length
    : masteredAll;
  const selectedTotal = selectedModule ? selectedModule.topics.length : activeTopics.length;
  const selectedLabel = selectedModule ? selectedModule.shortTitle : 'All Modules';

  const session = state.dailySession;
  const cardIds = session?.cardIds ?? [];
  const completedSet = new Set(session?.completedIds ?? []);
  const currentQId = cardIds[activeFeedIndex];
  const rawQuestion = currentQId ? QUESTION_MAP[currentQId] : undefined;
  // Strict level isolation safety check
  const question = rawQuestion && rawQuestion.level === focusLevel ? rawQuestion : undefined;
  const topic = question ? TOPIC_MAP[question.topicId] : undefined;

  const currentModuleTopics = useMemo(
    () => (topic ? activeTopics.filter((t) => t.moduleId === topic.moduleId) : []),
    [activeTopics, topic]
  );
  const currentModuleIdx = topic ? Math.max(0, currentModuleTopics.findIndex((t) => t.id === topic.id)) : 0;

  const renderTopicPickerBar = (maxWidthClass: string) => {
    const activeTopicStatus = topic ? getTopicProgress(topic.id).levelMastery[focusLevel] : null;
    const topicClean = topic ? topic.title.split('(')[0].trim() : null;

    return (
      <div className="shrink-0 px-4 sm:px-6 pt-3 pb-2">
        <div className={`${maxWidthClass} mx-auto flex items-center justify-between gap-2`}>
          <button
            type="button"
            onClick={() => {
              setExpandedModules([topic?.moduleId ?? feedModuleFilter ?? 1]);
              setModulePickerOpen(true);
            }}
            aria-label={topicClean ? `Switch topic, currently ${topicClean}` : `Filter Feed module, currently ${selectedLabel}`}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-card)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer transition-colors min-w-0"
          >
            {topic && topicClean && activeTopicStatus ? (
              <>
                <span className="text-[var(--accent-text)] shrink-0">M{topic.moduleId}</span>
                <span className="truncate">{topicClean}</span>
                {activeTopicStatus.mastered ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[var(--emerald-text)] shrink-0" />
                ) : (
                  <span className="text-[var(--text-muted)] tabular-nums shrink-0">
                    {activeTopicStatus.streakCount}/3
                  </span>
                )}
              </>
            ) : (
              <>
                {selectedModule && (
                  <span className="text-[var(--accent-text)] shrink-0">M{selectedModule.id}</span>
                )}
                <span className="truncate">
                  {selectedModule ? selectedModule.shortTitle.replace(/^\d+\.\s*/, '') : 'All Modules'}
                </span>
                <span className="text-[var(--text-muted)] tabular-nums shrink-0">
                  {selectedMastered}/{selectedTotal}
                </span>
              </>
            )}
            <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
          </button>

          {topic && currentModuleTopics.length > 0 && (
            <span className="text-xs font-semibold text-[var(--text-muted)] tabular-nums shrink-0">
              Card {currentModuleIdx + 1} of {currentModuleTopics.length}
            </span>
          )}
        </div>
      </div>
    );
  };

  const allModulesExpanded =
    activeModules.length > 0 && expandedModules.length === activeModules.length;

  const modulePickerSheet = modulePickerOpen ? (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[var(--backdrop)]"
      role="dialog"
      aria-modal="true"
      aria-label="Choose Feed Topic"
      onClick={() => setModulePickerOpen(false)}
    >
      <div
        className="w-full max-w-lg max-h-[82dvh] overflow-y-auto arch-scroll rounded-t-2xl sm:rounded-2xl border-t border-x sm:border border-[var(--border)] bg-[var(--bg-card)] p-5 space-y-4 safe-pb anim-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-[var(--border)] mx-auto -mt-1 sm:hidden" />
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[var(--text-primary)]">Choose a Card</h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Strictly at {LEVEL_LABELS[focusLevel].short} across all {ACTIVE_MAX_MODULE} modules.
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                setExpandedModules(allModulesExpanded ? [] : activeModules.map((m) => m.id))
              }
              className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer transition-colors"
            >
              {allModulesExpanded ? 'Collapse all' : 'Expand all'}
            </button>
            <button
              type="button"
              onClick={() => setModulePickerOpen(false)}
              className="p-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] cursor-pointer"
              aria-label="Close topic picker"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setFeedModuleFilter(null);
            setModulePickerOpen(false);
          }}
          className={`w-full text-left px-3.5 py-2.5 rounded-xl border cursor-pointer transition-colors flex items-center justify-between gap-3 ${
            feedModuleFilter === null
              ? 'bg-[var(--accent-soft)] border-[var(--accent)]'
              : 'bg-[var(--bg-subtle)] border-[var(--border)] hover:border-[var(--accent)]'
          }`}
        >
          <span className="text-sm font-bold text-[var(--text-primary)]">All Modules (Breadth-First)</span>
          <span className="text-xs font-bold tabular-nums text-[var(--text-muted)] shrink-0">
            {masteredAll}/{activeTopics.length}
          </span>
        </button>

        <div className="space-y-2.5">
          {activeModules.map((mod) => {
            const modDone = mod.topics.filter((t) => getTopicProgress(t.id).levelMastery[focusLevel].mastered).length;
            const modAllDone = modDone === mod.topics.length && mod.topics.length > 0;
            const isExpanded = expandedModules.includes(mod.id);
            return (
              <div key={mod.id} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] overflow-hidden">
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() =>
                    setExpandedModules((cur) =>
                      cur.includes(mod.id) ? cur.filter((id) => id !== mod.id) : [...cur, mod.id]
                    )
                  }
                  className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-[var(--bg-card)] transition-colors"
                >
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] truncate">
                    {mod.title}
                  </span>
                  <span className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-xs font-bold tabular-nums ${
                        modAllDone ? 'text-[var(--emerald-text)]' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {modDone}/{mod.topics.length}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[var(--text-muted)] transition-transform ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                    />
                  </span>
                </button>

                {isExpanded && (
                  <div className="px-2.5 pb-2.5 pt-1 space-y-1.5 border-t border-[var(--border-subtle)]">
                    {mod.topics.map((t) => {
                      const st = getTopicProgress(t.id).levelMastery[focusLevel];
                      const isActive = topic?.id === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            jumpToFeedTopic(t.id);
                            setModulePickerOpen(false);
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg border cursor-pointer transition-colors flex items-center justify-between gap-3 ${
                            isActive
                              ? 'bg-[var(--accent-soft)] border-[var(--accent)]'
                              : 'bg-[var(--bg-card)] border-[var(--border-subtle)] hover:border-[var(--accent)]'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            {st.mastered ? (
                              <CheckCircle2 className="w-4 h-4 shrink-0 text-[var(--emerald-text)]" />
                            ) : st.streakCount > 0 ? (
                              <span className="shrink-0 px-1.5 py-0.5 rounded-md bg-[var(--bg-subtle)] text-[var(--accent-text)] text-xs font-bold tabular-nums leading-none">
                                {st.streakCount}/3
                              </span>
                            ) : (
                              <Circle className="w-4 h-4 shrink-0 text-[var(--text-muted)] opacity-50" />
                            )}
                            <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                              {t.title.split('(')[0].trim()}
                            </span>
                          </span>
                          {isActive && (
                            <span className="text-xs font-bold text-[var(--accent-text)] shrink-0">Current</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  ) : null;

  const isLayman = focusLevel === 'layman';
  const isIntern = focusLevel === 'intern';
  const isSimpleMode = isLayman || isIntern;

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedOpt, setSelectedOpt] = useState<number | 'unsure' | null>(null);
  const [bnTarget, setBnTarget] = useState<string | null>(null);
  const [bnChecked, setBnChecked] = useState(false);
  const [showLayman, setShowLayman] = useState(false);
  const [poisonOpt, setPoisonOpt] = useState<number | null>(null);
  const [luckyFreeze, setLuckyFreeze] = useState(false);
  const [lastResult, setLastResult] = useState<{ promotedTo: string | null; streakDelta: 1 | 0 | -1 } | null>(null);
  const [committed, setCommitted] = useState(false);

  useEffect(() => {
    if (topic) setActiveTopicId(topic.id);
    setStep(1);
    setSelectedOpt(null);
    setBnTarget(null);
    setBnChecked(false);
    setShowLayman(false);
    setPoisonOpt(null);
    setLuckyFreeze(false);
    setLastResult(null);
    setCommitted(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQId, focusLevel]);

  const commitOnce = (outcome: AnswerOutcome) => {
    if (!question || committed) return;
    setCommitted(true);
    const res = recordAnswer(question, outcome, true);
    setLastResult(res);
  };

  // --- HARD STOP: "You're Caught Up for Today" ---
  if (!question || !topic || activeFeedIndex >= cardIds.length) {
    const days = getLast7Days(state.activityLog, todayKey);
    const activeCount = countActiveInLast7(state.activityLog, todayKey);
    const lv = LEVEL_LABELS[focusLevel];

    return (
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {renderTopicPickerBar('max-w-[60ch]')}
        <div className="flex-1 min-h-0 overflow-y-auto arch-scroll px-4 py-8 flex items-center justify-center">
          <div className="w-full max-w-md arch-card rounded-2xl p-6 text-center space-y-5 anim-in">
            <div className="w-12 h-12 rounded-2xl bg-[var(--emerald-soft)] border border-[var(--emerald-border)] text-[var(--emerald-text)] mx-auto flex items-center justify-center">
              <Check className="w-6 h-6" />
            </div>

            <div className="space-y-1.5">
              <h1 className="text-xl font-bold text-[var(--text-primary)]">You’re Caught Up for Today</h1>
              <p className="text-sm text-[var(--text-muted)]">
                Finished {completedSet.size} {lv.short} card{completedSet.size === 1 ? '' : 's'} in{' '}
                {selectedModule ? selectedModule.title : 'All Modules'}.
              </p>
            </div>

          {(session?.unlockedSummaries?.length ?? 0) > 0 && (
            <div className="rounded-xl border border-[var(--emerald-border)] bg-[var(--emerald-soft)] p-3.5 text-left text-sm space-y-1">
              <div className="font-bold text-[var(--emerald-text)] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" /> Mastered Today
              </div>
              {session!.unlockedSummaries.map((s) => (
                <div key={s} className="text-[var(--text-primary)] text-xs">• {s}</div>
              ))}
            </div>
          )}

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5 text-left space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--text-primary)]">Last 7 Days</span>
              <span className="font-bold text-[var(--emerald-text)] tabular-nums">{activeCount} of 7 days</span>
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

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={unlockBonus5Cards}
              className="w-full py-3.5 px-4 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-base font-bold cursor-pointer transition-colors"
            >
              +5 More {lv.tag} Cards
            </button>
            <button
              type="button"
              onClick={() =>
                openDeepDive(
                  selectedModule?.topics[0]?.id || activeTopics[0]?.id || 'latency-vs-throughput',
                  'levels'
                )
              }
              className="w-full py-3 px-4 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
            >
              Browse {selectedModule ? selectedModule.shortTitle : 'All'} {lv.tag} Guides →
            </button>
          </div>
          </div>
        </div>
        {modulePickerSheet}
      </div>
    );
  }

  const progress = getTopicProgress(topic.id);
  const lv = LEVEL_LABELS[focusLevel];
  const levelContent = topic.levels[focusLevel];
  const lvlStreak = progress.levelMastery[focusLevel].streakCount;
  const lvlMastered = progress.levelMastery[focusLevel].mastered;
  const isBottleneck = !isSimpleMode && question.kind === 'tap-bottleneck' && Boolean(question.bottleneckGraph);
  const hasPoison = !isSimpleMode && Boolean(question.poisonFollowUp);
  const cleanTitle = topic.title.split('(')[0].trim();

  const feedStep1Bar = (
    <div className="flex items-center gap-2">
      <button
        type="button"
        disabled={activeFeedIndex <= 0}
        onClick={() => setActiveFeedIndex(Math.max(0, activeFeedIndex - 1))}
        aria-label="Previous card"
        title="Previous card"
        className="w-12 h-12 shrink-0 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-primary)] flex items-center justify-center transition-colors cursor-pointer hover:border-[var(--accent)] disabled:opacity-30 disabled:cursor-default disabled:hover:border-[var(--border)]"
      >
        <ArrowLeft className="w-5 h-5" />
      </button>

      <button
        type="button"
        onClick={() => openDeepDive(topic.id, 'levels')}
        aria-label="Open Deep Dive"
        title="Deep Dive"
        className="flex-1 h-12 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] hover:border-[var(--accent)] text-[var(--text-primary)] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
      >
        <BookOpen className="w-5 h-5 shrink-0" />
        <span className="hidden sm:inline text-sm font-semibold">Deep Dive</span>
      </button>

      <button
        type="button"
        onClick={() => setStep(2)}
        aria-label="Test yourself"
        title="Test"
        className="flex-1 h-12 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
      >
        <Zap className="w-5 h-5 shrink-0" />
        <span className="hidden sm:inline text-sm font-bold">Test</span>
      </button>

      <button
        type="button"
        onClick={() => setActiveFeedIndex(activeFeedIndex + 1)}
        aria-label={activeFeedIndex + 1 >= cardIds.length ? 'Finish deck' : 'Next card'}
        title="Next card"
        className="w-12 h-12 shrink-0 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] hover:border-[var(--accent)] text-[var(--text-primary)] flex items-center justify-center transition-colors cursor-pointer"
      >
        <ArrowRight className="w-5 h-5" />
      </button>
    </div>
  );

  // Extract a clean intro body paragraph without trailing colons
  const introBody = (() => {
    const first = levelContent.sections[0]?.body?.trim() || '';
    if (first && !first.endsWith(':')) return first;
    const alt = levelContent.sections.find((s) => s.body && !s.body.trim().endsWith(':'))?.body?.trim();
    return alt || '';
  })();

  const handleMcq = (idx: number | 'unsure') => {
    if (selectedOpt !== null) return;
    setSelectedOpt(idx);
    if (idx === 'unsure') {
      setShowLayman(true);
      commitOnce('not-sure');
    } else if (idx === question.correctIndex) {
      if (hasPoison) {
        setStep(3);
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
    if (bnTarget === question.correctTargetId) {
      if (hasPoison) setStep(3);
      else commitOnce('confident-correct');
    } else {
      commitOnce('wrong');
    }
  };

  const handlePoison = (idx: number) => {
    if (poisonOpt !== null || !question.poisonFollowUp) return;
    setPoisonOpt(idx);
    commitOnce(idx === question.poisonFollowUp.correctIndex ? 'confident-correct' : 'partial-poison-miss');
  };

  const handleLucky = () => {
    if (luckyFreeze) return;
    setLuckyFreeze(true);
    recordAnswer(question, 'lucky-guess', true);
    setLastResult({ promotedTo: null, streakDelta: 0 });
  };

  // =========================================================================
  // CALM L0 / L1 TWO-BEAT FLOW (Zero Senior Clutter, 16px Body Typography)
  // =========================================================================
  if (isSimpleMode) {
    const answered = selectedOpt !== null;
    const isCorrect = selectedOpt === question.correctIndex;
    const internTerms = isIntern ? topic.vocab.slice(0, 3) : [];

    const progressPct = Math.min(100, Math.round(((currentModuleIdx + 1) / Math.max(1, currentModuleTopics.length)) * 100));

    return (
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {renderTopicPickerBar('max-w-[60ch]')}
        <div className="shrink-0 h-0.5 w-full bg-[var(--border-subtle)]" aria-hidden="true">
          <div
            className="h-full bg-[var(--accent)] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto arch-scroll px-4 sm:px-6 py-4">
          <div className="max-w-[60ch] mx-auto min-h-full flex flex-col justify-between gap-6">
          {/* Upper Reading / Question Area */}
          <div className="space-y-4 anim-in">
            <div className="text-xs font-bold uppercase tracking-wider" style={{ color: lv.colorVar }}>
              {cleanTitle}
            </div>

            {step === 1 ? (
              <div className="space-y-5">
                <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)] leading-tight tracking-tight">
                  {levelContent.headline}
                </h1>

                {levelContent.analogy && (
                  <blockquote className="border-l-4 border-[var(--accent)] bg-[var(--bg-subtle)] pl-4 pr-4 py-3.5 rounded-r-xl text-base leading-7 text-[var(--text-primary)]">
                    {levelContent.analogy}
                  </blockquote>
                )}

                {introBody && (
                  <p className="text-base leading-7 text-[var(--text-secondary)]">
                    {isLayman ? introBody : <InlineVocabText text={introBody} />}
                  </p>
                )}

                {isIntern && internTerms.length > 0 && (
                  <div className="pt-1 space-y-2">
                    <div className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                      Key words to know (tap to define)
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {internTerms.map((vt) => (
                        <InlineVocabText key={vt.id} text={vt.term.split('(')[0].trim()} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {!answered && (
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Read card
                  </button>
                )}
                <h2 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] leading-snug">
                  {question.prompt}
                </h2>

                {answered && (
                  <div
                    className={`rounded-2xl border p-4 space-y-2 anim-in ${
                      isCorrect
                        ? 'bg-[var(--emerald-soft)] border-[var(--emerald-border)]'
                        : 'bg-[var(--amber-soft)] border-[var(--amber-border)]'
                    }`}
                  >
                    <div className="text-sm font-bold text-[var(--text-primary)]">
                      {isCorrect
                        ? '✓ Nice! You got it.'
                        : selectedOpt === 'unsure'
                          ? 'No worries — here is the simple idea:'
                          : 'Close — here is why:'}
                    </div>
                    <p className="text-base leading-7 text-[var(--text-primary)]">
                      {showLayman ? question.laymanHint : question.explanation}
                    </p>
                    {!isCorrect && (
                      <button
                        type="button"
                        onClick={() => setShowLayman((v) => !v)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--amber-text)] underline cursor-pointer pt-1"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                        {showLayman ? 'Show plain answer' : 'Still confused? Try another analogy'}
                      </button>
                    )}
                    <div className="pt-2 border-t border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)]">
                      {lvlMastered
                        ? `✓ ${lv.tag} mastered on ${cleanTitle}!`
                        : `${lv.tag} progress on ${cleanTitle}: ${lvlStreak} / 3`}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Bottom-Third One-Thumb Action Area (Step 2 quiz options stay with card; Step 1 4-button bar is pinned below) */}
          {step !== 1 && (
            <div className="space-y-2.5 pb-2">
              <>
                <div className="space-y-2.5">
                  {question.options.map((opt, idx) => {
                    const isOk = answered && idx === question.correctIndex;
                    const isBad = answered && selectedOpt === idx && idx !== question.correctIndex;
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={answered}
                        onClick={() => handleMcq(idx)}
                        className={`w-full py-3.5 px-4 rounded-xl border text-[15px] leading-snug text-left transition-colors ${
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

                {!answered && (
                  <button
                    type="button"
                    onClick={() => handleMcq('unsure')}
                    className="w-full py-2.5 rounded-xl text-sm font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    Not sure — show me
                  </button>
                )}
              </>
            </div>
          )}
        </div>
        </div>
        {(step === 1 || answered) && (
          <div className="shrink-0 px-4 sm:px-6 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-app)]">
            <div className="max-w-[60ch] mx-auto">
              {step === 1 ? (
                feedStep1Bar
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveFeedIndex(activeFeedIndex + 1)}
                  className="w-full h-12 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-base font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  {activeFeedIndex + 1 >= cardIds.length ? 'Finish Today’s Deck' : 'Next Card'}{' '}
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}
        {modulePickerSheet}
      </div>
    );
  }

  // =========================================================================
  // L2 / L3 / L4 FULL ACTIVE-RECALL FLOW (Still Breathable 15-16px Typography)
  // =========================================================================
  const bnTargetChips = question.bottleneckGraph
    ? [
        ...question.bottleneckGraph.nodes.map((n) => ({ id: n.id, label: n.label })),
        ...question.bottleneckGraph.edges
          .filter((e) => e.hot || e.id === question.correctTargetId)
          .map((e) => ({ id: e.id, label: e.label || `${e.from} → ${e.to}` })),
      ].slice(0, 4)
    : [];

  const contextPane = (
    <div className="space-y-3">
      <div className="text-xs font-bold uppercase tracking-wider" style={{ color: lv.colorVar }}>
        {cleanTitle} · {question.angle}
      </div>

      <div className="arch-card rounded-2xl p-5 space-y-4 anim-in">
        {question.constraintShift && step >= 2 && (
          <div className="flex flex-col sm:flex-row sm:flex-wrap gap-1.5 text-xs">
            <span className="px-2.5 py-1 rounded-full bg-[var(--bg-subtle)] border border-[var(--border)] text-[var(--text-secondary)]">
              Baseline: {question.constraintShift.baseline}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-[var(--rose-soft)] border border-[var(--rose-border)] text-[var(--rose-text)] font-semibold">
              → Twist: {question.constraintShift.mutation}
            </span>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-3.5">
            <h1 className="text-xl font-bold text-[var(--text-primary)] leading-snug">
              {levelContent.headline}
            </h1>
            {levelContent.analogy && (
              <blockquote className="border-l-3 border-[var(--accent)] bg-[var(--bg-subtle)] pl-3.5 pr-3 py-2.5 rounded-r-xl text-sm leading-relaxed text-[var(--text-secondary)]">
                {levelContent.analogy}
              </blockquote>
            )}
            {introBody && (
              <p className="text-base leading-7 text-[var(--text-secondary)]">
                <InlineVocabText text={introBody} />
              </p>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3.5">
            {selectedOpt === null && !bnChecked && (
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Read card
              </button>
            )}
            <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] leading-snug">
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
            {(selectedOpt !== null || bnChecked) && (
              <div
                className={`rounded-xl border p-3.5 text-sm leading-relaxed space-y-2 anim-in ${
                  selectedOpt === question.correctIndex || (bnChecked && bnTarget === question.correctTargetId)
                    ? 'bg-[var(--emerald-soft)] border-[var(--emerald-border)]'
                    : 'bg-[var(--amber-soft)] border-[var(--amber-border)]'
                }`}
              >
                <div className="font-bold text-[var(--text-primary)]">
                  {selectedOpt === question.correctIndex || (bnChecked && bnTarget === question.correctTargetId)
                    ? '✓ Correct!'
                    : 'Zero-penalty miss — here is why:'}
                </div>
                <p className="text-[var(--text-primary)]">{showLayman ? question.laymanHint : question.explanation}</p>
                {selectedOpt !== question.correctIndex && (
                  <button
                    type="button"
                    onClick={() => setShowLayman((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[var(--amber-text)] underline cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    {showLayman ? 'Show technical explanation' : 'Still confused? Layman analogy'}
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {step === 3 && question.poisonFollowUp && (
          <div className="space-y-3">
            <div className="text-xs font-bold text-[var(--emerald-text)]">✓ Main call right — now check the trade-off:</div>
            <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] leading-snug">
              {question.poisonFollowUp.prompt}
            </h2>
            {poisonOpt !== null && (
              <div className="rounded-xl border border-[var(--emerald-border)] bg-[var(--emerald-soft)] p-3.5 text-sm leading-relaxed text-[var(--text-primary)]">
                {question.poisonFollowUp.explanation}
              </div>
            )}
          </div>
        )}

        {step === 4 && (
          <div className="space-y-3">
            <div className="border-l-4 border-[var(--emerald)] bg-[var(--bg-subtle)] rounded-r-xl p-3.5 text-base leading-7 text-[var(--text-primary)]">
              <InlineVocabText text={question.explanation} />
            </div>
            <div className="text-xs font-semibold text-[var(--text-muted)]">
              {lastResult?.promotedTo
                ? `✓ ${lv.tag} mastered on ${cleanTitle}!`
                : lastResult?.streakDelta === 0
                  ? 'Streak frozen (+0 · review tomorrow)'
                  : `${lv.tag} progress on ${cleanTitle}: ${lvlStreak} / 3`}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  let controlsPane: React.ReactNode = null;
  if (step === 1) {
    controlsPane = (
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => launchQuiz('gate', topic.id)}
          className="w-full py-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:border-[var(--accent)] cursor-pointer transition-colors"
        >
          Test out on {lv.tag} →
        </button>
      </div>
    );
  } else if (step === 2) {
    controlsPane = isBottleneck ? (
      <div className="space-y-2.5">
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
        <div className="grid grid-cols-2 gap-2">
          {bnTargetChips.map((chip) => {
            const active = bnTarget === chip.id;
            const ok = bnChecked && chip.id === question.correctTargetId;
            const bad = bnChecked && active && chip.id !== question.correctTargetId;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => !bnChecked && setBnTarget(chip.id)}
                className={`py-3 px-3 rounded-xl border text-xs sm:text-sm font-semibold text-left cursor-pointer ${
                  ok
                    ? 'bg-[var(--emerald-soft)] border-[var(--emerald)] text-[var(--emerald-text)]'
                    : bad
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
        {!bnChecked ? (
          <button
            type="button"
            disabled={!bnTarget}
            onClick={handleCheckBottleneck}
            className={`w-full py-3.5 rounded-xl text-base font-bold ${
              bnTarget ? 'bg-[var(--accent)] text-[var(--accent-fg)] cursor-pointer' : 'bg-[var(--bg-subtle)] text-[var(--text-muted)] border border-[var(--border)]'
            }`}
          >
            Lock Target
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setStep(4)}
            className="w-full py-3.5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-base font-bold cursor-pointer"
          >
            See Recap →
          </button>
        )}
      </div>
    ) : (
      <div className="space-y-2.5">
        {question.options.map((opt, idx) => {
          const answered = selectedOpt !== null;
          const isOk = answered && idx === question.correctIndex;
          const isBad = answered && selectedOpt === idx && idx !== question.correctIndex;
          return (
            <button
              key={idx}
              type="button"
              disabled={answered}
              onClick={() => handleMcq(idx)}
              className={`w-full py-3.5 px-4 rounded-xl border text-[15px] leading-snug text-left transition-colors ${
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
        <div className="flex gap-2">
          {selectedOpt === null ? (
            <button
              type="button"
              onClick={() => handleMcq('unsure')}
              className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-[var(--text-muted)] cursor-pointer"
            >
              Not sure — show me
            </button>
          ) : (
            <>
              {selectedOpt === question.correctIndex && !luckyFreeze && (
                <button
                  type="button"
                  onClick={handleLucky}
                  className="flex-1 py-2.5 rounded-xl border border-[var(--amber-border)] bg-[var(--amber-soft)] text-xs font-bold text-[var(--amber-text)] cursor-pointer"
                >
                  Lucky guess? (+0)
                </button>
              )}
              <button
                type="button"
                onClick={() => setStep(4)}
                className="flex-1 py-3 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-bold cursor-pointer"
              >
                Continue →
              </button>
            </>
          )}
        </div>
      </div>
    );
  } else if (step === 3 && question.poisonFollowUp) {
    controlsPane = (
      <div className="space-y-2.5">
        {question.poisonFollowUp.options.map((opt, idx) => {
          const answered = poisonOpt !== null;
          const isOk = answered && idx === question.poisonFollowUp!.correctIndex;
          const isBad = answered && poisonOpt === idx && !isOk;
          return (
            <button
              key={idx}
              type="button"
              disabled={answered}
              onClick={() => handlePoison(idx)}
              className={`w-full py-3.5 px-4 rounded-xl border text-[15px] leading-snug text-left transition-colors ${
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
        {poisonOpt !== null && (
          <button
            type="button"
            onClick={() => setStep(4)}
            className="w-full py-3.5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-base font-bold cursor-pointer"
          >
            Recap →
          </button>
        )}
      </div>
    );
  } else {
    controlsPane = (
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={() => setActiveFeedIndex(activeFeedIndex + 1)}
          className="w-full py-3.5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-base font-bold flex items-center justify-center gap-2 cursor-pointer"
        >
          {activeFeedIndex + 1 >= cardIds.length ? 'Finish Today’s Deck' : 'Next Card'} <ArrowRight className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => openDeepDive(topic.id, 'levels')}
          className="w-full py-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-sm font-semibold text-[var(--text-primary)] flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <BookOpen className="w-4 h-4" /> Deep Dive
        </button>
      </div>
    );
  }

  const fullProgressPct = Math.min(100, Math.round(((currentModuleIdx + 1) / Math.max(1, currentModuleTopics.length)) * 100));

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
      {renderTopicPickerBar('max-w-5xl')}
      <div className="shrink-0 h-0.5 w-full bg-[var(--border-subtle)]" aria-hidden="true">
        <div
          className="h-full bg-[var(--accent)] transition-all duration-300"
          style={{ width: `${fullProgressPct}%` }}
        />
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto arch-scroll px-4 sm:px-6 pt-3 pb-6">
        <div className="max-w-5xl mx-auto flex flex-col gap-5 md:min-h-full md:grid md:grid-cols-2 md:gap-8 md:items-center">
          <div className="min-w-0">{contextPane}</div>
          <div className="min-w-0 pb-2 md:self-end md:pb-4">{controlsPane}</div>
        </div>
      </div>
      {step === 1 && (
        <div className="shrink-0 px-4 sm:px-6 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-app)]">
          <div className="max-w-5xl mx-auto">{feedStep1Bar}</div>
        </div>
      )}
      {modulePickerSheet}
    </div>
  );
}
