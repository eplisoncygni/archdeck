import { useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import {
  ANCHOR_CONSTANTS,
  BOSS_CASE_STUDIES,
  L4_VS_L5_DRILLS,
  NAPKIN_MATH_DRILLS,
  REFLEXES,
  SPOT_REFLEX_DRILLS,
} from '../../data/interviewLab';
import { TOPIC_MAP } from '../../data/content';
import { useArchDeck } from '../../context/ArchDeckContext';
import { ArchGraphView } from '../diagrams/ArchGraphView';

type InterviewSub = 'reflexes' | 'boss' | 'signal' | 'math';

export function InterviewView() {
  const { openDeepDive } = useArchDeck();
  const [sub, setSub] = useState<InterviewSub>('reflexes');

  // Reflexes state
  const [expandedReflex, setExpandedReflex] = useState<number | null>(1);
  const [spotIdx, setSpotIdx] = useState(0);
  const [spotPicked, setSpotPicked] = useState<number | null>(null);

  // Boss Clock state
  const [bossIdx, setBossIdx] = useState(0);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [bossDecPicked, setBossDecPicked] = useState<number | null>(null);

  // L4 vs L5 state
  const [sigIdx, setSigIdx] = useState(0);
  const [sigPicked, setSigPicked] = useState<'A' | 'B' | null>(null);

  // Math state
  const [mathIdx, setMathIdx] = useState(0);
  const [mathPicked, setMathPicked] = useState<number | null>(null);

  const tabs: Array<{ id: InterviewSub; label: string }> = [
    { id: 'reflexes', label: '10 Reflexes' },
    { id: 'boss', label: '45m Boss Clock' },
    { id: 'signal', label: 'L4 vs L5 Signal' },
    { id: 'math', label: '15s Napkin Math' },
  ];

  const subBar = (
    <div className="shrink-0 px-3 sm:px-5 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-app)] flex items-center gap-1.5 overflow-x-auto">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => setSub(t.id)}
          className={`shrink-0 px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
            sub === t.id
              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
              : 'bg-[var(--bg-card)] border border-[var(--border)] text-[var(--text-secondary)]'
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );

  // 1. 10 FAANG ARCHITECTURE REFLEXES + "SPOT THE REFLEX"
  if (sub === 'reflexes') {
    const drill = SPOT_REFLEX_DRILLS[spotIdx];
    return (
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {subBar}
        <div className="flex-1 overflow-y-auto arch-scroll px-4 sm:px-6 py-4">
          <div className="max-w-5xl mx-auto space-y-5">
            <div>
              <h1 className="text-lg font-bold text-[var(--text-primary)]">10 FAANG Architecture Reflexes</h1>
              <p className="text-xs text-[var(--text-muted)]">
                95% of L5/E5 system design loops compose 2–3 of these reflexes. Master the triggers, not 55 isolated chapters.
              </p>
            </div>

            {/* Quick Spot-the-Reflex Mini Drill */}
            <div className="arch-card rounded-2xl p-4 space-y-3 border-[var(--accent-border)]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[var(--accent-text)] uppercase">Spot the Reflex · {spotIdx + 1}/{SPOT_REFLEX_DRILLS.length}</span>
                <button
                  type="button"
                  onClick={() => {
                    setSpotIdx((i) => (i + 1) % SPOT_REFLEX_DRILLS.length);
                    setSpotPicked(null);
                  }}
                  className="text-[var(--accent-text)] font-semibold cursor-pointer"
                >
                  Next Prompt →
                </button>
              </div>
              <div>
                <div className="text-sm font-bold text-[var(--text-primary)]">{drill.systemPrompt}</div>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">{drill.constraint}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {drill.options.map((rid) => {
                  const r = REFLEXES.find((x) => x.id === rid)!;
                  const ok = spotPicked !== null && rid === drill.correctReflexId;
                  const bad = spotPicked === rid && rid !== drill.correctReflexId;
                  return (
                    <button
                      key={rid}
                      type="button"
                      onClick={() => setSpotPicked(rid)}
                      className={`p-2.5 rounded-xl border text-xs font-semibold text-left cursor-pointer transition-colors ${
                        ok
                          ? 'bg-[var(--emerald-soft)] border-[var(--emerald)] text-[var(--emerald-text)]'
                          : bad
                            ? 'bg-[var(--amber-soft)] border-[var(--amber)] text-[var(--amber-text)]'
                            : 'bg-[var(--bg-subtle)] border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                      }`}
                    >
                      #{r.id} · {r.name}
                    </button>
                  );
                })}
              </div>
              {spotPicked !== null && (
                <div className="text-xs text-[var(--text-secondary)] bg-[var(--bg-subtle)] border border-[var(--border-subtle)] rounded-lg p-2.5">
                  {drill.explanation}
                </div>
              )}
            </div>

            {/* 10 Reflexes Cheat-Map */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-start">
              {REFLEXES.map((r) => {
                const open = expandedReflex === r.id;
                return (
                  <div
                    key={r.id}
                    className={`rounded-2xl border p-3.5 transition-colors ${
                      open
                        ? 'bg-[var(--accent-soft)] border-[var(--accent)]'
                        : 'bg-[var(--bg-card)] border-[var(--border)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedReflex(open ? null : r.id)}
                      className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <span className="text-sm font-bold text-[var(--text-primary)]">
                        #{r.id} · {r.name}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--accent-text)] text-xs font-semibold shrink-0">
                        {r.tag}
                      </span>
                    </button>
                    {open && (
                      <div className="mt-2.5 space-y-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                        <div><strong className="text-[var(--text-primary)]">Trigger: </strong>{r.trigger}</div>
                        <div><strong className="text-[var(--emerald-text)]">Recipe: </strong>{r.recipe}</div>
                        <div><strong className="text-[var(--rose-text)]">Avoid Trap: </strong>{r.avoidTrap}</div>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {r.topicIds.map((tid) => {
                            const t = TOPIC_MAP[tid];
                            if (!t) return null;
                            return (
                              <button
                                key={tid}
                                type="button"
                                onClick={() => openDeepDive(tid, 'essay')}
                                className="px-2 py-0.5 rounded-md bg-[var(--bg-card)] border border-[var(--border)] text-[var(--accent-text)] font-semibold cursor-pointer hover:border-[var(--accent)]"
                              >
                                {t.title.split('(')[0].split('&')[0].trim()} →
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. 45-MINUTE CASE STUDY BOSS CLOCK (ALL 12 MODULE 8 CASE STUDIES!)
  if (sub === 'boss') {
    const boss = BOSS_CASE_STUDIES[bossIdx] || BOSS_CASE_STUDIES[0];
    const phase = boss.phases[phaseIdx] || boss.phases[0];
    return (
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {subBar}
        <div className="flex-1 overflow-y-auto arch-scroll px-4 sm:px-6 py-4">
          <div className="max-w-5xl mx-auto space-y-4">
            {/* Case Study Selector */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[var(--text-muted)]">Select Case Study ({BOSS_CASE_STUDIES.length} Module-8 Bosses)</div>
              <div className="flex items-center gap-1.5 overflow-x-auto md:flex-wrap pb-1">
                {BOSS_CASE_STUDIES.map((b, i) => (
                  <button
                    key={b.topicId}
                    type="button"
                    onClick={() => {
                      setBossIdx(i);
                      setPhaseIdx(0);
                      setBossDecPicked(null);
                    }}
                    className={`shrink-0 px-2.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                      i === bossIdx
                        ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                        : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {b.isFlagship ? '★ ' : ''}{b.title.split('(')[0].trim()}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h1 className="text-lg font-bold text-[var(--text-primary)]">{boss.title}</h1>
                <p className="text-xs text-[var(--text-muted)]">{boss.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => openDeepDive(boss.topicId, 'essay')}
                className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold text-[var(--accent-text)] cursor-pointer"
              >
                Full Essay →
              </button>
            </div>

            {/* 5-Phase Interview Clock Bar */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {boss.phases.map((p, i) => (
                <button
                  key={p.window}
                  type="button"
                  onClick={() => {
                    setPhaseIdx(i);
                    setBossDecPicked(null);
                  }}
                  className={`shrink-0 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    i === phaseIdx
                      ? 'bg-[var(--emerald-soft)] border-[var(--emerald)] text-[var(--emerald-text)]'
                      : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--text-secondary)]'
                  }`}
                >
                  {p.window}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
              <div className="arch-card rounded-2xl p-4 space-y-3 anim-in">
                <div className="text-xs font-bold text-[var(--accent-text)]">{phase.window} · {phase.title}</div>
                <p className="text-sm font-semibold text-[var(--text-primary)] leading-snug">{phase.prompt}</p>
                <ul className="space-y-2 text-xs text-[var(--text-secondary)] leading-relaxed">
                  {phase.bullets.map((b, i) => (
                    <li key={i} className="flex gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[var(--emerald-text)] shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>

                {phase.decision && (
                  <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
                    <div className="text-xs font-bold text-[var(--text-primary)]">{phase.decision.question}</div>
                    {phase.decision.options.map((opt, oi) => {
                      const ok = bossDecPicked !== null && oi === phase.decision!.correctIndex;
                      const bad = bossDecPicked === oi && oi !== phase.decision!.correctIndex;
                      return (
                        <button
                          key={oi}
                          type="button"
                          onClick={() => setBossDecPicked(oi)}
                          className={`w-full text-left p-2.5 rounded-xl border text-xs leading-snug cursor-pointer ${
                            ok
                              ? 'bg-[var(--emerald-soft)] border-[var(--emerald)] text-[var(--text-primary)]'
                              : bad
                                ? 'bg-[var(--amber-soft)] border-[var(--amber)] text-[var(--text-primary)]'
                                : 'bg-[var(--bg-subtle)] border-[var(--border)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                    {bossDecPicked !== null && (
                      <div className="text-xs text-[var(--text-secondary)]">{phase.decision.explanation}</div>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <div className="arch-card rounded-2xl p-4 space-y-2">
                  <div className="text-xs font-bold text-[var(--text-primary)]">Live Step Topology</div>
                  <ArchGraphView graph={phase.graph} orientation="auto" />
                </div>
                <div className="rounded-xl border border-[var(--amber-border)] bg-[var(--amber-soft)] p-3 text-xs leading-relaxed text-[var(--text-primary)]">
                  <strong className="text-[var(--amber-text)]">L5 Pacing Note: </strong>
                  {phase.l5Note}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={phaseIdx === 0}
                    onClick={() => { setPhaseIdx((i) => Math.max(0, i - 1)); setBossDecPicked(null); }}
                    className="px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold text-[var(--text-secondary)] disabled:opacity-40 cursor-pointer"
                  >
                    ← Prev
                  </button>
                  <button
                    type="button"
                    onClick={() => { setPhaseIdx((i) => (i + 1) % boss.phases.length); setBossDecPicked(null); }}
                    className="flex-1 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {phaseIdx < 4 ? `Next: ${boss.phases[phaseIdx + 1].window}` : 'Restart 45m Clock'} <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3. L4 vs L5 "HIRE SIGNAL"
  if (sub === 'signal') {
    const drill = L4_VS_L5_DRILLS[sigIdx];
    const renderOpt = (letter: 'A' | 'B', text: string) => {
      const isL5 = drill.l5Is === letter;
      const revealed = sigPicked !== null;
      return (
        <button
          type="button"
          onClick={() => setSigPicked(letter)}
          className={`text-left p-4 rounded-2xl border cursor-pointer transition-colors space-y-2.5 ${
            revealed && isL5
              ? 'bg-[var(--emerald-soft)] border-[var(--emerald)]'
              : revealed && sigPicked === letter && !isL5
                ? 'bg-[var(--amber-soft)] border-[var(--amber)]'
                : 'bg-[var(--bg-card)] border-[var(--border)] hover:border-[var(--accent)]'
          }`}
        >
          <div className="text-xs font-bold text-[var(--text-muted)]">Response {letter}</div>
          <p className="text-sm leading-relaxed text-[var(--text-primary)]">“{text}”</p>
          {revealed && (
            <div
              className="text-xs font-semibold pt-2 border-t border-[var(--border-subtle)]"
              style={{ color: isL5 ? 'var(--emerald-text)' : 'var(--amber-text)' }}
            >
              {isL5 ? `✓ L5 Hire: ${drill.l5Highlight}` : `L4 Signal: ${drill.l4Critique}`}
            </div>
          )}
        </button>
      );
    };

    return (
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {subBar}
        <div className="flex-1 overflow-y-auto arch-scroll px-4 sm:px-6 py-4">
          <div className="max-w-4xl mx-auto space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-[var(--accent-text)]">Constraint → Choice → Consequence</div>
                <h1 className="text-lg font-bold text-[var(--text-primary)]">Which response earns L5 Hire signal?</h1>
              </div>
              <span className="text-xs font-bold text-[var(--text-muted)] tabular-nums">{sigIdx + 1}/{L4_VS_L5_DRILLS.length}</span>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-3.5 text-sm font-semibold text-[var(--text-primary)]">
              Interviewer: “{drill.interviewerQuestion}”
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {renderOpt('A', drill.optionA)}
              {renderOpt('B', drill.optionB)}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => openDeepDive(drill.topicId, 'essay')}
                className="px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
              >
                Read Topic →
              </button>
              <button
                type="button"
                onClick={() => {
                  setSigIdx((i) => (i + 1) % L4_VS_L5_DRILLS.length);
                  setSigPicked(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-bold cursor-pointer"
              >
                Next Comparison →
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 4. 15-SECOND NAPKIN MATH GYM
  const math = NAPKIN_MATH_DRILLS[mathIdx];
  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
      {subBar}
      <div className="flex-1 overflow-y-auto arch-scroll px-4 sm:px-6 py-4">
        <div className="max-w-4xl mx-auto space-y-5">
          <div>
            <h1 className="text-lg font-bold text-[var(--text-primary)]">15-Second Napkin Math Gym</h1>
            <p className="text-xs text-[var(--text-muted)]">Memorize 6 order-of-magnitude anchors — never freeze doing whiteboard division.</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {ANCHOR_CONSTANTS.map((c) => (
              <div key={c.value} className="arch-card rounded-xl p-3 space-y-0.5">
                <div className="text-sm font-bold text-[var(--accent-text)] font-mono">{c.value}</div>
                <div className="text-xs font-semibold text-[var(--text-primary)]">{c.label}</div>
                <div className="text-xs text-[var(--text-muted)]">{c.tip}</div>
              </div>
            ))}
          </div>

          <div className="arch-card rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[var(--accent-text)] uppercase">Quick Rep</span>
              <span className="tabular-nums text-[var(--text-muted)]">{mathIdx + 1}/{NAPKIN_MATH_DRILLS.length}</span>
            </div>
            <p className="text-sm sm:text-base font-bold text-[var(--text-primary)] leading-snug">{math.prompt}</p>
            <div className="grid grid-cols-2 gap-2">
              {math.options.map((opt, oi) => {
                const ok = mathPicked !== null && oi === math.correctIndex;
                const bad = mathPicked === oi && oi !== math.correctIndex;
                return (
                  <button
                    key={oi}
                    type="button"
                    onClick={() => setMathPicked(oi)}
                    className={`py-3 px-3 rounded-xl border text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
                      ok
                        ? 'bg-[var(--emerald-soft)] border-[var(--emerald)] text-[var(--emerald-text)]'
                        : bad
                          ? 'bg-[var(--amber-soft)] border-[var(--amber)] text-[var(--amber-text)]'
                          : 'bg-[var(--bg-subtle)] border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {mathPicked !== null && (
              <div className="rounded-xl border border-[var(--emerald-border)] bg-[var(--emerald-soft)] p-3 text-xs leading-relaxed text-[var(--text-primary)] space-y-1">
                <div><strong>Derivation: </strong>{math.derivation}</div>
                <div className="text-[var(--emerald-text)] font-semibold">{math.takeaway}</div>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                setMathIdx((i) => (i + 1) % NAPKIN_MATH_DRILLS.length);
                setMathPicked(null);
              }}
              className="w-full py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-bold cursor-pointer"
            >
              Next Estimation Rep →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
