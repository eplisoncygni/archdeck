import { Bookmark, ChevronDown, Moon, Settings, Sun } from 'lucide-react';
import { useArchDeck } from '../../context/ArchDeckContext';
import { LEVEL_LABELS } from '../../types/archdeck';
import { ALL_TOPICS, TOPIC_MAP } from '../../data/content';

export function TopHeader() {
  const {
    state,
    focusLevel,
    activeTopicId,
    getTopicProgress,
    setLevelSheetOpen,
    toggleBookmark,
    toggleTheme,
    setSettingsOpen,
  } = useArchDeck();

  const topic = TOPIC_MAP[activeTopicId] || ALL_TOPICS[0];
  const progress = getTopicProgress(topic.id);
  const lv = LEVEL_LABELS[focusLevel];
  const session = state.dailySession;
  const totalToday = session?.cardIds.length ?? state.settings.dailyGoal;
  const doneToday = session?.completedIds.length ?? 0;

  return (
    <header className="shrink-0 safe-pt px-3.5 sm:px-6 py-2.5 bg-[var(--bg-app)] border-b border-[var(--border-subtle)] z-20">
      <div className="max-w-5xl mx-auto flex items-center justify-between gap-2">
        {/* Left: Calm, prominent Level Picker */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setLevelSheetOpen(true)}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] hover:border-[var(--accent)] text-sm font-bold text-[var(--text-primary)] cursor-pointer transition-colors"
            aria-label={`Change study level, currently ${lv.short}`}
          >
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: lv.colorVar }} />
            <span className="whitespace-nowrap">{lv.short}</span>
            <ChevronDown className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
          </button>
          <span className="hidden sm:inline-flex px-2.5 py-1 rounded-full bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-muted)] whitespace-nowrap">
            Module 1 Pilot
          </span>
        </div>

        {/* Right: Minimal controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="px-2.5 py-1 rounded-full bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] tabular-nums">
            {doneToday}/{totalToday}
          </span>
          <button
            type="button"
            onClick={() => toggleBookmark(topic.id)}
            aria-label={progress.savedForDeepRead ? 'Remove bookmark' : 'Save topic'}
            className={`p-2 rounded-lg border cursor-pointer transition-colors ${
              progress.savedForDeepRead
                ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
                : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--text-secondary)]'
            }`}
          >
            <Bookmark className="w-4 h-4" fill={progress.savedForDeepRead ? 'currentColor' : 'none'} />
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${state.settings.theme === 'dark' ? 'light' : 'dark'} mode`}
            className="p-2 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
          >
            {state.settings.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Open settings and backup"
            className="p-2 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
