import { useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useArchDeck } from '../../context/ArchDeckContext';
import { LEVEL_LABELS, LEVEL_ORDER, type Level, type ThemeMode } from '../../types/archdeck';

export function WelcomeOnboardingModal() {
  const { state, completeOnboarding, setTheme } = useArchDeck();
  const [chosenLevel, setChosenLevel] = useState<Level>(state.settings.focusLevel || 'layman');
  const [dailyGoal, setDailyGoal] = useState<5 | 7 | 10>(state.settings.dailyGoal);
  const [theme, setLocalTheme] = useState<ThemeMode>(state.settings.theme);

  if (state.settings.onboardingCompleted) return null;

  const chooseTheme = (t: ThemeMode) => {
    setLocalTheme(t);
    setTheme(t);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--backdrop)]">
      <div className="w-full max-w-md rounded-2xl arch-card p-6 space-y-5 anim-in max-h-[92vh] overflow-y-auto arch-scroll">
        <div className="space-y-1.5 text-center">
          <div className="w-11 h-11 rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] mx-auto flex items-center justify-center font-extrabold text-base">
            AD
          </div>
          <h1 className="text-xl font-bold text-[var(--text-primary)]">Welcome to ArchDeck</h1>
          <p className="text-sm leading-relaxed text-[var(--text-muted)]">
            Pick one level. We’ll only show you material for that level — calm, clear, and zero clutter.
          </p>
        </div>

        {/* All 5 Levels */}
        <div className="space-y-2">
          <div className="text-xs font-bold text-[var(--text-secondary)]">
            Choose your study level (change anytime)
          </div>
          <div className="space-y-1.5">
            {LEVEL_ORDER.map((lvl) => {
              const m = LEVEL_LABELS[lvl];
              const active = chosenLevel === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setChosenLevel(lvl)}
                  className={`w-full text-left px-3.5 py-3 rounded-xl border cursor-pointer transition-colors flex items-center gap-3 ${
                    active
                      ? 'bg-[var(--accent-soft)] border-[var(--accent)]'
                      : 'bg-[var(--bg-subtle)] border-[var(--border)] hover:border-[var(--accent)]'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: m.colorVar }} />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[var(--text-primary)]">{m.short}</div>
                    <div className="text-xs text-[var(--text-muted)]">{m.tagline}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Daily Cap + Theme */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <div className="text-xs font-bold text-[var(--text-secondary)]">Cards per Day</div>
            <div className="grid grid-cols-3 gap-1.5">
              {([5, 7, 10] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setDailyGoal(n)}
                  className={`py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                    dailyGoal === n
                      ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                      : 'bg-[var(--bg-subtle)] border-[var(--border)] text-[var(--text-secondary)]'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-bold text-[var(--text-secondary)]">Theme</div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => chooseTheme('dark')}
                className={`py-2 px-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                    : 'bg-[var(--bg-subtle)] border-[var(--border)] text-[var(--text-secondary)]'
                }`}
              >
                <Moon className="w-3.5 h-3.5" /> Dark
              </button>
              <button
                type="button"
                onClick={() => chooseTheme('light')}
                className={`py-2 px-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
                  theme === 'light'
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                    : 'bg-[var(--bg-subtle)] border-[var(--border)] text-[var(--text-secondary)]'
                }`}
              >
                <Sun className="w-3.5 h-3.5" /> Light
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => completeOnboarding({ focusLevel: chosenLevel, dailyGoal, theme })}
          className="w-full py-3.5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-base font-bold cursor-pointer hover:bg-[var(--accent-hover)] transition-colors"
        >
          {`Start ${LEVEL_LABELS[chosenLevel].short} →`}
        </button>
      </div>
    </div>
  );
}
