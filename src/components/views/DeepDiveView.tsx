import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Columns2, Maximize2, Search } from 'lucide-react';
import { ACTIVE_MAX_MODULE, useArchDeck } from '../../context/ArchDeckContext';
import { ALL_TOPICS, ALL_VOCAB, TOPIC_MAP } from '../../data/content';
import { LEVEL_LABELS, LEVEL_ORDER, type DeepLens } from '../../types/archdeck';
import { ArchGraphView } from '../diagrams/ArchGraphView';
import { ConceptFigure } from '../diagrams/ConceptFigures';
import { InlineVocabText } from '../common/InlineVocabText';

export function DeepDiveView() {
  const {
    focusLevel,
    setFocusLevel,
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
    const maxIdx = LEVEL_ORDER.indexOf(focusLevel);
    const base = showAllLex
      ? ALL_VOCAB
      : ALL_VOCAB.filter((v) => v.topicId === topic.id || LEVEL_ORDER.indexOf(v.level) <= maxIdx);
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

  // Minimal sub-nav bar
  const subBar = (
    <div className="shrink-0 px-3.5 sm:px-6 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-app)] flex items-center justify-between gap-2 overflow-x-auto">
      <div className="flex items-center gap-1.5 shrink-0">
        {([
          { id: 'reader' as const, label: `${lv.tag} Guide` },
          { id: 'tree' as const, label: 'Topics (M1–M2)' },
          ...(!isLayman ? [{ id: 'lexicon' as const, label: 'Key Words' }] : []),
        ]).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setDeepSubTab(tab.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
              deepSubTab === tab.id
                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                : 'bg-[var(--bg-card)] border border-[var(--border)] text-[var(--text-secondary)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {deepSubTab === 'reader' && showAdvancedChrome && (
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
  );

  // --- SUB-TAB: MODULES 1–2 TOPICS ---
  if (deepSubTab === 'tree') {
    const masteredCount = activeTopics.filter((t) => getTopicProgress(t.id).levelMastery[focusLevel].mastered).length;
    return (
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {subBar}
        <div className="flex-1 overflow-y-auto arch-scroll px-4 sm:px-6 py-6">
          <div className="max-w-3xl mx-auto space-y-6">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider" style={{ color: lv.colorVar }}>
                {lv.short} Progress · {masteredCount} / {activeTopics.length} mastered
              </div>
              <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1">Modules 1–2 Guides</h1>
              <p className="text-base text-[var(--text-muted)] mt-1">
                Pick any topic below to read its {lv.short} guide.
              </p>
            </div>

            {activeModules.map((mod) => (
              <section key={mod.id} className="space-y-3">
                <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  {mod.title}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {mod.topics.map((t, idx) => {
                    const st = getTopicProgress(t.id).levelMastery[focusLevel];
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setActiveTopicId(t.id);
                          setSelectedPatternIdx(0);
                          setDeepSubTab('reader');
                        }}
                        className="arch-card text-left rounded-2xl p-4 hover:border-[var(--accent)] cursor-pointer transition-colors space-y-2"
                      >
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className="text-[var(--accent-text)]">
                            {mod.id}.{idx + 1}
                          </span>
                          <span className="flex items-center gap-1 tabular-nums text-[var(--text-muted)]">
                            {st.mastered ? (
                              <>
                                <CheckCircle2 className="w-4 h-4 text-[var(--emerald-text)]" /> Mastered
                              </>
                            ) : (
                              `${st.streakCount}/3`
                            )}
                          </span>
                        </div>
                        <div className="text-base font-bold text-[var(--text-primary)] leading-snug">
                          {t.title.split('(')[0].trim()}
                        </div>
                        <div className="text-sm text-[var(--text-secondary)] leading-relaxed">
                          {t.levels[focusLevel].headline}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </div>
      </div>
    );
  }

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
                  Key Words ({showAllLex ? 'All Levels' : `Up to ${lv.short}`})
                </h1>
                <p className="text-sm text-[var(--text-muted)]">Tap any card for its simple analogy and why it matters.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAllLex((v) => !v)}
                className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold text-[var(--text-secondary)] cursor-pointer"
              >
                {showAllLex ? `Filter to ${lv.tag}` : 'Show All 398'}
              </button>
            </div>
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
          </div>
        </div>
      </div>
    );
  }

  // --- SUB-TAB: READER (STRICTLY FOCUSED ON `focusLevel`) ---
  const articleBody = (
    <article className={`space-y-6 ${!showAdvancedChrome || deepZen ? 'max-w-[62ch] mx-auto py-2' : 'max-w-prose'}`}>
      {/* Quick Modules 1–2 Topic Switcher */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {activeTopics.map((t) => {
          const active = t.id === topic.id;
          const short = t.title.split('(')[0].split('&')[0].split(',')[0].trim();
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setActiveTopicId(t.id);
                setSelectedPatternIdx(0);
              }}
              className={`shrink-0 px-3 py-1 rounded-full border text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                active
                  ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)]'
                  : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {short}
            </button>
          );
        })}
      </div>

      {/* Level Pills (synced directly with global focusLevel!) */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[var(--border-subtle)]">
        <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-0.5 text-xs">
          {LEVEL_ORDER.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setFocusLevel(l)}
              className={`px-2.5 py-1.5 rounded-lg font-bold cursor-pointer transition-colors ${
                focusLevel === l
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {LEVEL_LABELS[l].tag}
            </button>
          ))}
        </div>

        {/* Show Essay / STE-100+ switcher ONLY at L2+ */}
        {showAdvancedChrome && (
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
        )}
      </div>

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

            <button
              type="button"
              onClick={() => launchQuiz('gate', topic.id)}
              className="w-full py-3.5 px-5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-base font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              Test me on {lv.short} <ArrowRight className="w-4 h-4" />
            </button>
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
            <button
              type="button"
              onClick={() => launchQuiz('gate', topic.id)}
              className="w-full py-3.5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-base font-bold cursor-pointer"
            >
              Test me on {lv.short} →
            </button>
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
        <div className="flex-1 min-h-0 overflow-y-auto arch-scroll px-4 sm:px-8 py-6">
          {articleBody}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
      {subBar}
      <div className="flex-1 min-h-0 overflow-y-auto md:overflow-hidden">
        <div className="h-full max-w-6xl mx-auto px-4 sm:px-6 py-5 grid grid-cols-1 md:grid-cols-12 md:gap-7 gap-6">
          <div className="md:col-span-7 md:overflow-y-auto md:arch-scroll md:pr-2 md:pb-8 min-w-0">
            {articleBody}
          </div>
          <div className="md:col-span-5 md:overflow-y-auto md:arch-scroll md:pl-1 md:pb-8 min-w-0 pb-6">
            {pinnedPane}
          </div>
        </div>
      </div>
    </div>
  );
}
