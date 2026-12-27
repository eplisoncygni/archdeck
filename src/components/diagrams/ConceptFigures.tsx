import type { ConceptFigureId } from '../../types/archdeck';

export function ConceptFigure({ id, caption }: { id: ConceptFigureId['id']; caption?: string }) {
  const wrap = (svg: React.ReactNode) => (
    <figure className="my-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5 text-center">
      {svg}
      {caption && (
        <figcaption className="mt-1.5 text-xs text-[var(--text-muted)] font-editorial italic">
          {caption}
        </figcaption>
      )}
    </figure>
  );

  if (id === 'hash-ring') {
    return wrap(
      <svg viewBox="0 0 320 264" className="w-full max-w-[300px] mx-auto h-auto block" role="img" aria-label="Consistent hash ring diagram">
        <circle cx="160" cy="126" r="88" fill="none" stroke="var(--border)" strokeWidth="2" />
        <path d="M236 82 A88 88 0 0 1 244 158" fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" />
        <path d="M248 154 l-7 -4 m7 4 l-2 -8" stroke="var(--accent)" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        {/* Node A */}
        <circle cx="160" cy="38" r="16" fill="var(--bg-card)" stroke="var(--indigo-text)" strokeWidth="2" />
        <text x="160" y="43" textAnchor="middle" fill="var(--text-primary)" fontSize="13" fontWeight="700">A</text>
        {/* Node B */}
        <circle cx="236" cy="170" r="16" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="2.2" />
        <text x="236" y="175" textAnchor="middle" fill="var(--accent-text)" fontSize="13" fontWeight="700">B</text>
        {/* Node C */}
        <circle cx="84" cy="170" r="16" fill="var(--bg-card)" stroke="var(--indigo-text)" strokeWidth="2" />
        <text x="84" y="175" textAnchor="middle" fill="var(--text-primary)" fontSize="13" fontWeight="700">C</text>
        {/* Key x */}
        <circle cx="236" cy="82" r="7" fill="var(--amber)" stroke="var(--bg-app)" strokeWidth="1.5" />
        <text x="252" y="79" fill="var(--amber-text)" fontSize="12" fontWeight="700">key x</text>
        {/* Small vnode ticks */}
        <circle cx="102" cy="60" r="4" fill="var(--accent)" />
        <circle cx="160" cy="214" r="4" fill="var(--indigo-text)" />
        <text x="160" y="248" textAnchor="middle" fill="var(--text-muted)" fontSize="12">key x walks clockwise → lands on B</text>
      </svg>
    );
  }

  if (id === 'bloom-filter') {
    const bits = [0, 1, 0, 1, 0, 0, 1, 0, 0, 0];
    return wrap(
      <svg viewBox="0 0 340 164" className="w-full max-w-[330px] mx-auto h-auto block" role="img" aria-label="Bloom filter bit array diagram">
        <rect x="112" y="10" width="116" height="32" rx="8" fill="var(--bg-card)" stroke="var(--accent)" strokeWidth="1.6" />
        <text x="170" y="30" textAnchor="middle" fill="var(--text-primary)" fontSize="12" fontWeight="700">item: "user:42"</text>
        {[
          { x: 64, lbl: 'h₁' },
          { x: 124, lbl: 'h₂' },
          { x: 214, lbl: 'h₃' },
        ].map((h) => (
          <g key={h.lbl}>
            <line x1="170" y1="42" x2={h.x} y2="90" stroke="var(--accent)" strokeWidth="1.6" strokeDasharray="3 3" />
            <text x={(170 + h.x) / 2} y="68" textAnchor="middle" fill="var(--accent-text)" fontSize="12" fontWeight="600">{h.lbl}</text>
          </g>
        ))}
        {bits.map((b, i) => (
          <g key={i}>
            <rect
              x={20 + i * 30}
              y={94}
              width="28"
              height="32"
              rx="5"
              fill={b ? 'var(--accent-soft)' : 'var(--bg-card)'}
              stroke={b ? 'var(--accent)' : 'var(--border)'}
              strokeWidth="1.5"
            />
            <text x={34 + i * 30} y={115} textAnchor="middle" fill={b ? 'var(--accent-text)' : 'var(--text-muted)'} fontSize="12" fontWeight="700">
              {b}
            </text>
          </g>
        ))}
        <text x="170" y="150" textAnchor="middle" fill="var(--text-muted)" fontSize="12">Any 0 bit ⇒ definitely absent · All 1s ⇒ maybe present</text>
      </svg>
    );
  }

  if (id === 'lsm-vs-btree') {
    return wrap(
      <svg viewBox="0 0 340 160" className="w-full max-w-[330px] mx-auto h-auto block" role="img" aria-label="LSM tree write path diagram">
        <rect x="12" y="20" width="90" height="44" rx="8" fill="var(--bg-card)" stroke="var(--accent)" strokeWidth="1.6" />
        <text x="57" y="40" textAnchor="middle" fill="var(--text-primary)" fontSize="12" fontWeight="700">Write</text>
        <text x="57" y="55" textAnchor="middle" fill="var(--text-muted)" fontSize="12">Seq Fast</text>

        <rect x="128" y="12" width="92" height="42" rx="8" fill="var(--emerald-soft)" stroke="var(--emerald)" strokeWidth="1.5" />
        <text x="174" y="31" textAnchor="middle" fill="var(--text-primary)" fontSize="12" fontWeight="700">MemTable</text>
        <text x="174" y="46" textAnchor="middle" fill="var(--emerald-text)" fontSize="12">RAM Sorted</text>

        <rect x="128" y="72" width="92" height="42" rx="8" fill="var(--amber-soft)" stroke="var(--amber)" strokeWidth="1.5" />
        <text x="174" y="91" textAnchor="middle" fill="var(--text-primary)" fontSize="12" fontWeight="700">WAL Log</text>
        <text x="174" y="106" textAnchor="middle" fill="var(--amber-text)" fontSize="12">Append Disk</text>

        <rect x="242" y="12" width="88" height="102" rx="8" fill="var(--bg-card)" stroke="var(--border)" strokeWidth="1.5" />
        <text x="286" y="34" textAnchor="middle" fill="var(--text-primary)" fontSize="12" fontWeight="700">SSTables</text>
        <rect x="252" y="46" width="68" height="18" rx="4" fill="var(--accent-soft)" />
        <text x="286" y="59" textAnchor="middle" fill="var(--accent-text)" fontSize="12">L0 File</text>
        <rect x="252" y="70" width="68" height="18" rx="4" fill="var(--accent-soft)" />
        <text x="286" y="83" textAnchor="middle" fill="var(--accent-text)" fontSize="12">L1 Merge</text>
        <text x="286" y="105" textAnchor="middle" fill="var(--text-muted)" fontSize="12">Compact</text>

        <line x1="102" y1="36" x2="128" y2="33" stroke="var(--emerald)" strokeWidth="2" />
        <line x1="102" y1="50" x2="128" y2="90" stroke="var(--amber)" strokeWidth="2" />
        <line x1="220" y1="33" x2="242" y2="33" stroke="var(--accent)" strokeWidth="2" />
        <text x="170" y="142" textAnchor="middle" fill="var(--text-muted)" fontSize="12">Converts random inserts into fast sequential disk flushes</text>
      </svg>
    );
  }

  if (id === 'raft-quorum') {
    return wrap(
      <svg viewBox="0 0 340 165" className="w-full max-w-[330px] mx-auto h-auto block" role="img" aria-label="Raft quorum commit diagram">
        <rect x="14" y="58" width="96" height="48" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="2" />
        <text x="62" y="79" textAnchor="middle" fill="var(--text-primary)" fontSize="12" fontWeight="700">Leader</text>
        <text x="62" y="96" textAnchor="middle" fill="var(--accent-text)" fontSize="12">Term 4 · #12</text>

        <rect x="180" y="12" width="144" height="38" rx="8" fill="var(--emerald-soft)" stroke="var(--emerald)" strokeWidth="1.6" />
        <text x="252" y="35" textAnchor="middle" fill="var(--text-primary)" fontSize="12" fontWeight="600">Follower 1 · ACK ✓</text>

        <rect x="180" y="64" width="144" height="38" rx="8" fill="var(--bg-card)" stroke="var(--border)" strokeWidth="1.5" strokeDasharray="4 3" />
        <text x="252" y="87" textAnchor="middle" fill="var(--text-muted)" fontSize="12">Follower 2 · Slow</text>

        <line x1="110" y1="74" x2="180" y2="31" stroke="var(--emerald)" strokeWidth="2.2" />
        <line x1="110" y1="86" x2="180" y2="83" stroke="var(--border)" strokeWidth="1.6" strokeDasharray="4 3" />

        <rect x="64" y="120" width="212" height="30" rx="15" fill="var(--emerald-soft)" stroke="var(--emerald)" strokeWidth="1.2" />
        <text x="170" y="139" textAnchor="middle" fill="var(--emerald-text)" fontSize="12" fontWeight="700">2 / 3 Majority ⇒ Committed!</text>
      </svg>
    );
  }

  if (id === 'wal-log') {
    return wrap(
      <svg viewBox="0 0 340 120" className="w-full max-w-[330px] mx-auto h-auto block" role="img" aria-label="Write-Ahead Log append sequence">
        {['LSN 1', 'LSN 2', 'LSN 3', 'LSN 4'].map((l, i) => (
          <g key={l}>
            <rect
              x={18 + i * 78}
              y={32}
              width="70"
              height="40"
              rx="8"
              fill={i === 3 ? 'var(--accent-soft)' : 'var(--bg-card)'}
              stroke={i === 3 ? 'var(--accent)' : 'var(--border)'}
              strokeWidth="1.6"
            />
            <text x={53 + i * 78} y={56} textAnchor="middle" fill={i === 3 ? 'var(--accent-text)' : 'var(--text-primary)'} fontSize="12" fontWeight="700">{l}</text>
          </g>
        ))}
        <text x="170" y="96" textAnchor="middle" fill="var(--text-muted)" fontSize="12">1. fsync append log → 2. apply to real data pages</text>
      </svg>
    );
  }

  if (id === 'merkle-tree') {
    return wrap(
      <svg viewBox="0 0 340 156" className="w-full max-w-[330px] mx-auto h-auto block" role="img" aria-label="Merkle hash tree diagram">
        <line x1="170" y1="36" x2="100" y2="78" stroke="var(--border)" strokeWidth="1.8" />
        <line x1="170" y1="36" x2="240" y2="78" stroke="var(--rose)" strokeWidth="2.2" />
        <line x1="100" y1="96" x2="60" y2="128" stroke="var(--border)" strokeWidth="1.5" />
        <line x1="100" y1="96" x2="140" y2="128" stroke="var(--border)" strokeWidth="1.5" />
        <line x1="240" y1="96" x2="200" y2="128" stroke="var(--border)" strokeWidth="1.5" />
        <line x1="240" y1="96" x2="280" y2="128" stroke="var(--rose)" strokeWidth="2.2" />

        <rect x="120" y="10" width="100" height="28" rx="8" fill="var(--rose-soft)" stroke="var(--rose)" strokeWidth="1.8" />
        <text x="170" y="29" textAnchor="middle" fill="var(--rose-text)" fontSize="12" fontWeight="700">Root Hash</text>

        <rect x="56" y="70" width="88" height="28" rx="8" fill="var(--emerald-soft)" stroke="var(--emerald)" strokeWidth="1.5" />
        <text x="100" y="89" textAnchor="middle" fill="var(--emerald-text)" fontSize="12" fontWeight="600">Match ✓</text>

        <rect x="196" y="70" width="88" height="28" rx="8" fill="var(--rose-soft)" stroke="var(--rose)" strokeWidth="1.8" />
        <text x="240" y="89" textAnchor="middle" fill="var(--rose-text)" fontSize="12" fontWeight="600">Differs!</text>

        {['B1', 'B2', 'B3', 'B4*'].map((b, i) => (
          <g key={b}>
            <rect
              x={38 + i * 74}
              y={120}
              width="44"
              height="26"
              rx="6"
              fill={i === 3 ? 'var(--rose-soft)' : 'var(--bg-card)'}
              stroke={i === 3 ? 'var(--rose)' : 'var(--border)'}
              strokeWidth="1.4"
            />
            <text x={60 + i * 74} y={138} textAnchor="middle" fill={i === 3 ? 'var(--rose-text)' : 'var(--text-primary)'} fontSize="12" fontWeight="600">{b}</text>
          </g>
        ))}
      </svg>
    );
  }

  if (id === 'cache-latency') {
    const rows = [
      { label: 'RAM / L1', time: '100 ns', w: '8%', bg: 'var(--emerald)' },
      { label: 'Same-DC Redis', time: '0.5 ms', w: '26%', bg: 'var(--accent)' },
      { label: 'Indexed SSD DB', time: '3–5 ms', w: '52%', bg: 'var(--indigo-text)' },
      { label: 'SQL Join / HDD', time: '80+ ms', w: '86%', bg: 'var(--amber)' },
      { label: 'US ↔ EU RTT', time: '150 ms', w: '100%', bg: 'var(--rose)' },
    ];
    return wrap(
      <div className="space-y-2 text-left">
        <div className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">Order-of-Magnitude Latency</div>
        {rows.map((r) => (
          <div key={r.label} className="grid grid-cols-[112px_1fr_56px] items-center gap-2 text-xs">
            <span className="text-[var(--text-secondary)] truncate">{r.label}</span>
            <div className="h-2.5 rounded-full bg-[var(--bg-card)] overflow-hidden border border-[var(--border-subtle)]">
              <div className="h-full rounded-full" style={{ width: r.w, background: r.bg }} />
            </div>
            <span className="text-right font-mono tabular-nums text-[var(--text-muted)]">{r.time}</span>
          </div>
        ))}
      </div>
    );
  }

  if (id === 'token-bucket') {
    return wrap(
      <svg viewBox="0 0 340 150" className="w-full max-w-[330px] mx-auto h-auto block" role="img" aria-label="Token bucket admission control">
        <rect x="14" y="48" width="88" height="46" rx="10" fill="var(--rose-soft)" stroke="var(--rose)" strokeWidth="1.6" />
        <text x="58" y="69" textAnchor="middle" fill="var(--text-primary)" fontSize="12" fontWeight="700">200k RPS</text>
        <text x="58" y="85" textAnchor="middle" fill="var(--rose-text)" fontSize="12">Spike Burst</text>

        <rect x="128" y="24" width="86" height="90" rx="10" fill="var(--bg-card)" stroke="var(--accent)" strokeWidth="2" />
        <text x="171" y="44" textAnchor="middle" fill="var(--accent-text)" fontSize="12" fontWeight="700">Bucket</text>
        <circle cx="154" cy="70" r="8" fill="var(--accent)" />
        <circle cx="176" cy="70" r="8" fill="var(--accent)" />
        <circle cx="165" cy="92" r="8" fill="var(--emerald)" />

        <rect x="240" y="48" width="88" height="46" rx="10" fill="var(--emerald-soft)" stroke="var(--emerald)" strokeWidth="1.6" />
        <text x="284" y="69" textAnchor="middle" fill="var(--text-primary)" fontSize="12" fontWeight="700">Origin</text>
        <text x="284" y="85" textAnchor="middle" fill="var(--emerald-text)" fontSize="12">Smooth 2k/s</text>

        <line x1="102" y1="71" x2="128" y2="71" stroke="var(--rose)" strokeWidth="2" />
        <line x1="214" y1="71" x2="240" y2="71" stroke="var(--emerald)" strokeWidth="2" />
        <text x="170" y="138" textAnchor="middle" fill="var(--text-muted)" fontSize="12">Surplus waits or gets 429; DB stays healthy</text>
      </svg>
    );
  }

  if (id === 'retry-storm') {
    return wrap(
      <svg viewBox="0 0 340 130" className="w-full max-w-[330px] mx-auto h-auto block" role="img" aria-label="Retry amplification across tiers">
        {[
          { x: 12, label: 'Svc A', mult: '3×', hot: false },
          { x: 96, label: 'Svc B', mult: '9×', hot: false },
          { x: 180, label: 'Svc C', mult: '27×', hot: true },
          { x: 264, label: 'DB', mult: '81×!', hot: true },
        ].map((n, i) => (
          <g key={n.label}>
            <rect
              x={n.x}
              y={30}
              width="64"
              height="52"
              rx="10"
              fill={n.hot ? 'var(--rose-soft)' : 'var(--bg-card)'}
              stroke={n.hot ? 'var(--rose)' : 'var(--border)'}
              strokeWidth="1.6"
            />
            <text x={n.x + 32} y={53} textAnchor="middle" fill="var(--text-primary)" fontSize="12" fontWeight="700">{n.label}</text>
            <text x={n.x + 32} y={71} textAnchor="middle" fill={n.hot ? 'var(--rose-text)' : 'var(--amber-text)'} fontSize="12" fontWeight="700">{n.mult}</text>
            {i < 3 && <line x1={n.x + 64} y1={56} x2={n.x + 84} y2={56} stroke="var(--rose)" strokeWidth="2" />}
          </g>
        ))}
        <text x="170" y="110" textAnchor="middle" fill="var(--text-muted)" fontSize="12">Blind 3× retries across 4 hops multiply load to 81×</text>
      </svg>
    );
  }

  // Fallback compact diagram for cdn-shield, news-feed-hybrid, replication-quorum, generic
  return wrap(
    <svg viewBox="0 0 340 100" className="w-full max-w-[320px] mx-auto h-auto block" role="img" aria-label="System flow overview">
      <rect x="12" y="24" width="90" height="44" rx="10" fill="var(--bg-card)" stroke="var(--border)" strokeWidth="1.5" />
      <text x="57" y="50" textAnchor="middle" fill="var(--text-primary)" fontSize="12" fontWeight="700">Client / Edge</text>
      <line x1="102" y1="46" x2="126" y2="46" stroke="var(--accent)" strokeWidth="2" />
      <rect x="126" y="24" width="90" height="44" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="1.8" />
      <text x="171" y="50" textAnchor="middle" fill="var(--accent-text)" fontSize="12" fontWeight="700">Coordinator</text>
      <line x1="216" y1="46" x2="240" y2="46" stroke="var(--emerald)" strokeWidth="2" />
      <rect x="240" y="24" width="88" height="44" rx="10" fill="var(--emerald-soft)" stroke="var(--emerald)" strokeWidth="1.5" />
      <text x="284" y="50" textAnchor="middle" fill="var(--text-primary)" fontSize="12" fontWeight="700">Store / Pool</text>
    </svg>
  );
}
