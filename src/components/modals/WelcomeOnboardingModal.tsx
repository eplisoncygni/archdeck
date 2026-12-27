import { useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useArchDeck } from '../../context/ArchDeckContext';
import type { ThemeMode } from '../../types/archdeck';

export function WelcomeOnboardingModal() {
  const { state, completeOnboarding, setTheme } = useArchDeck();
  const [baseline, setBaseline] = useState<'layman' | 'junior' | 'senior'>(state.settings.baselineTrack);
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
        <div className="space-y-2 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] mx-auto flex items-center justify-center font-extrabold text-lg">
            AD
          </div>
          <h1 className="text-xl font-bold text-[var(--text-primary)]">Welcome to ArchDeck</h1>
          <p className="text-xs leading-relaxed text-[var(--text-muted)]">
            Replace doomscrolling with finite, offline-first system design reps. All progress stays private on this device.
          </p>
        </div>

        {/* Baseline */}
        <div className="space-y-2">
          <div className="text-xs font-bold text-[var(--text-secondary)]">Pick your starting baseline (changeable anytime)</div>
          <div className="space-y-2">
            {[
              { id: 'layman' as const, title: 'L0 · Foundation (Intern / New)', desc: 'Zero-jargon analogies & vocab bridges first, sweeping breadth-first.' },
              { id: 'junior' as const, title: 'L2 · Production Builder (Junior / Mid)', desc: 'Start with real trade-offs, knobs, and eviction/index patterns.' },
              { id: 'senior' as const, title: 'L3 · Senior / FAANG Prep', desc: 'Jump straight into failure modes, tail latency & Staff interviews.' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setBaseline(opt.id)}
                className={`w-full text-left p-3 rounded-xl border cursor-pointer transition-colors ${
                  baseline === opt.id
                    ? 'bg-[var(--accent-soft)] border-[var(--accent)]'
                    : 'bg-[var(--bg-subtle)] border-[var(--border)] hover:border-[var(--accent)]'
                }`}
              >
                <div className="text-sm font-bold text-[var(--text-primary)]">{opt.title}</div>
                <div className="text-xs text-[var(--text-muted)] mt-0.5">{opt.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Daily Cap + Theme */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <div className="text-xs font-bold text-[var(--text-secondary)]">Daily Finite Cap</div>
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
            <div className="text-xs font-bold text-[var(--text-secondary)]">Appearance</div>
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
          onClick={() => completeOnboarding({ baseline, dailyGoal, theme })}
          className="w-full py-3 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-bold cursor-pointer hover:bg-[var(--accent-hover)] transition-colors"
        >
          {`Start Today’s ${dailyGoal}-Card Deck →`}
        </button>
      </div>
    </div>
  );
}
