import { BookOpen, Briefcase, Layers, Zap } from 'lucide-react';
import { useArchDeck } from '../../context/ArchDeckContext';
import type { TabId } from '../../types/archdeck';

const NAV_ITEMS: Array<{ id: TabId; label: string; Icon: typeof Layers }> = [
  { id: 'feed', label: 'Feed', Icon: Layers },
  { id: 'deep', label: 'Deep Dive', Icon: BookOpen },
  { id: 'quiz', label: 'Quiz', Icon: Zap },
  { id: 'interview', label: 'Interview', Icon: Briefcase },
];

export function BottomNav() {
  const { state, activeTab, setActiveTab } = useArchDeck();
  const visibleItems = state.settings.showInterviewTab
    ? NAV_ITEMS
    : NAV_ITEMS.filter((item) => item.id !== 'interview');

  return (
    <nav
      className="shrink-0 bg-[var(--bg-subtle)] border-t border-[var(--border-subtle)] safe-pb px-2 pt-1.5 z-20"
      aria-label="Primary navigation"
    >
      <div className={`max-w-xl mx-auto grid gap-1 ${state.settings.showInterviewTab ? 'grid-cols-4' : 'grid-cols-3'}`}>
        {visibleItems.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl cursor-pointer transition-colors ${
                active
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-xs font-semibold leading-none">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
