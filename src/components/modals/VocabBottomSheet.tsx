import { X, ArrowRight } from 'lucide-react';
import { useArchDeck } from '../../context/ArchDeckContext';
import { LEVEL_LABELS } from '../../types/archdeck';
import { TOPIC_MAP } from '../../data/content';

export function VocabBottomSheet() {
  const { activeVocabTerm, closeVocab, openDeepDive } = useArchDeck();
  if (!activeVocabTerm) return null;

  const meta = LEVEL_LABELS[activeVocabTerm.level];
  const topic = TOPIC_MAP[activeVocabTerm.topicId];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--backdrop)]"
      role="dialog"
      aria-modal="true"
      aria-label="STE-100 Vocabulary Definition"
      onClick={closeVocab}
    >
      <div
        className="w-full max-w-lg max-h-[82vh] overflow-y-auto arch-scroll rounded-t-2xl border-t border-x border-[var(--border)] bg-[var(--bg-card)] p-5 space-y-3.5 safe-pb anim-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-[var(--border)] mx-auto -mt-1" />

        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[var(--accent-soft)] text-[var(--accent-text)] text-xs font-bold">
              {meta.tag} · STE-100 Defined Term
            </span>
            <h3 className="text-lg font-bold text-[var(--text-primary)] leading-snug">
              {activeVocabTerm.term}
            </h3>
          </div>
          <button
            type="button"
            onClick={closeVocab}
            aria-label="Close definition"
            className="p-2 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="text-xs text-[var(--text-muted)]">
          Where in request flow:{' '}
          <strong className="text-[var(--text-primary)]">{activeVocabTerm.flowPosition}</strong>
        </div>

        <p className="text-sm leading-relaxed text-[var(--text-primary)]">
          {activeVocabTerm.definition}
        </p>

        <div className="border-l-2 border-[var(--accent)] bg-[var(--accent-soft)] px-3.5 py-2.5 rounded-r-lg text-xs leading-relaxed text-[var(--text-secondary)]">
          <strong className="text-[var(--accent-text)]">Why it matters: </strong>
          {activeVocabTerm.whyItMatters}
        </div>

        {activeVocabTerm.laymanAnalogy && (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-xs leading-relaxed text-[var(--text-secondary)]">
            <strong className="text-[var(--emerald-text)]">Layman Analogy: </strong>
            {activeVocabTerm.laymanAnalogy}
          </div>
        )}

        {topic && (
          <button
            type="button"
            onClick={() => {
              closeVocab();
              openDeepDive(topic.id, 'essay');
            }}
            className="w-full py-2.5 px-4 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-bold flex items-center justify-center gap-2 cursor-pointer hover:bg-[var(--accent-hover)] transition-colors"
          >
            Read {topic.title} Deep-Dive <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
