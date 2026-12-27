import { useMemo, type ReactNode } from 'react';
import { HIGHLIGHT_VOCAB_LIST, findVocabTerm } from '../../data/content';
import { useArchDeck } from '../../context/ArchDeckContext';

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Compile once globally for zero per-render overhead
const TERM_REGEX = (() => {
  if (!HIGHLIGHT_VOCAB_LIST.length) return null;
  const pattern = HIGHLIGHT_VOCAB_LIST.map((v) => escapeRegex(v.term)).join('|');
  return new RegExp(`\\b(${pattern})\\b`, 'gi');
})();

export function InlineVocabText({ text }: { text: string }) {
  const { openVocab } = useArchDeck();

  const nodes = useMemo<ReactNode[]>(() => {
    if (!text || !TERM_REGEX) return [text];
    const parts: ReactNode[] = [];
    const seenInParagraph = new Set<string>();
    let lastIndex = 0;
    TERM_REGEX.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = TERM_REGEX.exec(text)) !== null) {
      const matched = m[0];
      const low = matched.toLowerCase();
      // Underline only first occurrence per block so essays stay calm & breathable
      if (seenInParagraph.has(low)) continue;
      const vocab = findVocabTerm(matched);
      if (!vocab) continue;
      seenInParagraph.add(low);

      if (m.index > lastIndex) {
        parts.push(text.slice(lastIndex, m.index));
      }
      parts.push(
        <button
          key={`${m.index}-${low}`}
          type="button"
          className="term-chip inline"
          onClick={(e) => {
            e.stopPropagation();
            openVocab(vocab);
          }}
        >
          {matched}
        </button>
      );
      lastIndex = m.index + matched.length;
      if (seenInParagraph.size >= 4) break;
    }
    if (lastIndex < text.length) parts.push(text.slice(lastIndex));
    return parts;
  }, [text, openVocab]);

  return <>{nodes}</>;
}
