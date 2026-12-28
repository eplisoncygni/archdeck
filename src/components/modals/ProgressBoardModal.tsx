import { ArrowDown, CheckCircle2, Circle, Sparkles, X, Zap } from 'lucide-react';
import { ACTIVE_MAX_MODULE, useArchDeck } from '../../context/ArchDeckContext';
import { ALL_TOPICS } from '../../data/content';
import { countActiveInLast7, getLast7Days } from '../../lib/consistency';
import { getDueReviewQuestions, getNextLevel } from '../../lib/learningEngine';
import { LEVEL_LABELS, LEVEL_ORDER, type Level } from '../../types/archdeck';

export function ProgressBoardModal() {
  const {
    state,
    todayKey,
    focusLevel,
    setFocusLevel,
    progressOpen,
    setProgressOpen,
    getTopicProgress,
    openDeepDive,
    launchQuiz,
  } = useArchDeck();

  if (!progressOpen) return null;

  const activeTopics = ALL_TOPICS.filter((t) => t.moduleId <= ACTIVE_MAX_MODULE);
  const activeGroups = Array.from({ length: ACTIVE_MAX_MODULE }, (_, i) => i + 1)
    .map((id) => {
      const topics = activeTopics.filter((t) => t.moduleId === id);
      return { id, title: topics[0]?.category ?? `Module ${id}`, topics };
    })
    .filter((g) => g.topics.length > 0);

  const lv = LEVEL_LABELS[focusLevel];
  const masteredTotal = activeTopics.filter((t) => getTopicProgress(t.id).levelMastery[focusLevel].mastered).length;
  const overallPct = activeTopics.length ? Math.round((masteredTotal / activeTopics.length) * 100) : 0;

  const levelPool = activeTopics.flatMap((t) =>
    t.questions.filter((q) => q.level === focusLevel && q.kind !== 'tap-bottleneck')
  );
  const dueCount = getDueReviewQuestions(levelPool, state.questionReviews, todayKey).length;

  const days = getLast7Days(state.activityLog, todayKey);
  const activeDaysCount = countActiveInLast7(state.activityLog, todayKey);

  const nextLevel: Level | null = getNextLevel(focusLevel);
  const allMastered = masteredTotal === activeTopics.length && activeTopics.length > 0;

  const otherLevelSummaries = LEVEL_ORDER.filter((l) => l !== focusLevel)
    .map((l) => ({
      level: l,
      tag: LEVEL_LABELS[l].tag,
      count: activeTopics.filter((t) => getTopicProgress(t.id).levelMastery[l].mastered).length,
    }))
    .filter((x) => x.count > 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[var(--backdrop)]"
      role="dialog"
      aria-modal="true"
      aria-label="Progress Board"
      onClick={() => setProgressOpen(false)}
    >
      <div
        className="w-full max-w-xl max-h-[88dvh] overflow-y-auto arch-scroll rounded-t-2xl sm:rounded-2xl border-t border-x sm:border border-[var(--border)] bg-[var(--bg-card)] p-5 space-y-5 safe-pb anim-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-[var(--border)] mx-auto -mt-1 sm:hidden" />

        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider" style={{ color: lv.colorVar }}>
              {lv.short} Progress Board
            </div>
            <h3 className="text-lg font-bold text-[var(--text-primary)] mt-0.5">
              {masteredTotal} of {activeTopics.length} mastered
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setProgressOpen(false)}
            className="p-2 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] cursor-pointer"
            aria-label="Close progress board"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Top Single-Level Summary Card */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-[var(--text-primary)]">Overall at {lv.short}</span>
              <span className="tabular-nums text-[var(--text-muted)]">{overallPct}%</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--emerald-text)] transition-all duration-300"
                style={{ width: `${overallPct}%` }}
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[var(--text-primary)]">Last 7 Days</span>
              <span className="font-bold text-[var(--emerald-text)] tabular-nums">{activeDaysCount} of 7 days</span>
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

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
            <span className="text-xs font-medium text-[var(--text-muted)]">
              Due for review at {lv.tag}:{' '}
              <strong className={dueCount > 0 ? 'text-[var(--amber-text)]' : 'text-[var(--text-primary)]'}>
                {dueCount}
              </strong>
            </span>
            {dueCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setProgressOpen(false);
                  launchQuiz('blitz');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--amber-soft)] border border-[var(--amber-border)] text-xs font-bold text-[var(--amber-text)] cursor-pointer"
              >
                <Zap className="w-3 h-3" /> Review Due
              </button>
            )}
          </div>

          {otherLevelSummaries.length > 0 && (
            <div className="text-xs text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
              Also mastered:{' '}
              {otherLevelSummaries.map((s) => `${s.tag} (${s.count}/${activeTopics.length})`).join(' · ')}
            </div>
          )}
        </div>

        {/* Natural Level-Up Banner */}
        {allMastered && nextLevel && (
          <div className="rounded-2xl border border-[var(--emerald-border)] bg-[var(--emerald-soft)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-sm font-bold text-[var(--emerald-text)] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" /> All {lv.tag} topics mastered!
              </div>
              <div className="text-xs text-[var(--text-primary)]">
                Ready for {LEVEL_LABELS[nextLevel].short}?
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setFocusLevel(nextLevel);
                setProgressOpen(false);
              }}
              className="shrink-0 px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-bold cursor-pointer transition-colors"
            >
              Switch to {LEVEL_LABELS[nextLevel].tag} →
            </button>
          </div>
        )}

        {/* Simple Module Flow (No Matrix) */}
        <div className="space-y-3">
          {activeGroups.map((group, groupIdx) => {
            const modMastered = group.topics.filter(
              (t) => getTopicProgress(t.id).levelMastery[focusLevel].mastered
            ).length;
            const modPct = group.topics.length ? Math.round((modMastered / group.topics.length) * 100) : 0;

            return (
              <div key={group.id} className="space-y-2">
                {groupIdx > 0 && (
                  <div className="flex justify-center py-0.5 text-[var(--text-muted)]" aria-hidden="true">
                    <ArrowDown className="w-4 h-4 opacity-60" />
                  </div>
                )}

                <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)] p-3.5 space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                        {group.title}
                      </h4>
                      <span className="text-xs font-bold tabular-nums text-[var(--text-muted)]">
                        {modMastered}/{group.topics.length}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[var(--bg-card)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                        style={{ width: `${modPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    {group.topics.map((t) => {
                      const st = getTopicProgress(t.id).levelMastery[focusLevel];
                      const shortTitle = t.title.split('(')[0].trim();

                      return (
                        <div
                          key={t.id}
                          className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2.5"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setProgressOpen(false);
                              openDeepDive(t.id, 'levels');
                            }}
                            className="flex-1 min-w-0 flex items-center gap-2.5 text-left cursor-pointer group"
                          >
                            {st.mastered ? (
                              <CheckCircle2 className="w-4 h-4 shrink-0 text-[var(--emerald-text)]" />
                            ) : st.streakCount > 0 ? (
                              <span className="shrink-0 px-1.5 py-0.5 rounded-md bg-[var(--accent-soft)] text-[var(--accent-text)] text-xs font-bold tabular-nums leading-none">
                                {st.streakCount}/3
                              </span>
                            ) : (
                              <Circle className="w-4 h-4 shrink-0 text-[var(--text-muted)] opacity-50" />
                            )}
                            <span className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-text)] truncate transition-colors">
                              {shortTitle}
                            </span>
                          </button>

                          {st.mastered ? (
                            <button
                              type="button"
                              disabled
                              className="shrink-0 px-2.5 py-1 rounded-lg border border-[var(--emerald-border)] bg-[var(--emerald-soft)] text-xs font-semibold text-[var(--emerald-text)] cursor-default"
                            >
                              Done
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setProgressOpen(false);
                                launchQuiz('gate', t.id);
                              }}
                              className="shrink-0 px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-text)] cursor-pointer transition-colors"
                            >
                              Quiz
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
