import { useMemo, useState } from 'react';
import { X, Search, CheckCircle2 } from 'lucide-react';
import { useArchDeck } from '../../context/ArchDeckContext';
import { LEVEL_LABELS, LEVEL_ORDER, type Level } from '../../types/archdeck';
import { ALL_TOPICS, TOPIC_MAP } from '../../data/content';

export function LevelQueueSheet() {
  const {
    levelSheetOpen,
    setLevelSheetOpen,
    activeTopicId,
    setActiveTopicId,
    getTopicProgress,
    setTopicActiveLevel,
    state,
    updateSettings,
    openDeepDive,
  } = useArchDeck();
  const [query, setQuery] = useState('');

  const filteredTopics = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return ALL_TOPICS.filter((t) => t.title.toLowerCase().includes(q) || t.category.toLowerCase().includes(q)).slice(0, 8);
  }, [query]);

  if (!levelSheetOpen) return null;

  const topic = TOPIC_MAP[activeTopicId] || ALL_TOPICS[0];
  const progress = getTopicProgress(topic.id);

  const baselines: Array<{ id: 'layman' | 'junior' | 'senior'; label: string; sub: string }> = [
    { id: 'layman', label: 'L0 Foundation', sub: 'New / Intern' },
    { id: 'junior', label: 'L2 Mid-Level', sub: 'Prod Builder' },
    { id: 'senior', label: 'L3 Senior', sub: 'FAANG Prep' },
  ];

  const handleBaseline = (b: 'layman' | 'junior' | 'senior') => {
    updateSettings({ baselineTrack: b });
    setTopicActiveLevel(topic.id, b);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--backdrop)]"
      role="dialog"
      aria-modal="true"
      aria-label="Level and Queue Settings"
      onClick={() => setLevelSheetOpen(false)}
    >
      <div
        className="w-full max-w-lg max-h-[86vh] overflow-y-auto arch-scroll rounded-t-2xl border-t border-x border-[var(--border)] bg-[var(--bg-card)] p-5 space-y-4 safe-pb anim-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-[var(--border)] mx-auto -mt-1" />

        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex px-2 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent-text)] text-xs font-bold">
              Breadth-First + Soft Gate (Option A)
            </span>
            <h3 className="text-base font-bold text-[var(--text-primary)] mt-1">{topic.title}</h3>
          </div>
          <button
            type="button"
            onClick={() => setLevelSheetOpen(false)}
            className="p-2 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--bg-subtle)] p-3 text-xs leading-relaxed text-[var(--text-secondary)]">
          <strong className="text-[var(--accent-text)]">Breadth-First Queue Active:</strong> Daily Feed sweeps horizontally across unlocked primitives before climbing tiers. Tap any rung below to freely jump down on weak topics or up on familiar ones.
        </div>

        {/* Starting Baseline */}
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-[var(--text-muted)]">Starting Baseline (New Topics)</div>
          <div className="grid grid-cols-3 gap-2">
            {baselines.map((b) => {
              const active = state.settings.baselineTrack === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => handleBaseline(b.id)}
                  className={`p-2 rounded-xl border text-center cursor-pointer transition-colors ${
                    active
                      ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)]'
                      : 'bg-[var(--bg-subtle)] border-[var(--border)] text-[var(--text-secondary)]'
                  }`}
                >
                  <div className="text-xs font-bold">{b.label}</div>
                  <div className="text-xs text-[var(--text-muted)]">{b.sub}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 5-Rung Soft-Gate Ladder */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[var(--text-muted)]">Topic Level Ladder</span>
            <span className="text-[var(--text-muted)]">3 angles in a row earns ✓</span>
          </div>
          <div className="space-y-1.5">
            {LEVEL_ORDER.map((lvl: Level) => {
              const m = LEVEL_LABELS[lvl];
              const st = progress.levelMastery[lvl];
              const isActive = progress.activeLevel === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => {
                    setTopicActiveLevel(topic.id, lvl);
                    setLevelSheetOpen(false);
                  }}
                  className={`w-full text-left p-2.5 rounded-xl border cursor-pointer transition-colors flex items-center justify-between gap-2 ${
                    isActive
                      ? 'bg-[var(--accent-soft)] border-[var(--accent)]'
                      : 'bg-[var(--bg-subtle)] border-[var(--border)] hover:border-[var(--accent)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: m.colorVar }} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--text-primary)]">
                        {m.short} {isActive && <span className="text-[var(--accent-text)] ml-1">· Active</span>}
                      </div>
                      <div className="text-xs text-[var(--text-muted)] truncate">{m.tagline}</div>
                    </div>
                  </div>
                  <span className="text-xs font-semibold shrink-0 flex items-center gap-1 tabular-nums" style={{ color: st.mastered ? 'var(--emerald-text)' : isActive ? 'var(--accent-text)' : 'var(--text-muted)' }}>
                    {st.mastered ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" /> Mastered
                      </>
                    ) : (
                      `${st.streakCount}/3`
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Topic Jump */}
        <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
          <div className="text-xs font-semibold text-[var(--text-muted)]">Jump to any of 55 topics</div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search (e.g. Raft, DNS, Kafka, TinyURL)..."
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>
          {filteredTopics.length > 0 && (
            <div className="space-y-1">
              {filteredTopics.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setActiveTopicId(t.id);
                    setQuery('');
                    setLevelSheetOpen(false);
                    openDeepDive(t.id, 'essay');
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:border-[var(--accent)] flex items-center justify-between text-xs cursor-pointer"
                >
                  <span className="font-semibold text-[var(--text-primary)]">{t.title}</span>
                  <span className="text-[var(--text-muted)]">Open →</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
