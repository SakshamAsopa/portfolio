import type { Viz } from './data';

/* Decorative, data-flavoured illustrations for project cards.
   Values are deterministic so renders are stable. */

const W = 400, H = 160;

function rng(seed: number) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}

function Forecast() {
  const r = rng(7);
  const n = 40, split = 28;
  const ys = Array.from({ length: n }, (_, i) => 92 - i * 0.9 + Math.sin(i / 2.2) * 14 + (r() - 0.5) * 10);
  const x = (i: number) => 16 + (i / (n - 1)) * (W - 32);
  const hist = ys.slice(0, split + 1).map((y, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y.toFixed(1)}`).join(' ');
  const fc = ys.slice(split).map((y, k) => `${k ? 'L' : 'M'}${x(split + k).toFixed(1)},${y.toFixed(1)}`).join(' ');
  const up = ys.slice(split).map((y, k) => `${x(split + k).toFixed(1)},${(y - 6 - k * 1.6).toFixed(1)}`);
  const lo = ys.slice(split).map((y, k) => `${x(split + k).toFixed(1)},${(y + 6 + k * 1.6).toFixed(1)}`).reverse();
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full" aria-hidden="true">
      <polygon points={[...up, ...lo].join(' ')} fill="var(--accent)" opacity="0.12" />
      <path d={hist} fill="none" stroke="var(--fg)" strokeOpacity="0.55" strokeWidth="1.5" className="draw" style={{ '--len': 520 } as React.CSSProperties} pathLength={520} />
      <path d={fc} fill="none" stroke="var(--accent)" strokeWidth="2" strokeDasharray="4 4" />
      <line x1={x(split)} x2={x(split)} y1="14" y2={H - 14} stroke="var(--line-strong)" strokeDasharray="2 3" />
      <text x={x(split) - 6} y="22" textAnchor="end" className="font-mono" fontSize="9" fill="var(--faint)">history</text>
      <text x={x(split) + 6} y="22" className="font-mono" fontSize="9" fill="var(--accent)">forecast ± CI</text>
      <circle cx={x(split)} cy={ys[split]} r="3.5" fill="var(--accent)" />
    </svg>
  );
}

function Classifier() {
  const bars = [0.94, 0.91, 0.92, 0.89];
  const labels = ['precision', 'recall', 'f1', 'auc'];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full" aria-hidden="true">
      {/* tiny network */}
      {[0, 1, 2].map((l) =>
        [0, 1, 2, 3].slice(0, l === 2 ? 1 : 4).map((i) => {
          const cx = 40 + l * 56, cy = l === 2 ? 80 : 32 + i * 32;
          return (
            <g key={`${l}-${i}`}>
              {l < 2 && [0, 1, 2, 3].slice(0, l === 1 ? 1 : 4).map((j) => (
                <line key={j} x1={cx} y1={cy} x2={40 + (l + 1) * 56} y2={l === 1 ? 80 : 32 + j * 32} stroke="var(--line-strong)" strokeWidth="1" />
              ))}
              <circle cx={cx} cy={cy} r={l === 2 ? 7 : 5} fill={l === 2 ? 'var(--accent)' : 'var(--bg-elev)'} stroke={l === 2 ? 'none' : 'var(--muted)'} strokeWidth="1.2" />
            </g>
          );
        }),
      )}
      {bars.map((v, i) => {
        const y = 26 + i * 30;
        return (
          <g key={i}>
            <text x="190" y={y + 9} className="font-mono" fontSize="9" fill="var(--faint)">{labels[i]}</text>
            <rect x="250" y={y} width="130" height="10" rx="2" fill="var(--surface-hover)" />
            <rect x="250" y={y} width={130 * v} height="10" rx="2" fill={i === 2 ? 'var(--accent)' : 'var(--muted)'} opacity={i === 2 ? 1 : 0.45} />
          </g>
        );
      })}
    </svg>
  );
}

function Scatter() {
  const r = rng(42);
  const pts = Array.from({ length: 46 }, () => {
    const t = r();
    return { x: 24 + t * (W - 48), y: H - 20 - t * (H - 44) + (r() - 0.5) * 34 };
  });
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full" aria-hidden="true">
      <line x1="24" y1={H - 20} x2={W - 24} y2="24" stroke="var(--accent)" strokeWidth="1.5" strokeDasharray="5 4" />
      {pts.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="3" fill="var(--accent-2)" opacity={0.35 + (i % 5) * 0.12} />
      ))}
      <text x="24" y="18" className="font-mono" fontSize="9" fill="var(--faint)">predicted vs actual · R² ≈ 0.70</text>
    </svg>
  );
}

export default function ProjectViz({ kind }: { kind: Viz }) {
  return kind === 'forecast' ? <Forecast /> : kind === 'classifier' ? <Classifier /> : <Scatter />;
}
