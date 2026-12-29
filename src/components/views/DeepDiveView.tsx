import { useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronDown, Circle, Columns2, Maximize2, Search, X } from 'lucide-react';
import { ACTIVE_MAX_MODULE, useArchDeck } from '../../context/ArchDeckContext';
import { ALL_TOPICS, ALL_VOCAB, TOPIC_MAP } from '../../data/content';
import { LEVEL_LABELS, type DeepLens } from '../../types/archdeck';
import { ArchGraphView } from '../diagrams/ArchGraphView';
import { ConceptFigure } from '../diagrams/ConceptFigures';
import { InlineVocabText } from '../common/InlineVocabText';

export function DeepDiveView() {
  const {
    focusLevel,
    activeTopicId,
    setActiveTopicId,
    deepLens,
    setDeepLens,
    deepSubTab,
    setDeepSubTab,
    deepZen,
    setDeepZen,
    getTopicProgress,
    launchQuiz,
    openVocab,
  } = useArchDeck();

  const [selectedPatternIdx, setSelectedPatternIdx] = useState(0);
  const [lexQuery, setLexQuery] = useState('');
  const [showAllLex, setShowAllLex] = useState(false);
  const [topicPickerOpen, setTopicPickerOpen] = useState(false);
  const [expandedModules, setExpandedModules] = useState<number[]>([]);
  const readerScrollRef = useRef<HTMLDivElement>(null);

  const activeTopics = useMemo(() => ALL_TOPICS.filter((t) => t.moduleId <= ACTIVE_MAX_MODULE), []);
  const activeModules = useMemo(() => {
    const groups = new Map<number, { id: number; title: string; topics: typeof activeTopics }>();
    for (const t of activeTopics) {
      if (!groups.has(t.moduleId)) {
        groups.set(t.moduleId, { id: t.moduleId, title: t.category, topics: [] });
      }
      groups.get(t.moduleId)!.topics.push(t);
    }
    return [...groups.values()].sort((a, b) => a.id - b.id);
  }, [activeTopics]);
  const topic = TOPIC_MAP[activeTopicId] || activeTopics[0] || ALL_TOPICS[0];
  const lv = LEVEL_LABELS[focusLevel];
  const levelData = topic.levels[focusLevel];
  const isLayman = focusLevel === 'layman';
  const isIntern = focusLevel === 'intern';
  const showAdvancedChrome = !isLayman && !isIntern;
  const simPattern = topic.simulatorPatterns[selectedPatternIdx] || topic.simulatorPatterns[0];

  const effectiveLens: DeepLens = showAdvancedChrome ? deepLens : 'levels';

  const filteredLexicon = useMemo(() => {
    const q = lexQuery.trim().toLowerCase();
    const base = showAllLex
      ? ALL_VOCAB
      : ALL_VOCAB.filter((v) => v.topicId === topic.id && v.level === focusLevel);
    const list = q
      ? base.filter(
          (v) =>
            v.term.toLowerCase().includes(q) ||
            v.definition.toLowerCase().includes(q) ||
            v.whyItMatters.toLowerCase().includes(q)
        )
      : base;
    return list.slice(0, 48);
  }, [lexQuery, focusLevel, showAllLex, topic.id]);

  // Minimal sub-nav bar (hidden completely at L0 for pure distraction-free reading)
  const subBar = !isLayman ? (
    <div className="shrink-0 px-3.5 sm:px-6 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-app)] flex items-center justify-between gap-2">
      <div className="flex items-center gap-1.5 shrink-0">
        {([
          { id: 'reader' as const, label: `${lv.tag} Guide` },
          { id: 'lexicon' as const, label: 'Key Words' },
        ]).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setDeepSubTab(tab.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
              (deepSubTab === 'tree' ? 'reader' : deepSubTab) === tab.id
                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                : 'bg-[var(--bg-card)] border border-[var(--border)] text-[var(--text-secondary)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {deepSubTab !== 'lexicon' && showAdvancedChrome && (
        <button
          type="button"
          onClick={() => setDeepZen(!deepZen)}
          className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--accent)] cursor-pointer whitespace-nowrap"
        >
          {deepZen ? <Columns2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          {deepZen ? 'Split View' : 'Zen Read'}
        </button>
      )}
    </div>
  ) : null;

  const currentTopicStatus = getTopicProgress(topic.id).levelMastery[focusLevel];
  const topicCleanTitle = topic.title.split('(')[0].trim();

  const currentModuleTopics = useMemo(
    () => activeTopics.filter((t) => t.moduleId === topic.moduleId),
    [activeTopics, topic.moduleId]
  );
  const currentModuleIdx = currentModuleTopics.findIndex((t) => t.id === topic.id);
  const prevTopic = currentModuleIdx > 0 ? currentModuleTopics[currentModuleIdx - 1] : null;
  const nextTopic =
    currentModuleIdx >= 0 && currentModuleIdx < currentModuleTopics.length - 1
      ? currentModuleTopics[currentModuleIdx + 1]
      : null;

  const jumpToTopic = (topicId: string) => {
    setActiveTopicId(topicId);
    setSelectedPatternIdx(0);
    readerScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const allModulesExpanded =
    activeModules.length > 0 && expandedModules.length === activeModules.length;

  const topicPickerSheet = topicPickerOpen ? (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[var(--backdrop)]"
      role="dialog"
      aria-modal="true"
      aria-label="Choose Topic Guide"
      onClick={() => setTopicPickerOpen(false)}
    >
      <div
        className="w-full max-w-lg max-h-[82dvh] overflow-y-auto arch-scroll rounded-t-2xl sm:rounded-2xl border-t border-x sm:border border-[var(--border)] bg-[var(--bg-card)] p-5 space-y-4 safe-pb anim-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-[var(--border)] mx-auto -mt-1 sm:hidden" />
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[var(--text-primary)]">Choose a Guide</h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Reading strictly at {lv.short} across all {ACTIVE_MAX_MODULE} modules.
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
              onClick={() => setTopicPickerOpen(false)}
              className="p-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] cursor-pointer"
              aria-label="Close topic picker"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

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
                      const isActive = t.id === topic.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            setActiveTopicId(t.id);
                            setSelectedPatternIdx(0);
                            setDeepSubTab('reader');
                            setTopicPickerOpen(false);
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
                            <span className="text-xs font-bold text-[var(--accent-text)] shrink-0">Reading</span>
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

  // --- SUB-TAB: KEY WORDS (Hidden at L0 so L0 stays jargon-free) ---
  if (deepSubTab === 'lexicon' && !isLayman) {
    return (
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {subBar}
        <div className="flex-1 overflow-y-auto arch-scroll px-4 sm:px-6 py-5">
          <div className="max-w-4xl mx-auto space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h1 className="text-xl font-bold text-[var(--text-primary)]">
                  Key Words · {showAllLex ? 'All 398 Terms' : `${topicCleanTitle} (${lv.tag})`}
                </h1>
                <p className="text-sm text-[var(--text-muted)]">Tap any card for its simple analogy and why it matters.</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowAllLex((v) => {
                    if (v) setLexQuery('');
                    return !v;
                  });
                }}
                className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold text-[var(--text-secondary)] cursor-pointer"
              >
                {showAllLex ? `This Topic (${lv.tag})` : 'Show All 398'}
              </button>
            </div>
            {showAllLex && (
              <div className="relative">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={lexQuery}
                  onChange={(e) => setLexQuery(e.target.value)}
                  placeholder="Search terms..."
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredLexicon.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => openVocab(v)}
                  className="text-left p-4 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] hover:border-[var(--accent)] cursor-pointer space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[var(--accent-text)]">{v.term}</span>
                    <span className="text-xs text-[var(--text-muted)]">{LEVEL_LABELS[v.level].tag}</span>
                  </div>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{v.definition}</p>
                </button>
              ))}
            </div>
            {filteredLexicon.length === 0 && (
              <p className="text-sm text-[var(--text-muted)] text-center py-8">
                No key words match{lexQuery.trim() ? ` “${lexQuery.trim()}”` : ` ${topicCleanTitle} at ${lv.short}`}.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // --- SUB-TAB: READER (STRICTLY FOCUSED ON `focusLevel`) ---
  const articleBody = (
    <article className={`space-y-6 ${!showAdvancedChrome || deepZen ? 'max-w-[62ch] mx-auto py-2' : 'max-w-prose'}`}>
      {/* Compact Topic Picker Pill -> Bottom Sheet + Module Counter */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            setExpandedModules([topic.moduleId]);
            setTopicPickerOpen(true);
          }}
          aria-label={`Switch guide, currently ${topicCleanTitle}`}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-card)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer transition-colors min-w-0"
        >
          <span className="text-[var(--accent-text)] shrink-0">M{topic.moduleId}</span>
          <span className="truncate">{topicCleanTitle}</span>
          {currentTopicStatus.mastered ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-[var(--emerald-text)] shrink-0" />
          ) : (
            <span className="text-[var(--text-muted)] tabular-nums shrink-0">
              {currentTopicStatus.streakCount}/3
            </span>
          )}
          <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
        </button>

        <span className="text-xs font-semibold text-[var(--text-muted)] tabular-nums shrink-0">
          Card {currentModuleIdx + 1} of {currentModuleTopics.length}
        </span>
      </div>

      {/* Show Essay / STE-100+ switcher ONLY at L2+ */}
      {showAdvancedChrome && (
        <div className="flex flex-wrap items-center justify-end gap-2 pb-4 border-b border-[var(--border-subtle)]">
          <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-0.5 text-xs">
            {([
              { id: 'levels' as const, label: `${lv.tag} Guide` },
              { id: 'essay' as const, label: 'Full Essay' },
              { id: 'ste100' as const, label: 'STE-100+' },
            ]).map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setDeepLens(b.id)}
                className={`px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer ${
                  effectiveLens === b.id
                    ? 'bg-[var(--bg-card)] text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* DEFAULT: BREATHABLE FOCUSED LEVEL GUIDE (16px magazine style, zero card clutter) */}
      {effectiveLens === 'levels' && (
        <div className="space-y-7 text-base leading-7 text-[var(--text-secondary)] anim-in">
          <header className="space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider" style={{ color: lv.colorVar }}>
              {lv.short} · {topic.title.split('(')[0].trim()}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight leading-tight">
              {levelData.headline}
            </h1>
            {isLayman && (
              <p className="text-sm text-[var(--text-muted)]">
                Plain English only — no jargon, no trade-off tables yet.
              </p>
            )}
          </header>

          {levelData.analogy && (
            <blockquote className="border-l-4 border-[var(--accent)] bg-[var(--bg-subtle)] pl-4 pr-4 py-3.5 rounded-r-xl text-base leading-7 text-[var(--text-primary)]">
              <strong className="text-[var(--accent-text)]">Think of it like this: </strong>
              {levelData.analogy}
            </blockquote>
          )}

          {levelData.sections.map((sec, idx) => (
            <section key={idx} className="space-y-3">
              <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-baseline gap-2.5">
                <span className="font-mono text-xs text-[var(--accent-text)]">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span>{sec.title}</span>
              </h2>
              {sec.body && (
                <p>
                  {isLayman ? sec.body : <InlineVocabText text={sec.body} />}
                </p>
              )}
              {sec.bullets && sec.bullets.length > 0 && (
                <ul className="space-y-2.5 pl-5 list-disc">
                  {sec.bullets.map((b, bi) => (
                    <li key={bi}>
                      {isLayman ? b : <InlineVocabText text={b} />}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          {/* Code block only at L1+ */}
          {!isLayman && levelData.code && (
            <pre className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-4 overflow-x-auto text-xs sm:text-sm leading-relaxed font-mono text-[var(--text-primary)]">
              <code>{levelData.code}</code>
            </pre>
          )}

          {/* One-Sentence Takeaway + Action */}
          <section className="pt-5 border-t border-[var(--border-subtle)] space-y-5">
            {levelData.callout?.text && (
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
                  {levelData.callout.title || 'One-Sentence Takeaway'}
                </div>
                <p className="font-editorial text-xl leading-relaxed text-[var(--text-primary)]">
                  “{levelData.callout.text}”
                </p>
              </div>
            )}

            {currentTopicStatus.mastered ? (
              <button
                type="button"
                disabled
                className="w-full py-3.5 px-5 rounded-xl border border-[var(--emerald-border)] bg-[var(--emerald-soft)] text-[var(--emerald-text)] text-base font-bold flex items-center justify-center gap-2 cursor-default"
              >
                <CheckCircle2 className="w-4 h-4" /> Completed {lv.tag} Check
              </button>
            ) : (
              <button
                type="button"
                onClick={() => launchQuiz('gate', topic.id)}
                className="w-full py-3.5 px-5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-base font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                Test me on {lv.short} <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </section>
        </div>
      )}

      {/* L2+ ONLY: FULL EDITORIAL ESSAY */}
      {showAdvancedChrome && effectiveLens === 'essay' && (
        <div className="space-y-7 text-base leading-7 text-[var(--text-secondary)] anim-in">
          <header className="space-y-2 pb-4 border-b border-[var(--border-subtle)]">
            <div className="text-xs font-mono uppercase tracking-wider text-[var(--accent-text)]">{topic.essay.kicker}</div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)] leading-tight">{topic.essay.title}</h1>
            <p className="font-editorial italic text-base text-[var(--text-muted)]">{topic.essay.lede}</p>
          </header>
          <section className="space-y-3">
            {topic.essay.problemParagraphs.map((p, i) => <p key={i}><InlineVocabText text={p} /></p>)}
            {topic.essay.analogy && (
              <blockquote className="border-l-4 border-[var(--accent)] bg-[var(--bg-subtle)] pl-4 pr-3 py-3 rounded-r-xl text-sm leading-6">
                <strong className="text-[var(--accent-text)]">Analogy: </strong>{topic.essay.analogy}
              </blockquote>
            )}
          </section>
          <ConceptFigure id={topic.essay.figureId} caption={topic.essay.figureCaption} />
          <section className="space-y-3">
            {topic.essay.coreIdeaParagraphs.map((p, i) => <p key={i}><InlineVocabText text={p} /></p>)}
          </section>
          <section className="pt-4 border-t border-[var(--border-subtle)] space-y-4">
            <p className="font-editorial text-xl text-[var(--text-primary)]">“{topic.essay.oneSentenceSummary}”</p>
            {currentTopicStatus.mastered ? (
              <button
                type="button"
                disabled
                className="w-full py-3.5 rounded-xl border border-[var(--emerald-border)] bg-[var(--emerald-soft)] text-[var(--emerald-text)] text-base font-bold flex items-center justify-center gap-2 cursor-default"
              >
                <CheckCircle2 className="w-4 h-4" /> Completed {lv.tag} Check
              </button>
            ) : (
              <button
                type="button"
                onClick={() => launchQuiz('gate', topic.id)}
                className="w-full py-3.5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-base font-bold cursor-pointer"
              >
                Test me on {lv.short} →
              </button>
            )}
          </section>
        </div>
      )}

      {/* L2+ ONLY: STE-100+ */}
      {showAdvancedChrome && effectiveLens === 'ste100' && (
        <div className="space-y-4 text-sm leading-relaxed text-[var(--text-secondary)] anim-in">
          {[topic.ste100.pass1, topic.ste100.pass2, topic.ste100.pass3, topic.ste100.pass4].map((p, idx) => (
            <section key={idx} className="arch-card rounded-2xl p-5 space-y-2.5">
              <span className="text-xs font-mono font-bold text-[var(--accent-text)]">PASS {idx + 1} · STE-100+</span>
              <h2 className="text-base font-bold text-[var(--text-primary)]">{p.title}</h2>
              <p className="text-sm text-[var(--text-muted)]">{p.summary}</p>
              {p.sections.map((s, si) => (
                <div key={si} className="space-y-1.5 pt-2 border-t border-[var(--border-subtle)]">
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">{s.heading}</h3>
                  {s.rules && <ul className="list-disc pl-5 space-y-1">{s.rules.map((r, ri) => <li key={ri}>{r}</li>)}</ul>}
                  {s.steps && <ol className="list-decimal pl-5 space-y-1">{s.steps.map((r, ri) => <li key={ri}>{r}</li>)}</ol>}
                </div>
              ))}
            </section>
          ))}
        </div>
      )}
      {/* Minimal Icon-Only Module Chapter Stepper */}
      <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-4">
        <button
          type="button"
          disabled={!prevTopic}
          onClick={() => prevTopic && jumpToTopic(prevTopic.id)}
          aria-label={prevTopic ? `Previous topic: ${prevTopic.title}` : 'First topic in module'}
          className="w-12 h-11 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-primary)] flex items-center justify-center transition-colors cursor-pointer hover:border-[var(--accent)] disabled:opacity-30 disabled:cursor-default disabled:hover:border-[var(--border)]"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <span className="text-xs font-semibold text-[var(--text-muted)] tabular-nums">
          {currentModuleIdx + 1} / {currentModuleTopics.length}
        </span>

        <button
          type="button"
          disabled={!nextTopic}
          onClick={() => nextTopic && jumpToTopic(nextTopic.id)}
          aria-label={nextTopic ? `Next topic: ${nextTopic.title}` : 'Last topic in module'}
          className="w-12 h-11 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-primary)] flex items-center justify-center transition-colors cursor-pointer hover:border-[var(--accent)] disabled:opacity-30 disabled:cursor-default disabled:hover:border-[var(--border)]"
        >
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </article>
  );

  // L2+ ONLY: RIGHT-HAND SIMULATOR & TRADE-OFF MATRIX
  const pinnedPane = (
    <div className="space-y-4">
      {simPattern && (
        <div className="arch-card rounded-2xl p-4 space-y-3">
          <div className="text-xs font-bold text-[var(--text-primary)]">{topic.simulatorTitle}</div>
          <div className="flex flex-wrap gap-1.5">
            {topic.simulatorPatterns.map((sp, i) => (
              <button
                key={sp.id}
                type="button"
                onClick={() => setSelectedPatternIdx(i)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                  i === selectedPatternIdx
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'bg-[var(--bg-subtle)] border border-[var(--border)] text-[var(--text-secondary)]'
                }`}
              >
                {sp.name}
              </button>
            ))}
          </div>
          <ArchGraphView graph={simPattern.graph} orientation="auto" />
        </div>
      )}

      {topic.tradeoffMatrix.length > 0 && (
        <div className="arch-card rounded-2xl p-4 space-y-2">
          <div className="text-xs font-bold text-[var(--text-primary)]">{topic.tradeoffTitle}</div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border)] text-[var(--text-muted)]">
                  <th className="py-1.5 pr-2 font-semibold">{topic.tradeoffColumns[0]}</th>
                  <th className="py-1.5 pr-2 font-semibold">{topic.tradeoffColumns[1]}</th>
                  <th className="py-1.5 font-semibold">{topic.tradeoffColumns[3]}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--text-secondary)]">
                {topic.tradeoffMatrix.slice(0, 5).map((r, i) => (
                  <tr key={i}>
                    <td className="py-2 pr-2 font-semibold text-[var(--text-primary)]">{r.strategy}</td>
                    <td className="py-2 pr-2">{r.col1}</td>
                    <td className="py-2">{r.col3}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );

  // Calm single-column centered reading for L0, L1, or Zen Read
  if (!showAdvancedChrome || deepZen) {
    return (
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {subBar}
        <div ref={readerScrollRef} className="flex-1 min-h-0 overflow-y-auto arch-scroll px-4 sm:px-8 py-6">
          {articleBody}
        </div>
        {topicPickerSheet}
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
      {subBar}
      <div className="flex-1 min-h-0 overflow-y-auto md:overflow-hidden">
        <div className="h-full max-w-6xl mx-auto px-4 sm:px-6 py-5 grid grid-cols-1 md:grid-cols-12 md:gap-7 gap-6">
          <div ref={readerScrollRef} className="md:col-span-7 md:overflow-y-auto md:arch-scroll md:pr-2 md:pb-8 min-w-0">
            {articleBody}
          </div>
          <div className="md:col-span-5 md:overflow-y-auto md:arch-scroll md:pl-1 md:pb-8 min-w-0 pb-6">
            {pinnedPane}
          </div>
        </div>
      </div>
      {topicPickerSheet}
    </div>
  );
}
