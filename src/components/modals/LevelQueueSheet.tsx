import { CheckCircle2, X } from 'lucide-react';
import { useArchDeck } from '../../context/ArchDeckContext';
import { LEVEL_LABELS, LEVEL_ORDER, type Level } from '../../types/archdeck';
import { ALL_TOPICS } from '../../data/content';

export function LevelQueueSheet() {
  const {
    levelSheetOpen,
    setLevelSheetOpen,
    focusLevel,
    setFocusLevel,
    getTopicProgress,
    openDeepDive,
  } = useArchDeck();

  if (!levelSheetOpen) return null;

  const module1Topics = ALL_TOPICS.filter((t) => t.moduleId === 1);

  const masteredAt = (lvl: Level) =>
    module1Topics.filter((t) => getTopicProgress(t.id).levelMastery[lvl].mastered).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--backdrop)]"
      role="dialog"
      aria-modal="true"
      aria-label="Choose Study Level"
      onClick={() => setLevelSheetOpen(false)}
    >
      <div
        className="w-full max-w-lg max-h-[86vh] overflow-y-auto arch-scroll rounded-t-2xl border-t border-x border-[var(--border)] bg-[var(--bg-card)] p-5 space-y-5 safe-pb anim-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-[var(--border)] mx-auto -mt-1" />

        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-[var(--text-primary)]">Choose Your Level</h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Feed, Deep Dive, and Quiz will show ONLY the level you pick.
            </p>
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

        {/* Global Study Level Selector */}
        <div className="space-y-2">
          {LEVEL_ORDER.map((lvl: Level) => {
            const m = LEVEL_LABELS[lvl];
            const isActive = focusLevel === lvl;
            const done = masteredAt(lvl);
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => {
                  setFocusLevel(lvl);
                  setLevelSheetOpen(false);
                }}
                className={`w-full text-left p-3.5 rounded-xl border cursor-pointer transition-colors flex items-center justify-between gap-3 ${
                  isActive
                    ? 'bg-[var(--accent-soft)] border-[var(--accent)]'
                    : 'bg-[var(--bg-subtle)] border-[var(--border)] hover:border-[var(--accent)]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-3 h-3 rounded-full shrink-0" style={{ background: m.colorVar }} />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[var(--text-primary)]">
                      {m.short} {isActive && <span className="text-[var(--accent-text)] ml-1">· Active</span>}
                    </div>
                    <div className="text-xs text-[var(--text-muted)] mt-0.5">{m.tagline}</div>
                  </div>
                </div>
                <span className="text-xs font-semibold shrink-0 tabular-nums text-[var(--text-muted)]">
                  {done}/{module1Topics.length}
                </span>
              </button>
            );
          })}
        </div>

        {/* Module 1 Pilot Topic Shortcuts */}
        <div className="space-y-2 pt-3 border-t border-[var(--border-subtle)]">
          <div className="text-xs font-semibold text-[var(--text-muted)]">
            Module 1 Pilot · Jump straight to a guide
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            {module1Topics.map((t) => {
              const st = getTopicProgress(t.id).levelMastery[focusLevel];
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setLevelSheetOpen(false);
                    openDeepDive(t.id, 'levels');
                  }}
                  className="w-full text-left px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:border-[var(--accent)] flex items-center justify-between gap-2 text-sm cursor-pointer"
                >
                  <span className="font-semibold text-[var(--text-primary)] truncate">
                    {t.title.split('(')[0].trim()}
                  </span>
                  <span className="text-xs font-semibold shrink-0 flex items-center gap-1 tabular-nums text-[var(--text-muted)]">
                    {st.mastered ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-[var(--emerald-text)]" /> Done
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
      </div>
    </div>
  );
}
