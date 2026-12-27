import { useMemo, useState } from 'react';
import { Columns2, Maximize2, Search, ArrowRight, CheckCircle2, Lock, Sparkles } from 'lucide-react';
import { useArchDeck } from '../../context/ArchDeckContext';
import { ALL_TOPICS, ALL_VOCAB, BONUS_ESSAYS, MODULES, TOPIC_MAP } from '../../data/content';
import { LEVEL_LABELS, LEVEL_ORDER, type DeepLens, type Level } from '../../types/archdeck';
import { ArchGraphView } from '../diagrams/ArchGraphView';
import { ConceptFigure } from '../diagrams/ConceptFigures';
import { InlineVocabText } from '../common/InlineVocabText';

export function DeepDiveView() {
  const {
    activeTopicId,
    setActiveTopicId,
    deepLens,
    setDeepLens,
    deepSubTab,
    setDeepSubTab,
    deepZen,
    setDeepZen,
    activeBonusSlug,
    setActiveBonusSlug,
    getTopicProgress,
    launchQuiz,
    openVocab,
  } = useArchDeck();

  const [selectedPatternIdx, setSelectedPatternIdx] = useState(0);
  const [selectedLevelFilter, setSelectedLevelFilter] = useState<'all' | Level>('all');
  const [lexQuery, setLexQuery] = useState('');
  const [treeQuery, setTreeQuery] = useState('');
  const [showSavedOnly, setShowSavedOnly] = useState(false);

  const topic = TOPIC_MAP[activeTopicId] || ALL_TOPICS[0];
  const bonusEssay = activeBonusSlug ? BONUS_ESSAYS.find((b) => b.slug === activeBonusSlug) : undefined;
  const activeEssay = bonusEssay ? bonusEssay.essay : topic.essay;
  const simPattern = topic.simulatorPatterns[selectedPatternIdx] || topic.simulatorPatterns[0];

  const filteredLexicon = useMemo(() => {
    const q = lexQuery.trim().toLowerCase();
    const list = q
      ? ALL_VOCAB.filter(
          (v) =>
            v.term.toLowerCase().includes(q) ||
            v.definition.toLowerCase().includes(q) ||
            v.whyItMatters.toLowerCase().includes(q)
        )
      : ALL_VOCAB;
    return list.slice(0, 60);
  }, [lexQuery]);

  const subNav = (
    <div className="shrink-0 px-3 sm:px-5 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-app)] flex items-center justify-between gap-2 overflow-x-auto">
      <div className="flex items-center gap-1.5 shrink-0">
        {([
          { id: 'reader' as const, label: 'Article Reader' },
          { id: 'tree' as const, label: `Skill Tree (${ALL_TOPICS.length})` },
          { id: 'lexicon' as const, label: `Lexicon (${ALL_VOCAB.length})` },
        ]).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setDeepSubTab(tab.id)}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
              deepSubTab === tab.id
                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                : 'bg-[var(--bg-card)] border border-[var(--border)] text-[var(--text-secondary)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {deepSubTab === 'reader' && (
        <button
          type="button"
          onClick={() => setDeepZen(!deepZen)}
          className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--accent)] cursor-pointer whitespace-nowrap"
        >
          {deepZen ? <Columns2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          {deepZen ? 'Split View' : 'Zen Read'}
        </button>
      )}
    </div>
  );

  // =========================================================================
  // SUB-TAB: SKILL TREE (All 55 Topics + Bonus Byte-Size Essays)
  // =========================================================================
  if (deepSubTab === 'tree') {
    const q = treeQuery.trim().toLowerCase();
    return (
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {subNav}
        <div className="flex-1 overflow-y-auto arch-scroll px-4 sm:px-6 py-4">
          <div className="max-w-5xl mx-auto space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h1 className="text-lg font-bold text-[var(--text-primary)]">55-Topic Curriculum &amp; Skill Tree</h1>
                <p className="text-xs text-[var(--text-muted)]">All topics bundled offline with Essay, STE-100+, 5-Level &amp; Interactive Topologies.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowSavedOnly((v) => !v)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                  showSavedOnly
                    ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)]'
                    : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--text-secondary)]'
                }`}
              >
                {showSavedOnly ? '★ Saved Only' : '☆ Filter Saved'}
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={treeQuery}
                onChange={(e) => setTreeQuery(e.target.value)}
                placeholder="Search 55 topics (e.g. Raft, Consistent Hashing, TinyURL)..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            {MODULES.map((mod) => {
              const items = mod.topics.filter((t) => {
                if (showSavedOnly && !getTopicProgress(t.id).savedForDeepRead) return false;
                if (!q) return true;
                return t.title.toLowerCase().includes(q) || t.subtitle.toLowerCase().includes(q);
              });
              if (!items.length) return null;

              return (
                <section key={mod.id} className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[var(--text-primary)]">{mod.title}</h2>
                    <span className="text-xs text-[var(--text-muted)]">{items.length} topics</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {items.map((t) => {
                      const prog = getTopicProgress(t.id);
                      const masteredCount = LEVEL_ORDER.filter((l) => prog.levelMastery[l].mastered).length;
                      const reqsMet = t.requires.every(
                        (rid) =>
                          getTopicProgress(rid).levelMastery.intern.mastered ||
                          LEVEL_ORDER.indexOf(getTopicProgress(rid).activeLevel) >= 1
                      );
                      const isBoss = t.moduleId === 8;

                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            setActiveBonusSlug(null);
                            setActiveTopicId(t.id);
                            setSelectedPatternIdx(0);
                            setDeepSubTab('reader');
                          }}
                          className={`text-left p-3.5 rounded-xl border cursor-pointer transition-colors space-y-1.5 ${
                            isBoss && reqsMet
                              ? 'bg-[var(--emerald-soft)] border-[var(--emerald-border)]'
                              : 'bg-[var(--bg-card)] border-[var(--border)] hover:border-[var(--accent)]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-[var(--accent-text)]">
                              {isBoss ? 'BOSS' : `Reflex #${t.reflexId}`}
                            </span>
                            <span className="inline-flex items-center gap-1 font-semibold tabular-nums text-[var(--text-muted)]">
                              {masteredCount === 5 ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--emerald-text)]" />
                              ) : !reqsMet && t.requires.length > 0 ? (
                                <Lock className="w-3 h-3" />
                              ) : null}
                              {masteredCount}/5 · {LEVEL_LABELS[prog.activeLevel].tag}
                            </span>
                          </div>
                          <div className="text-sm font-bold text-[var(--text-primary)] leading-snug">
                            {t.title}
                          </div>
                          {t.requires.length > 0 && (
                            <div className="text-xs text-[var(--text-muted)] truncate">
                              Requires: {t.requires.join(', ')}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}

            {/* Extra Standalone Byte-Size Essays */}
            {BONUS_ESSAYS.length > 0 && !showSavedOnly && !q && (
              <section className="space-y-2.5 pt-2 border-t border-[var(--border-subtle)]">
                <h2 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[var(--accent-text)]" /> Bonus Byte-Size System Design Essays
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {BONUS_ESSAYS.map((b) => (
                    <button
                      key={b.slug}
                      type="button"
                      onClick={() => {
                        setActiveTopicId(b.linkedTopicId);
                        setActiveBonusSlug(b.slug);
                        setDeepLens('essay');
                        setDeepSubTab('reader');
                      }}
                      className="text-left p-3.5 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] hover:border-[var(--accent)] cursor-pointer space-y-1"
                    >
                      <div className="text-xs font-mono text-[var(--accent-text)]">Day {String(b.day).padStart(2, '0')} Essay</div>
                      <div className="text-sm font-bold text-[var(--text-primary)]">{b.title}</div>
                      <div className="text-xs text-[var(--text-muted)] line-clamp-2">{b.blurb}</div>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // SUB-TAB: SEARCHABLE VOCABULARY LEXICON (398 Defined Terms)
  // =========================================================================
  if (deepSubTab === 'lexicon') {
    return (
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {subNav}
        <div className="flex-1 overflow-y-auto arch-scroll px-4 sm:px-6 py-4">
          <div className="max-w-5xl mx-auto space-y-4">
            <div>
              <h1 className="text-lg font-bold text-[var(--text-primary)]">STE-100 Defined Vocabulary ({ALL_VOCAB.length} Terms)</h1>
              <p className="text-xs text-[var(--text-muted)]">Tap any term card for request-flow placement, “Why it matters”, and Layman analogy.</p>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={lexQuery}
                onChange={(e) => setLexQuery(e.target.value)}
                placeholder="Filter terms (e.g. Stampede, Fencing, Quorum, Bloom, Outbox)..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {filteredLexicon.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => openVocab(v)}
                  className="text-left p-3.5 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] hover:border-[var(--accent)] cursor-pointer transition-colors space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--accent-text)] truncate">{v.term}</span>
                    <span className="text-xs text-[var(--text-muted)] shrink-0">{LEVEL_LABELS[v.level].tag}</span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-2">{v.definition}</p>
                  <p className="text-xs text-[var(--emerald-text)] font-medium line-clamp-1">Why: {v.whyItMatters}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // SUB-TAB: ARTICLE READER (Default 01-07 Editorial Essay | STE-100+ | 5-Level)
  // =========================================================================
  const lensButtons: Array<{ id: DeepLens; label: string }> = [
    { id: 'essay', label: 'Essay (10m)' },
    { id: 'ste100', label: 'STE-100+ (2m)' },
    { id: 'levels', label: '5-Level' },
  ];

  const articleBody = (
    <article className={`space-y-5 ${deepZen ? 'max-w-[65ch] mx-auto py-2' : 'max-w-prose'}`}>
      {/* Lens Switcher + Bonus Back button */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
        <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-0.5 text-xs">
          {lensButtons.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setDeepLens(b.id)}
              className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer transition-colors ${
                deepLens === b.id
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setDeepSubTab('tree')}
          className="text-xs font-semibold text-[var(--accent-text)] hover:underline cursor-pointer"
        >
          Browse 55 topics →
        </button>
      </div>

      {/* LENS 1: CONTINUOUS 01-07 EDITORIAL ESSAY (Byte-Size System Design style!) */}
      {deepLens === 'essay' && (
        <div className="space-y-7 text-sm leading-7 text-[var(--text-secondary)]">
          <header className="space-y-2.5 pb-4 border-b border-[var(--border-subtle)]">
            <div className="text-xs font-mono uppercase tracking-wider text-[var(--accent-text)] flex items-center gap-2 flex-wrap">
              <span>{activeEssay.kicker}</span>
              {activeEssay.sourceBadge === 'byte-size' && (
                <span className="px-2 py-0.5 rounded bg-[var(--emerald-soft)] text-[var(--emerald-text)] font-sans font-bold normal-case">
                  Byte-Size Original
                </span>
              )}
              {bonusEssay && (
                <button
                  type="button"
                  onClick={() => setActiveBonusSlug(null)}
                  className="underline cursor-pointer text-[var(--text-muted)]"
                >
                  (Back to {topic.title})
                </button>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight leading-tight">
              {activeEssay.title}
            </h1>
            <p className="font-editorial italic text-base text-[var(--text-muted)] leading-relaxed">
              {activeEssay.lede}
            </p>
          </header>

          {/* 01 Problem */}
          <section className="space-y-3">
            <h2 className="text-base font-bold text-[var(--text-primary)] flex items-baseline gap-2.5">
              <span className="font-mono text-xs text-[var(--accent-text)]">01</span>
              <span>The problem, in plain words</span>
            </h2>
            {activeEssay.problemParagraphs.map((p, i) => (
              <p key={i}>
                <InlineVocabText text={p} />
              </p>
            ))}
            {activeEssay.analogy && (
              <blockquote className="border-l-2 border-[var(--accent)] bg-[var(--bg-subtle)] pl-4 pr-3.5 py-3 rounded-r-xl text-xs sm:text-sm leading-6 text-[var(--text-secondary)]">
                <strong className="text-[var(--accent-text)]">Analogy: </strong>
                {activeEssay.analogy}
              </blockquote>
            )}
          </section>

          {/* 02 Core Idea + Concept Figure SVG */}
          <section className="space-y-3">
            <h2 className="text-base font-bold text-[var(--text-primary)] flex items-baseline gap-2.5">
              <span className="font-mono text-xs text-[var(--accent-text)]">02</span>
              <span>The core idea</span>
            </h2>
            {activeEssay.coreIdeaParagraphs.map((p, i) => (
              <p key={i}>
                <InlineVocabText text={p} />
              </p>
            ))}
            <ConceptFigure id={activeEssay.figureId} caption={activeEssay.figureCaption} />
          </section>

          {/* 03 Key Terminology (Why it matters!) */}
          {activeEssay.keyTerms.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-base font-bold text-[var(--text-primary)] flex items-baseline gap-2.5">
                <span className="font-mono text-xs text-[var(--accent-text)]">03</span>
                <span>Key terminology</span>
              </h2>
              <dl className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
                {activeEssay.keyTerms.map((kt) => (
                  <div key={kt.term} className="py-3 space-y-1">
                    <dt className="text-sm font-bold text-[var(--text-primary)]">
                      {kt.term}{' '}
                      {kt.pron && <span className="text-xs font-normal text-[var(--text-muted)]">({kt.pron})</span>}
                    </dt>
                    <dd className="text-xs sm:text-sm leading-6 text-[var(--text-secondary)]">
                      {kt.definition}
                      <span className="block mt-1 text-xs font-semibold text-[var(--accent-text)]">
                        Why it matters: {kt.whyItMatters}
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {/* 04 Walkthrough & Scale Cliff */}
          <section className="space-y-3">
            <h2 className="text-base font-bold text-[var(--text-primary)] flex items-baseline gap-2.5">
              <span className="font-mono text-xs text-[var(--accent-text)]">04</span>
              <span>{activeEssay.walkthroughTitle}</span>
            </h2>
            <ol className="space-y-2.5 border-l-2 border-[var(--border)] pl-4 ml-1 text-xs sm:text-sm leading-6">
              {activeEssay.walkthroughSteps.map((step, i) => (
                <li key={i}>
                  <strong className="text-[var(--text-primary)] mr-1">{i + 1}.</strong>
                  <InlineVocabText text={step} />
                </li>
              ))}
            </ol>
            <div className="rounded-xl border border-[var(--amber-border)] bg-[var(--amber-soft)] p-3 text-xs leading-relaxed text-[var(--text-primary)]">
              <strong className="text-[var(--amber-text)]">Scale-Cliff Anchor: </strong>
              Works up to <strong>{topic.scaleCliff.worksUpTo}</strong> → breaks at{' '}
              <strong>{topic.scaleCliff.breaksAt}</strong> → FAANG move:{' '}
              <strong>{topic.scaleCliff.faangMove}</strong>.
            </div>
          </section>

          {/* 05 Where It's Used */}
          {activeEssay.productionUses.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-base font-bold text-[var(--text-primary)] flex items-baseline gap-2.5">
                <span className="font-mono text-xs text-[var(--accent-text)]">05</span>
                <span>Where it’s used</span>
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-[var(--text-muted)]">
                      <th className="py-2 pr-3 font-semibold">System</th>
                      <th className="py-2 font-semibold">How it uses the idea</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--text-secondary)]">
                    {activeEssay.productionUses.map((u, i) => (
                      <tr key={i}>
                        <td className="py-2.5 pr-3 font-semibold text-[var(--text-primary)] whitespace-nowrap align-top">
                          {u.system}
                        </td>
                        <td className="py-2.5 leading-relaxed">{u.usage}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* 06 Common Confusions */}
          {activeEssay.commonConfusions.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="text-base font-bold text-[var(--text-primary)] flex items-baseline gap-2.5">
                <span className="font-mono text-xs text-[var(--accent-text)]">06</span>
                <span>Common confusions</span>
              </h2>
              {activeEssay.commonConfusions.map((c, i) => (
                <div
                  key={i}
                  className="border-l-2 border-[var(--amber)] bg-[var(--amber-soft)] pl-3.5 pr-3 py-2.5 rounded-r-xl text-xs sm:text-sm leading-6 text-[var(--text-secondary)]"
                >
                  <strong className="text-[var(--amber-text)]">{c.title}. </strong>
                  {c.body}
                </div>
              ))}
            </section>
          )}

          {/* 07 One-Sentence Pull-Quote */}
          <section className="pt-5 border-t border-[var(--border-subtle)] space-y-4">
            <div className="text-xs font-mono uppercase tracking-wider text-[var(--accent-text)]">
              07 · One-sentence summary
            </div>
            <p className="font-editorial text-lg sm:text-xl leading-relaxed text-[var(--text-primary)]">
              “{activeEssay.oneSentenceSummary}”
            </p>
            <button
              type="button"
              onClick={() => launchQuiz('gate', topic.id)}
              className="w-full py-3 px-4 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              Test me on this <ArrowRight className="w-4 h-4" />
            </button>
          </section>
        </div>
      )}

      {/* LENS 2: STE-100+ (Rapid 2-min Rules Refresher) */}
      {deepLens === 'ste100' && (
        <div className="space-y-4 text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
          <div className="rounded-xl border border-[var(--amber-border)] bg-[var(--amber-soft)] p-3.5 text-xs space-y-1">
            <div className="font-bold text-[var(--amber-text)]">Scale-Cliff Anchor</div>
            <div className="text-[var(--text-primary)]">
              <strong>Works up to:</strong> {topic.scaleCliff.worksUpTo} · <strong>Breaks at:</strong> {topic.scaleCliff.breaksAt} · <strong>FAANG Move:</strong> {topic.scaleCliff.faangMove}
            </div>
          </div>

          {[topic.ste100.pass1, topic.ste100.pass2, topic.ste100.pass3, topic.ste100.pass4].map((p, idx) => (
            <section key={idx} className="arch-card rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono font-bold text-[var(--accent-text)]">PASS {idx + 1} · STE-100+</span>
              </div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">{p.title}</h2>
              <p className="text-xs text-[var(--text-muted)]">{p.summary}</p>
              {p.sections.map((s, si) => (
                <div key={si} className="space-y-1.5 pt-2 border-t border-[var(--border-subtle)]">
                  <h3 className="text-xs font-bold text-[var(--text-primary)]">{s.heading}</h3>
                  {s.text && <p className="text-xs leading-relaxed"><InlineVocabText text={s.text} /></p>}
                  {s.rules && (
                    <ul className="space-y-1 text-xs leading-relaxed list-disc pl-4">
                      {s.rules.map((r, ri) => (
                        <li key={ri}><InlineVocabText text={r} /></li>
                      ))}
                    </ul>
                  )}
                  {s.steps && (
                    <ol className="space-y-1 text-xs leading-relaxed list-decimal pl-4">
                      {s.steps.map((r, ri) => (
                        <li key={ri}><InlineVocabText text={r} /></li>
                      ))}
                    </ol>
                  )}
                </div>
              ))}
            </section>
          ))}
        </div>
      )}

      {/* LENS 3: 5-LEVEL LADDER (L0 -> L4) */}
      {deepLens === 'levels' && (
        <div className="space-y-3.5">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedLevelFilter('all')}
              className={`shrink-0 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                selectedLevelFilter === 'all'
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'bg-[var(--bg-card)] border border-[var(--border)] text-[var(--text-secondary)]'
              }`}
            >
              All 5
            </button>
            {LEVEL_ORDER.map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setSelectedLevelFilter(l)}
                className={`shrink-0 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                  selectedLevelFilter === l
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'bg-[var(--bg-card)] border border-[var(--border)] text-[var(--text-secondary)]'
                }`}
              >
                {LEVEL_LABELS[l].tag}
              </button>
            ))}
          </div>

          {LEVEL_ORDER.filter((l) => selectedLevelFilter === 'all' || selectedLevelFilter === l).map((lvl) => {
            const data = topic.levels[lvl];
            const meta = LEVEL_LABELS[lvl];
            return (
              <section key={lvl} className="arch-card rounded-2xl p-4 space-y-2.5">
                <span className="text-xs font-bold" style={{ color: meta.colorVar }}>
                  {meta.short} — {meta.tagline}
                </span>
                <h2 className="text-base font-bold text-[var(--text-primary)]">{data.headline}</h2>
                {data.analogy && (
                  <p className="text-xs leading-relaxed border-l-2 border-[var(--accent)] pl-3 text-[var(--text-secondary)]">
                    <strong>Mental Model: </strong>{data.analogy}
                  </p>
                )}
                {data.sections.map((s, si) => (
                  <div key={si} className="space-y-1 pt-2 border-t border-[var(--border-subtle)] text-xs leading-relaxed text-[var(--text-secondary)]">
                    <div className="font-bold text-[var(--text-primary)]">{s.title}</div>
                    {s.body && <p>{s.body}</p>}
                    {s.bullets && (
                      <ul className="list-disc pl-4 space-y-1">
                        {s.bullets.map((b, bi) => <li key={bi}>{b}</li>)}
                      </ul>
                    )}
                  </div>
                ))}
              </section>
            );
          })}
        </div>
      )}
    </article>
  );

  // RIGHT PINNED PANE (Domain-Native ArchGraph Simulator + Trade-Off Card)
  const pinnedPane = (
    <div className="space-y-3.5">
      {simPattern && (
        <div className="arch-card rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[var(--text-primary)]">{topic.simulatorTitle}</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {topic.simulatorPatterns.map((sp, i) => (
              <button
                key={sp.id}
                type="button"
                onClick={() => setSelectedPatternIdx(i)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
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
          <div className="space-y-1.5 text-xs">
            <div className="rounded-lg bg-[var(--emerald-soft)] border border-[var(--emerald-border)] p-2.5 text-[var(--text-primary)]">
              <strong className="text-[var(--emerald-text)]">Best for: </strong>
              {simPattern.pros}
            </div>
            <div className="rounded-lg bg-[var(--rose-soft)] border border-[var(--rose-border)] p-2.5 text-[var(--text-primary)]">
              <strong className="text-[var(--rose-text)]">Trade-off / Failure: </strong>
              {simPattern.failureModes}
            </div>
          </div>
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

      <button
        type="button"
        onClick={() => launchQuiz('gate', topic.id)}
        className="w-full py-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
      >
        Test me on this <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
      {subNav}

      {/* Zen Read (Full-width centered max-w-[65ch] on unfolded displays) */}
      {deepZen ? (
        <div className="flex-1 min-h-0 overflow-y-auto arch-scroll px-5 sm:px-8 py-6">
          {articleBody}
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto md:overflow-hidden">
          <div className="h-full max-w-6xl mx-auto px-4 sm:px-6 py-4 grid grid-cols-1 md:grid-cols-12 md:gap-7 gap-6">
            <div className="md:col-span-7 md:overflow-y-auto md:arch-scroll md:pr-2 md:pb-8 min-w-0">
              {articleBody}
            </div>
            <div className="md:col-span-5 md:overflow-y-auto md:arch-scroll md:pl-1 md:pb-8 min-w-0 pb-6">
              {pinnedPane}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
