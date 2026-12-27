import { Bookmark, ChevronDown, Moon, Settings, Sun } from 'lucide-react';
import { useArchDeck } from '../../context/ArchDeckContext';
import { LEVEL_LABELS } from '../../types/archdeck';
import { ALL_TOPICS, TOPIC_MAP } from '../../data/content';
import { countActiveInLast7 } from '../../lib/consistency';

export function TopHeader() {
  const {
    state,
    todayKey,
    activeTab,
    activeTopicId,
    getTopicProgress,
    setLevelSheetOpen,
    toggleBookmark,
    toggleTheme,
    setSettingsOpen,
  } = useArchDeck();

  const topic = TOPIC_MAP[activeTopicId] || ALL_TOPICS[0];
  const progress = getTopicProgress(topic.id);
  const lv = LEVEL_LABELS[progress.activeLevel];
  const activeDays = countActiveInLast7(state.activityLog, todayKey);
  const session = state.dailySession;
  const totalToday = session?.cardIds.length ?? state.settings.dailyGoal;
  const doneToday = session?.completedIds.length ?? 0;
  const lvlStreak = progress.levelMastery[progress.activeLevel].streakCount;

  const shortTitle = topic.title.length > 20 ? topic.title.split('(')[0].split('&')[0].trim() : topic.title;

  return (
    <header className="shrink-0 safe-pt px-3 sm:px-5 pb-2 bg-[var(--bg-app)] border-b border-[var(--border-subtle)] z-20">
      <div className="max-w-6xl mx-auto space-y-2">
        <div className="flex items-center justify-between gap-2">
          {/* Left: Tappable Topic + L0-L4 Soft-Gate Pill */}
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setLevelSheetOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer transition-colors min-w-0"
              title="Switch level or jump topics (Option A Soft Gate)"
            >
              <span className="w-2 h-2 rounded-full shrink-0" style={{ background: lv.colorVar }} />
              <span className="truncate max-w-[140px] sm:max-w-[220px]">{shortTitle}</span>
              <span className="text-[var(--text-muted)] shrink-0">· {lv.tag}</span>
              <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
            </button>
            <span className="hidden md:inline-flex px-2 py-0.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-muted)] shrink-0">
              Breadth-First
            </span>
          </div>

          {/* Right: Consistency + Bookmark + Theme Toggle + Settings */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className="px-2 py-1 rounded-full bg-[var(--emerald-soft)] border border-[var(--emerald-border)] text-xs font-bold text-[var(--emerald-text)] tabular-nums"
              title="Rolling 7-day consistency (forgiving)"
            >
              {activeDays}/7d
            </span>
            <button
              type="button"
              onClick={() => toggleBookmark(topic.id)}
              aria-label={progress.savedForDeepRead ? 'Remove 10m bookmark' : 'Save for 10m read'}
              className={`p-1.5 rounded-lg border cursor-pointer transition-colors ${
                progress.savedForDeepRead
                  ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
                  : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--text-secondary)]'
              }`}
              title={progress.savedForDeepRead ? 'Saved for 10m read' : 'Save for 10m read'}
            >
              <Bookmark className="w-4 h-4" fill={progress.savedForDeepRead ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${state.settings.theme === 'dark' ? 'light' : 'dark'} mode`}
              className="p-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
              title={`Switch to ${state.settings.theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {state.settings.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open settings and backup"
              className="p-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sub-row: Finite Daily Progress Horizon + Topic Streak */}
        <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex items-center gap-1">
              {Array.from({ length: Math.min(12, totalToday) }).map((_, i) => (
                <span
                  key={i}
                  className="h-1.5 rounded-full transition-all"
                  style={{
                    width: i === doneToday && activeTab === 'feed' ? '16px' : '6px',
                    background:
                      i < doneToday
                        ? 'var(--emerald)'
                        : i === doneToday && activeTab === 'feed'
                          ? 'var(--accent)'
                          : 'var(--border)',
                  }}
                />
              ))}
            </div>
            <span className="tabular-nums font-medium">
              {doneToday}/{totalToday} today
            </span>
          </div>

          <span className="tabular-nums shrink-0">
            {lv.tag} Streak:{' '}
            <strong className="text-[var(--text-primary)]">{lvlStreak}/3</strong>
          </span>
        </div>
      </div>
    </header>
  );
}
