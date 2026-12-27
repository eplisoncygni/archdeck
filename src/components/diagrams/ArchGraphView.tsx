import { ArrowDown, ArrowRight } from 'lucide-react';
import type { ArchGraph } from '../../types/archdeck';

interface ArchGraphViewProps {
  graph: ArchGraph;
  orientation?: 'vertical' | 'horizontal' | 'auto';
  interactive?: boolean;
  selectedTargetId?: string | null;
  correctTargetId?: string;
  revealed?: boolean;
  onSelectTarget?: (id: string) => void;
}

/**
 * Semantic HTML + CSS ArchGraph renderer.
 * Guarantees crisp typography, natural line wrapping, and zero text clipping/overlap
 * at every width (390px Cover, 860px Unfolded 2-pane, Desktop) in both Dark & Light modes.
 */
export function ArchGraphView({
  graph,
  orientation = 'auto',
  interactive = false,
  selectedTargetId = null,
  correctTargetId,
  revealed = false,
  onSelectTarget,
}: ArchGraphViewProps) {
  const getNodeClasses = (id: string, status?: string) => {
    const isSel = selectedTargetId === id;
    const isRight = revealed && id === correctTargetId;
    const isWrongSel = revealed && isSel && id !== correctTargetId;

    if (isRight) {
      return 'bg-[var(--emerald-soft)] border-[var(--emerald)] text-[var(--text-primary)] ring-2 ring-[var(--emerald)]/30';
    }
    if (isWrongSel) {
      return 'bg-[var(--amber-soft)] border-[var(--amber)] text-[var(--text-primary)] ring-2 ring-[var(--amber)]/30';
    }
    if (isSel) {
      return 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--text-primary)] ring-2 ring-[var(--accent)]/30';
    }
    if (status === 'hot') {
      return 'bg-[var(--rose-soft)] border-[var(--rose)] text-[var(--text-primary)]';
    }
    if (status === 'ok') {
      return 'bg-[var(--emerald-soft)] border-[var(--emerald-border)] text-[var(--text-primary)]';
    }
    return 'bg-[var(--bg-subtle)] border-[var(--border)] text-[var(--text-primary)]';
  };

  const getEdgeClasses = (id: string, hot?: boolean) => {
    const isSel = selectedTargetId === id;
    const isRight = revealed && id === correctTargetId;
    const isWrongSel = revealed && isSel && id !== correctTargetId;

    if (isRight) return 'bg-[var(--emerald-soft)] border-[var(--emerald)] text-[var(--emerald-text)] font-bold';
    if (isWrongSel) return 'bg-[var(--amber-soft)] border-[var(--amber)] text-[var(--amber-text)] font-bold';
    if (isSel) return 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)] font-bold';
    if (hot) return 'bg-[var(--rose-soft)] border-[var(--rose)] text-[var(--rose-text)] font-bold';
    return 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--text-secondary)] font-medium';
  };

  // Horizontal row layout works well for <=3 nodes in wide single-pane views,
  // while vertical flow keeps narrow panes (390px cover or 340px split pane) ultra-crisp & readable.
  const useWideHoriz = orientation === 'horizontal' && graph.nodes.length <= 3;

  const containerCls = useWideHoriz
    ? 'flex flex-row items-stretch justify-between gap-1.5'
    : 'flex flex-col items-stretch gap-1';

  return (
    <div className={containerCls} role="group" aria-label="Architecture flow diagram">
      {graph.nodes.map((node, i) => {
        const next = graph.nodes[i + 1];
        const edge = next ? graph.edges.find((e) => e.from === node.id && e.to === next.id) : undefined;

        return (
          <div
            key={node.id}
            className={useWideHoriz ? 'contents' : 'flex flex-col items-stretch gap-1'}
          >
            {/* Node Box */}
            {interactive ? (
              <button
                type="button"
                onClick={() => onSelectTarget?.(node.id)}
                className={`min-w-0 flex-1 px-3 py-2 rounded-xl border text-center transition-all cursor-pointer hover:border-[var(--accent)] ${getNodeClasses(
                  node.id,
                  node.status
                )}`}
              >
                <div className="text-xs font-bold leading-tight break-words">{node.label}</div>
                {node.sublabel && (
                  <div
                    className="text-xs leading-tight mt-0.5 break-words"
                    style={{ color: node.status === 'hot' ? 'var(--rose-text)' : 'var(--text-muted)' }}
                  >
                    {node.sublabel}
                  </div>
                )}
              </button>
            ) : (
              <div
                className={`min-w-0 flex-1 px-3 py-2.5 rounded-xl border text-center ${getNodeClasses(
                  node.id,
                  node.status
                )}`}
              >
                <div className="text-xs font-bold leading-snug break-words">{node.label}</div>
                {node.sublabel && (
                  <div
                    className="text-xs leading-snug mt-0.5 break-words"
                    style={{ color: node.status === 'hot' ? 'var(--rose-text)' : 'var(--text-muted)' }}
                  >
                    {node.sublabel}
                  </div>
                )}
              </div>
            )}

            {/* Connector Edge */}
            {next && (
              <div
                className={
                  useWideHoriz
                    ? 'flex flex-col items-center justify-center shrink-0 px-0.5 gap-0.5 max-w-[92px]'
                    : 'flex items-center justify-center py-0.5 gap-1.5'
                }
              >
                {edge && edge.label ? (
                  interactive ? (
                    <button
                      type="button"
                      onClick={() => onSelectTarget?.(edge.id)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-xs leading-tight cursor-pointer transition-all ${getEdgeClasses(
                        edge.id,
                        edge.hot
                      )}`}
                    >
                      {useWideHoriz ? <ArrowRight className="w-3 h-3 shrink-0" /> : <ArrowDown className="w-3 h-3 shrink-0" />}
                      <span className="break-words text-center">{edge.label}</span>
                    </button>
                  ) : (
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-xs leading-tight ${getEdgeClasses(
                        edge.id,
                        edge.hot
                      )}`}
                    >
                      {useWideHoriz ? <ArrowRight className="w-3 h-3 shrink-0" /> : <ArrowDown className="w-3 h-3 shrink-0" />}
                      <span className="break-words text-center">{edge.label}</span>
                    </span>
                  )
                ) : useWideHoriz ? (
                  <ArrowRight className="w-4 h-4 text-[var(--text-muted)]" />
                ) : (
                  <ArrowDown className="w-4 h-4 text-[var(--text-muted)]" />
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
