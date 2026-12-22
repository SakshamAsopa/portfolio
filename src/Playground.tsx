import { useEffect, useMemo, useRef, useState } from 'react';
import { Info, Lightbulb, TrendingUp, Users } from 'lucide-react';

/* ═══════════════════════════════════════════════════════════════
   Model playground — illustrative demos on synthetic data.
   They show how the work is used, not real client numbers.
═══════════════════════════════════════════════════════════════ */

const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');
const inrShort = (n: number) => {
  if (Math.abs(n) >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`;
  if (Math.abs(n) >= 1e5) return `₹${(n / 1e5).toFixed(1)} L`;
  return inr(n);
};

function rng(seed: number) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}

function Segmented<T extends string | number>({ label, value, options, onChange }: {
  label: string; value: T; options: { v: T; l: string }[]; onChange: (v: T) => void;
}) {
  return (
    <div>
      <p className="text-xs text-muted mb-2">{label}</p>
      <div role="radiogroup" aria-label={label} className="flex p-1 rounded-lg border border-line bg-bg-sunk">
        {options.map((o) => (
          <button
            key={String(o.v)}
            type="button"
            role="radio"
            aria-checked={value === o.v}
            onClick={() => onChange(o.v)}
            className={`flex-1 h-8 rounded-md text-[13px] transition-colors ${value === o.v ? 'bg-bg-elev text-fg border border-line-strong shadow-sm' : 'text-muted hover:text-fg border border-transparent'}`}
          >
            {o.l}
          </button>
        ))}
      </div>
    </div>
  );
}

function Slider({ id, label, value, min, max, step = 1, onChange, fmt }: {
  id: string; label: string; value: number; min: number; max: number; step?: number; onChange: (n: number) => void; fmt: (n: number) => string;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div>
      <div className="flex items-baseline justify-between mb-2">
        <label htmlFor={id} className="text-xs text-muted">{label}</label>
        <span className="font-mono text-sm text-fg">{fmt(value)}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="range w-full"
        style={{ '--pct': `${pct}%` } as React.CSSProperties}
      />
    </div>
  );
}

/* ─── Forecast demo ─────────────────────────────────────────── */

const HIST = 24;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function monthLabel(offset: number) {
  // offset 0 = most recent full month
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() - 1 + offset, 1);
  return `${MONTHS[d.getMonth()]} '${String(d.getFullYear()).slice(2)}`;
}

const VOL = { calm: 0.018, normal: 0.032, volatile: 0.055 } as const;
type Vol = keyof typeof VOL;

function ForecastDemo() {
  const [h, setH] = useState(6);
  const [vol, setVol] = useState<Vol>('normal');
  const [conf, setConf] = useState<80 | 95>(80);
  const [tonnes, setTonnes] = useState(500);
  const [hover, setHover] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [boxW, setBoxW] = useState(640);

  // Draw in real pixels so labels stay readable on phones
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBoxW(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const base = (t: number) => 41000 * (1 + 0.0045 * t) + 2400 * Math.sin((2 * Math.PI * (t + 2)) / 12);

  const history = useMemo(() => {
    const r = rng(11);
    return Array.from({ length: HIST }, (_, t) => base(t) + (r() - 0.5) * 1800);
  }, []);

  const z = conf === 80 ? 1.2816 : 1.96;
  const fc = useMemo(() => Array.from({ length: h }, (_, k) => {
    const t = HIST + k;
    const mean = base(t);
    const sd = mean * VOL[vol] * Math.sqrt(k + 1);
    return { mean, lo: mean - z * sd, hi: mean + z * sd };
  }), [h, vol, z]);

  const last = history[HIST - 1];
  const end = fc[fc.length - 1];
  const change = (end.mean - last) / last;
  const spread = (end.hi - end.lo) / end.mean;
  const budget = fc.reduce((a, p) => ({ mean: a.mean + p.mean * tonnes, lo: a.lo + p.lo * tonnes, hi: a.hi + p.hi * tonnes }), { mean: 0, lo: 0, hi: 0 });

  // chart geometry
  const narrow = boxW < 480;
  const W = boxW, H = narrow ? 220 : 270, PL = 8, PR = 8, PT = 18, PB = 28;
  const N = HIST + 12; // fixed x-scale so the chart doesn't jump
  const all = [...history, ...fc.map((p) => p.hi), ...fc.map((p) => p.lo)];
  const yMin = Math.min(...all) * 0.97, yMax = Math.max(...all) * 1.02;
  const x = (i: number) => PL + (i / (N - 1)) * (W - PL - PR);
  const y = (v: number) => PT + (1 - (v - yMin) / (yMax - yMin)) * (H - PT - PB);

  const histPath = history.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const fcPath = [`M${x(HIST - 1)},${y(last)}`, ...fc.map((p, k) => `L${x(HIST + k).toFixed(1)},${y(p.mean).toFixed(1)}`)].join(' ');
  const band = [
    `${x(HIST - 1)},${y(last)}`,
    ...fc.map((p, k) => `${x(HIST + k).toFixed(1)},${y(p.hi).toFixed(1)}`),
    ...fc.map((p, k) => `${x(HIST + k).toFixed(1)},${y(p.lo).toFixed(1)}`).reverse(),
  ].join(' ');

  const onMove = (e: React.PointerEvent) => {
    const r = svgRef.current!.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.round(((px - PL) / (W - PL - PR)) * (N - 1));
    setHover(i >= 0 && i < HIST + h ? i : null);
  };

  const hv = hover === null ? null : hover < HIST
    ? { label: monthLabel(hover - HIST + 1), value: history[hover], lo: null as number | null, hi: null as number | null, x: x(hover), y: y(history[hover]) }
    : { label: monthLabel(hover - HIST + 1), value: fc[hover - HIST].mean, lo: fc[hover - HIST].lo, hi: fc[hover - HIST].hi, x: x(hover), y: y(fc[hover - HIST].mean) };

  let takeaway: string;
  if (spread > 0.3) takeaway = `The range is wide (±${Math.round((spread / 2) * 100)}%). A cautious plan would stagger purchases or hedge part of the volume rather than commit everything at one price.`;
  else if (change > 0.03) takeaway = `Prices are expected to rise about ${Math.round(change * 100)}% over ${h} months. Locking in part of the volume earlier could lower total cost.`;
  else if (change < -0.03) takeaway = `Prices are expected to fall about ${Math.round(-change * 100)}% over ${h} months. Delaying non-urgent purchases could lower total cost.`;
  else takeaway = `Prices look broadly stable over ${h} months, so timing matters less than volume. Budget near the expected figure with the range as a buffer.`;

  return (
    <div className="grid lg:grid-cols-[1fr_300px] gap-6">
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
          <p className="text-sm text-fg font-medium">Commodity price, ₹ per tonne</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-faint">
            <span className="flex items-center gap-1.5"><span className="w-3 h-px bg-fg/60" /> actual</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-0 border-t-2 border-dashed border-accent" /> forecast</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-2.5 rounded-sm bg-accent/20" /> {conf}% range</span>
          </div>
        </div>
        <div className="relative rounded-xl border border-line bg-bg-sunk/60 overflow-hidden">
          <div ref={boxRef} className="w-full">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${W} ${H}`}
            width={W}
            height={H}
            className="block w-full h-auto touch-pan-y select-none"
            onPointerMove={onMove}
            onPointerDown={onMove}
            onPointerLeave={() => setHover(null)}
            role="img"
            aria-label={`Illustrative forecast: price expected to move from ${inr(last)} to ${inr(end.mean)} per tonne over ${h} months, ${conf}% range ${inr(end.lo)} to ${inr(end.hi)}.`}
          >
            {[0, 0.25, 0.5, 0.75, 1].map((f) => {
              const v = yMin + f * (yMax - yMin);
              return (
                <g key={f}>
                  <line x1={PL} x2={W - PR} y1={y(v)} y2={y(v)} stroke="var(--line)" />
                  {f > 0 && f < 1 && <text x={PL + 2} y={y(v) - 4} fontSize="11" className="font-mono" fill="var(--faint)">{Math.round(v / 1000)}k</text>}
                </g>
              );
            })}
            {(narrow ? [0, 12, 24] : [0, 6, 12, 18, 24, 30]).map((i) => (
              <text key={i} x={x(i)} y={H - 8} fontSize="11" className="font-mono" fill="var(--faint)" textAnchor={i === 0 ? 'start' : 'middle'}>{monthLabel(i - HIST + 1)}</text>
            ))}
            <rect x={x(HIST - 1)} y={PT} width={x(N - 1) - x(HIST - 1)} height={H - PT - PB} fill="var(--surface)" />
            <line x1={x(HIST - 1)} x2={x(HIST - 1)} y1={PT} y2={H - PB} stroke="var(--line-strong)" strokeDasharray="3 3" />
            <text x={x(HIST - 1) + 6} y={PT + 10} fontSize="11" className="font-mono" fill="var(--faint)">today</text>
            <polygon points={band} fill="var(--accent)" opacity="0.16" style={{ transition: 'all .3s' }} />
            <path d={histPath} fill="none" stroke="var(--fg)" strokeOpacity="0.6" strokeWidth="1.6" />
            <path d={fcPath} fill="none" stroke="var(--accent)" strokeWidth="2.2" strokeDasharray="5 4" />
            <circle cx={x(HIST - 1 + h)} cy={y(end.mean)} r="4" fill="var(--accent)" />
            {hv && (
              <g pointerEvents="none">
                <line x1={hv.x} x2={hv.x} y1={PT} y2={H - PB} stroke="var(--faint)" strokeWidth="1" />
                <circle cx={hv.x} cy={hv.y} r="4" fill="var(--bg-elev)" stroke={hover! < HIST ? 'var(--fg)' : 'var(--accent)'} strokeWidth="2" />
              </g>
            )}
          </svg>
          </div>
          {hv && (
            <div
              className="pointer-events-none absolute top-3 rounded-lg border border-line-strong bg-bg-elev px-3 py-2 shadow-xl text-xs"
              style={{ left: `${(hv.x / W) * 100}%`, transform: `translateX(${hv.x / W > 0.6 ? 'calc(-100% - 12px)' : '12px'})` }}
            >
              <p className="font-mono text-faint">{hv.label} · {hv.lo === null ? 'actual' : 'forecast'}</p>
              <p className="mt-0.5 font-mono text-sm text-fg">{inr(hv.value)}</p>
              {hv.lo !== null && <p className="font-mono text-faint">{inr(hv.lo)} – {inr(hv.hi!)}</p>}
            </div>
          )}
        </div>

        <div className="mt-4 grid sm:grid-cols-3 gap-3">
          <div className="rounded-xl border border-line p-4">
            <p className="text-xs text-muted">Expected in {h} months</p>
            <p className="mt-1 font-mono text-lg text-fg">{inr(end.mean)}</p>
            <p className={`mt-0.5 font-mono text-xs ${change >= 0 ? 'text-warn' : 'text-accent'}`}>{change >= 0 ? '▲' : '▼'} {Math.abs(change * 100).toFixed(1)}% vs today</p>
          </div>
          <div className="rounded-xl border border-line p-4">
            <p className="text-xs text-muted">Likely range ({conf}% confidence)</p>
            <p className="mt-1 font-mono text-lg text-fg">{inrShort(end.lo)} – {inrShort(end.hi)}</p>
            <p className="mt-0.5 font-mono text-xs text-faint">width ±{Math.round((spread / 2) * 100)}%</p>
          </div>
          <div className="rounded-xl border border-line p-4">
            <p className="text-xs text-muted">Budget for {tonnes.toLocaleString('en-IN')} t/month</p>
            <p className="mt-1 font-mono text-lg text-fg">{inrShort(budget.mean)}</p>
            <p className="mt-0.5 font-mono text-xs text-faint">{inrShort(budget.lo)} – {inrShort(budget.hi)}</p>
          </div>
        </div>
      </div>

      <div className="space-y-5">
        <Slider id="fc-h" label="Forecast horizon" value={h} min={1} max={12} onChange={setH} fmt={(n) => `${n} month${n > 1 ? 's' : ''}`} />
        <Segmented<Vol> label="Market conditions" value={vol} onChange={setVol} options={[{ v: 'calm', l: 'Calm' }, { v: 'normal', l: 'Normal' }, { v: 'volatile', l: 'Volatile' }]} />
        <Segmented<80 | 95> label="How sure do you need to be?" value={conf} onChange={setConf} options={[{ v: 80, l: '80%' }, { v: 95, l: '95%' }]} />
        <Slider id="fc-t" label="Monthly purchase volume" value={tonnes} min={50} max={5000} step={50} onChange={setTonnes} fmt={(n) => `${n.toLocaleString('en-IN')} t`} />

        <div className="rounded-xl border border-accent/30 bg-accent/[0.06] p-4">
          <p className="flex items-center gap-2 text-xs font-medium text-accent"><Lightbulb size={14} /> What this means</p>
          <p className="mt-2 text-[13px] leading-relaxed text-fg/90" aria-live="polite">{takeaway}</p>
        </div>
      </div>
    </div>
  );
}

/* ─── Churn demo ────────────────────────────────────────────── */

const PRODUCT_W = [0, 0.15, -1.0, 1.7, 2.8]; // index = number of products

function ChurnDemo() {
  const [age, setAge] = useState(42);
  const [tenure, setTenure] = useState(3);
  const [products, setProducts] = useState(1);
  const [active, setActive] = useState(false);
  const [complaint, setComplaint] = useState(false);

  const parts = [
    { label: 'Age', w: 0.065 * (age - 38) },
    { label: 'Products held', w: PRODUCT_W[products] },
    { label: 'Activity', w: active ? -0.85 : 0.45 },
    { label: 'Tenure', w: -0.06 * (tenure - 5) },
    { label: 'Recent complaint', w: complaint ? 1.3 : -0.1 },
  ];
  const zsum = -1.55 + parts.reduce((a, p) => a + p.w, 0);
  const p = 1 / (1 + Math.exp(-zsum));
  const pct = Math.round(p * 100);
  const level = p >= 0.5 ? { t: 'High', c: 'text-danger', b: 'bg-danger' } : p >= 0.25 ? { t: 'Medium', c: 'text-warn', b: 'bg-warn' } : { t: 'Low', c: 'text-accent', b: 'bg-accent' };
  const drivers = [...parts].sort((a, b) => Math.abs(b.w) - Math.abs(a.w)).slice(0, 3);

  const action = p >= 0.5
    ? 'Prioritise this customer: a personal call or tailored offer is likely worth the cost.'
    : p >= 0.25
      ? 'Worth watching: include in the next targeted retention campaign.'
      : 'Low risk: no special action needed. Spend retention budget elsewhere.';

  // gauge
  const R = 70, C = Math.PI * R;

  return (
    <div className="grid lg:grid-cols-[300px_1fr] gap-6">
      <div className="space-y-5">
        <Slider id="ch-age" label="Customer age" value={age} min={18} max={80} onChange={setAge} fmt={(n) => `${n} yrs`} />
        <Slider id="ch-ten" label="Years as a customer" value={tenure} min={0} max={10} onChange={setTenure} fmt={(n) => `${n} yr${n === 1 ? '' : 's'}`} />
        <Segmented<number> label="Products held" value={products} onChange={setProducts} options={[1, 2, 3, 4].map((n) => ({ v: n, l: String(n) }))} />
        <Segmented<string> label="Uses the account actively?" value={active ? 'y' : 'n'} onChange={(v) => setActive(v === 'y')} options={[{ v: 'y', l: 'Yes' }, { v: 'n', l: 'No' }]} />
        <Segmented<string> label="Complaint in last 6 months?" value={complaint ? 'y' : 'n'} onChange={(v) => setComplaint(v === 'y')} options={[{ v: 'y', l: 'Yes' }, { v: 'n', l: 'No' }]} />
      </div>

      <div className="grid sm:grid-cols-[220px_1fr] gap-6 items-start">
        <div className="rounded-xl border border-line bg-bg-sunk/60 p-5 text-center">
          <svg viewBox="0 0 180 110" className="w-full max-w-[200px] mx-auto" role="img" aria-label={`Churn risk ${pct} percent, ${level.t}`}>
            <path d={`M20,95 A${R},${R} 0 0 1 160,95`} fill="none" stroke="var(--line-strong)" strokeWidth="12" strokeLinecap="round" />
            <path d={`M20,95 A${R},${R} 0 0 1 160,95`} fill="none" stroke="currentColor" className={level.c} strokeWidth="12" strokeLinecap="round" strokeDasharray={`${C * p} ${C}`} style={{ transition: 'stroke-dasharray .4s ease' }} />
            <text x="90" y="88" textAnchor="middle" fontSize="30" fontWeight="600" fill="var(--fg)">{pct}%</text>
          </svg>
          <p className="mt-1 text-xs text-muted">chance of leaving in the next year</p>
          <p className={`mt-3 inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-xs font-medium ${level.c}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${level.b}`} /> {level.t} risk
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <p className="text-xs text-muted mb-3">Biggest factors for this customer</p>
            <ul className="space-y-2.5">
              {drivers.map((d) => {
                const up = d.w > 0;
                const width = Math.min(100, Math.abs(d.w) * 35);
                return (
                  <li key={d.label} className="grid grid-cols-[110px_1fr_auto] items-center gap-3 text-[13px]">
                    <span className="text-fg truncate">{d.label}</span>
                    <span className="h-2 rounded-full bg-surface-hover overflow-hidden">
                      <span className={`block h-full rounded-full ${up ? 'bg-danger/80' : 'bg-accent'}`} style={{ width: `${width}%`, transition: 'width .3s' }} />
                    </span>
                    <span className={`font-mono text-xs ${up ? 'text-danger' : 'text-accent'}`}>{up ? 'raises' : 'lowers'}</span>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="rounded-xl border border-accent/30 bg-accent/[0.06] p-4">
            <p className="flex items-center gap-2 text-xs font-medium text-accent"><Lightbulb size={14} /> Suggested action</p>
            <p className="mt-2 text-[13px] leading-relaxed text-fg/90" aria-live="polite">{action}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Section ───────────────────────────────────────────────── */

export default function Playground() {
  const [tab, setTab] = useState<'forecast' | 'churn'>('forecast');
  const tabs = [
    { id: 'forecast' as const, label: 'Price forecast', who: 'For finance & procurement', icon: TrendingUp },
    { id: 'churn' as const, label: 'Churn risk', who: 'For sales & retention', icon: Users },
  ];
  return (
    <div className="reveal card overflow-hidden">
      <div role="tablist" aria-label="Demos" className="grid grid-cols-2 border-b border-line">
        {tabs.map((t, i) => {
          const on = tab === t.id;
          return (
            <button
              key={t.id}
              id={`tab-${t.id}`}
              role="tab"
              type="button"
              aria-selected={on}
              aria-controls={`panel-${t.id}`}
              onClick={() => setTab(t.id)}
              className={`relative flex items-center gap-3 px-3 sm:px-6 py-3.5 sm:py-4 text-left transition-colors ${i ? 'border-l border-line' : ''} ${on ? 'bg-bg-elev' : 'bg-surface hover:bg-surface-hover'}`}
            >
              <span className={`hidden sm:grid w-9 h-9 rounded-lg place-items-center border ${on ? 'border-accent/40 text-accent bg-accent/10' : 'border-line text-muted'}`}><t.icon size={17} strokeWidth={1.75} /></span>
              <span>
                <span className={`block text-sm font-medium ${on ? 'text-fg' : 'text-muted'}`}>{t.label}</span>
                <span className="hidden sm:block font-mono text-[11px] text-faint">{t.who}</span>
              </span>
              {on && <span className="absolute left-0 right-0 bottom-0 h-0.5 bg-accent" aria-hidden="true" />}
            </button>
          );
        })}
      </div>

      <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} className="p-4 sm:p-7">
        {tab === 'forecast' ? <ForecastDemo /> : <ChurnDemo />}
      </div>

      <p className="flex items-start gap-2 px-5 sm:px-7 py-3 border-t border-line bg-surface text-xs text-faint">
        <Info size={13} className="mt-0.5 shrink-0" />
        Illustrative demos on synthetic data, simplified from my forecasting and churn projects. They show how the models are used; they are not client data or the production models.
      </p>
    </div>
  );
}
