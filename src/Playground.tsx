import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { Lightbulb } from 'lucide-react';
import { useTheme } from './useTheme';
import { withTransition } from './lib';
import { isStill } from './fx/motion';
import { viridis } from './fx/viridis';
import { rng } from './fx/posterior';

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

/** Glides a list of numbers to new values, so charts move instead of jumping */
function useGlide(target: number[], ms = 480) {
  const [now, setNow] = useState(target);
  const at = useRef(target);
  const key = target.join();
  useEffect(() => {
    const to = key.split(',').map(Number);
    const from = at.current;
    const still = isStill();
    const start = performance.now();
    let raf = requestAnimationFrame(function step(t) {
      const k = still ? 1 : Math.min(1, Math.max(0, (t - start) / ms));
      const e = 1 - Math.pow(1 - k, 3);
      at.current = to.map((v, i) => from[i] + (v - from[i]) * e);
      setNow(at.current);
      if (k < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [key, ms]);
  return now;
}

/* ─── Controls ──────────────────────────────────────────────── */

function Segmented<T extends string | number>({ label, value, options, onChange }: {
  label: string; value: T; options: { v: T; l: string }[]; onChange: (v: T) => void;
}) {
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const i = (options.findIndex((o) => o.v === value) + step + options.length) % options.length;
    onChange(options[i].v);
    (e.currentTarget.children[i] as HTMLElement).focus();
  };
  return (
    <div>
      <p className="mb-2 text-small text-muted">{label}</p>
      <div role="radiogroup" aria-label={label} onKeyDown={onKey} className="seg w-full [&>button]:flex-1 [&>button]:px-1">
        {options.map((o) => (
          <button key={String(o.v)} type="button" role="radio" aria-checked={value === o.v} tabIndex={value === o.v ? 0 : -1} onClick={() => onChange(o.v)}>{o.l}</button>
        ))}
      </div>
    </div>
  );
}

function Slider({ id, label, value, min, max, step = 1, onChange, fmt }: {
  id: string; label: string; value: number; min: number; max: number; step?: number; onChange: (n: number) => void; fmt: (n: number) => string;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="text-small text-muted">{label}</label>
        <span className="text-base font-semibold text-fg">{fmt(value)}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={fmt(value)}
        onChange={(e) => onChange(Number(e.target.value))}
        className="range w-full"
        style={{ '--pct': `${((value - min) / (max - min)) * 100}%` } as CSSProperties}
      />
    </div>
  );
}

function Takeaway({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-[16px] bg-surface-hover p-5">
      <p className="flex items-center gap-2 text-small font-semibold text-fg"><Lightbulb size={17} className="text-hot" /> {title}</p>
      <p className="mt-2 text-small sm:text-base leading-relaxed text-muted" aria-live="polite">{children}</p>
    </div>
  );
}

/* ─── Forecast demo ─────────────────────────────────────────── */

const HIST = 24;
const AHEAD = 12;
const N = HIST + AHEAD;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function monthLabel(offset: number) {
  // offset 0 = most recent full month
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() - 1 + offset, 1);
  return `${MONTHS[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`;
}

const VOL = { calm: 0.018, normal: 0.032, volatile: 0.055 } as const;
type Vol = keyof typeof VOL;

const base = (t: number) => 41000 * (1 + 0.0045 * t) + 2400 * Math.sin((2 * Math.PI * (t + 2)) / 12);
const HISTORY = (() => { const r = rng(11); return Array.from({ length: HIST }, (_, t) => base(t) + (r() - 0.5) * 1800); })();
const LAST = HISTORY[HIST - 1];
const Z = { 80: 1.2816, 95: 1.96 } as const;
/** Nested bands, widest first, as fractions of the chosen range */
const BANDS = [1, 0.82, 0.64, 0.46, 0.28, 0.12];

function ForecastDemo() {
  const { isDark } = useTheme();
  const [h, setH] = useState(6);
  const [vol, setVol] = useState<Vol>('normal');
  const [conf, setConf] = useState<80 | 95>(80);
  const [tonnes, setTonnes] = useState(500);
  const [hover, setHover] = useState<number | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(640);

  // Draw in real pixels so labels stay readable on phones
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(270, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const half = (k: number, v: number = VOL[vol], z: number = Z[conf]) => base(HIST - 1 + k) * v * Math.sqrt(k) * z;
  const fc = useMemo(() => Array.from({ length: h }, (_, i) => {
    const k = i + 1, mean = base(HIST - 1 + k), w = base(HIST - 1 + k) * VOL[vol] * Math.sqrt(k) * Z[conf];
    return { mean, lo: mean - w, hi: mean + w };
  }), [h, vol, conf]);

  const end = fc[h - 1];
  const change = (end.mean - LAST) / LAST;
  const spread = (end.hi - end.lo) / end.mean;
  const budget = fc.reduce((a, p) => ({ mean: a.mean + p.mean * tonnes, lo: a.lo + p.lo * tonnes, hi: a.hi + p.hi * tonnes }), { mean: 0, lo: 0, hi: 0 });

  /** 0 = edge of the range, 1 = most likely */
  const bandColour = (v: number) => (isDark ? viridis(0.18 + 0.82 * v) : viridis(0.62 - 0.5 * v));

  // Chart geometry; the axis leaves room for the widest range at this horizon
  const narrow = W < 480;
  const H = narrow ? 230 : 320, PL = narrow ? 36 : 44, PR = 10, PT = 20, PB = 32;
  const [gh, gv, gz, yMin, yMax] = useGlide([
    h, VOL[vol], Z[conf],
    Math.min(...HISTORY, ...fc.map((p) => p.lo)) * 0.98,
    Math.max(...HISTORY, ...fc.map((p) => p.hi)) * 1.02,
  ]);
  const x = (i: number) => PL + (i / (N - 1)) * (W - PL - PR);
  const y = (v: number) => PT + (1 - (v - yMin) / (yMax - yMin)) * (H - PT - PB);
  // Steps along the (gliding) horizon, starting at the last known price
  const steps = Array.from({ length: 25 }, (_, i) => (i / 24) * gh);
  const mean = (k: number) => { const w = Math.min(1, k); return LAST * (1 - w) + base(HIST - 1 + k) * w; };
  const xy = (k: number, off: number) => `${x(HIST - 1 + k).toFixed(1)},${y(mean(k) + off * half(k, gv, gz)).toFixed(1)}`;
  const band = (f: number) => [...steps.map((k) => xy(k, f)), ...steps.map((k) => xy(k, -f)).reverse()].join(' ');
  const histPath = HISTORY.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const ticks = [40, 45, 50, 55, 60, 65, 35, 30, 25].map((v) => v * 1000).filter((v) => v > yMin && v < yMax && y(v) > PT + 4);

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.round((((e.clientX - r.left) - PL) / (W - PL - PR)) * (N - 1));
    setHover(i >= 0 && i < HIST + h ? i : null);
  };
  const hv = hover === null || hover >= HIST + h ? null : hover < HIST
    ? { value: HISTORY[hover], range: null, x: x(hover) }
    : { value: fc[hover - HIST].mean, range: fc[hover - HIST], x: x(hover) };

  const months = `${h} month${h > 1 ? 's' : ''}`;
  let takeaway: string;
  if (spread > 0.3) takeaway = `The range is wide (±${Math.round((spread / 2) * 100)}%). A cautious plan would stagger purchases or hedge part of the volume instead of committing everything at one price.`;
  else if (change > 0.03) takeaway = `Prices are expected to rise about ${Math.round(change * 100)}% over ${months}. Locking in part of the volume earlier could lower the total cost.`;
  else if (change < -0.03) takeaway = `Prices are expected to fall about ${Math.round(-change * 100)}% over ${months}. Delaying non-urgent purchases could lower the total cost.`;
  else takeaway = `Prices look broadly stable over ${months}, so timing matters less than volume. Budget near the expected figure and keep the range as a buffer.`;

  return (
    <div className="grid lg:grid-cols-[1fr_19rem] gap-x-10 gap-y-7">
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 mb-4">
          <p className="text-body font-semibold text-fg">Commodity price, ₹ per tonne</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-cap text-muted">
            <span className="flex items-center gap-1.5"><span className="w-4 h-0.5 bg-fg" /> Actual</span>
            <span className="flex items-center gap-1.5"><span className="w-4 h-0 border-t-2 border-dashed border-fg" /> Forecast</span>
            <span className="flex items-center gap-1.5"><span className="w-4 h-2.5 rounded-sm" style={{ background: `linear-gradient(to right, ${[0, 0.5, 1].map((v) => bandColour(v)).join()})` }} /> {conf}% range</span>
          </div>
        </div>
        <div ref={boxRef} className="relative">
          <svg
            width={W}
            height={H}
            viewBox={`0 0 ${W} ${H}`}
            className="block w-full h-auto touch-pan-y select-none"
            onPointerMove={onMove}
            onPointerDown={onMove}
            onPointerLeave={() => setHover(null)}
            role="img"
            aria-label={`Illustrative forecast: price expected to move from ${inr(LAST)} to ${inr(end.mean)} per tonne over ${months}, ${conf}% range ${inr(end.lo)} to ${inr(end.hi)}.`}
          >
            {ticks.map((v) => (
              <g key={v}>
                <line x1={PL} x2={W - PR} y1={y(v)} y2={y(v)} stroke="var(--line)" />
                <text x={0} y={y(v) + 4} fontSize="13" fill="var(--faint)">{v / 1000}k</text>
              </g>
            ))}
            <line x1={PL} x2={W - PR} y1={H - PB} y2={H - PB} stroke="var(--line-strong)" />
            {(narrow ? [0, 12] : [0, 6, 12, 18, 30]).map((i) => (
              <text key={i} x={x(i)} y={H - 9} fontSize="13" fill="var(--faint)" textAnchor={i === 0 ? 'start' : 'middle'}>{monthLabel(i - HIST + 1)}</text>
            ))}
            {BANDS.map((f, i) => {
              const v = 1 - f;
              return <polygon key={f} points={band(f)} fill={bandColour(v)} opacity={isDark ? 0.2 + i * 0.075 : 0.16 + i * 0.05} />;
            })}
            <line x1={x(HIST - 1)} x2={x(HIST - 1)} y1={PT} y2={H - PB} stroke="var(--hot)" strokeOpacity="0.6" />
            <text x={x(HIST - 1)} y={H - 9} fontSize="13" fontWeight="600" fill="var(--hot)" textAnchor="middle">Now</text>
            <path d={histPath} fill="none" stroke="var(--fg)" strokeWidth="2" strokeLinejoin="round" />
            <path d={`M${steps.map((k) => xy(k, 0)).join('L')}`} fill="none" stroke="var(--fg)" strokeWidth="2" strokeDasharray="5 5" />
            <circle cx={x(HIST - 1)} cy={y(LAST)} r="5" fill="var(--hot)" stroke="var(--bg-elev)" strokeWidth="2" />
            {hv && (
              <g pointerEvents="none">
                <line x1={hv.x} x2={hv.x} y1={PT} y2={H - PB} stroke="var(--fg)" strokeOpacity="0.5" />
                {hv.range && [hv.range.hi, hv.range.lo].map((v) => <circle key={v} cx={hv.x} cy={y(v)} r="3" fill="var(--fg)" />)}
                <circle cx={hv.x} cy={y(hv.value)} r="5" fill="var(--bg-elev)" stroke="var(--fg)" strokeWidth="2" />
              </g>
            )}
          </svg>
          {hv && (
            <div
              className="pointer-events-none absolute top-1 rounded-[12px] bg-fg px-3.5 py-2.5 text-cap leading-snug text-bg shadow-xl whitespace-nowrap"
              style={{ left: hv.x, transform: `translateX(${hv.x / W > 0.55 ? 'calc(-100% - 12px)' : '12px'})` }}
            >
              <p className="opacity-75">{monthLabel(hover! - HIST + 1)}, {hv.range ? 'forecast' : 'actual'}</p>
              <p className="text-base font-semibold">{inr(hv.value)}</p>
              {hv.range && <p className="opacity-75">{inr(hv.range.lo)} to {inr(hv.range.hi)}</p>}
            </div>
          )}
        </div>
      </div>

      <div className="space-y-5 lg:row-span-2">
        <Slider id="fc-h" label="How far ahead" value={h} min={1} max={AHEAD} onChange={setH} fmt={(n) => `${n} month${n > 1 ? 's' : ''}`} />
        <Slider id="fc-t" label="Monthly purchase volume" value={tonnes} min={50} max={5000} step={50} onChange={setTonnes} fmt={(n) => `${n.toLocaleString('en-IN')} t`} />
        <Segmented<Vol> label="Market conditions" value={vol} onChange={setVol} options={[{ v: 'calm', l: 'Calm' }, { v: 'normal', l: 'Normal' }, { v: 'volatile', l: 'Volatile' }]} />
        <Segmented<80 | 95> label="How sure do you need to be?" value={conf} onChange={setConf} options={[{ v: 80, l: '80% sure' }, { v: 95, l: '95% sure' }]} />
        <div className="hidden lg:block pt-2"><Takeaway title="What this means">{takeaway}</Takeaway></div>
      </div>

      <div>
        <dl className="grid sm:grid-cols-3 gap-x-8 border-t border-line">
          {[
            { k: `Expected in ${months}`, v: inr(end.mean), n: `${change >= 0 ? 'Up' : 'Down'} ${Math.abs(change * 100).toFixed(1)}% on today` },
            { k: `Likely range, ${conf}% sure`, v: `${Math.round(end.lo / 100) / 10}k to ${Math.round(end.hi / 100) / 10}k`, n: `Give or take ${Math.round((spread / 2) * 100)}%` },
            { k: `Budget for ${tonnes.toLocaleString('en-IN')} t a month`, v: inrShort(budget.mean), n: `${inrShort(budget.lo)} to ${inrShort(budget.hi)}` },
          ].map((s) => (
            <div key={s.k} className="py-4 max-sm:border-b border-line max-sm:grid max-sm:grid-cols-[1fr_auto] max-sm:items-baseline gap-x-4">
              <dt className="text-small text-muted">{s.k}</dt>
              <dd className="sm:mt-2 max-sm:text-right"><span className="num text-[1.2rem] sm:text-[1.4rem] text-fg">{s.v}</span><span className="block mt-1.5 text-cap text-faint">{s.n}</span></dd>
            </div>
          ))}
        </dl>
        <div className="mt-5 lg:hidden"><Takeaway title="What this means">{takeaway}</Takeaway></div>
      </div>
    </div>
  );
}

/* ─── Churn demo ────────────────────────────────────────────── */

const PRODUCT_W = [0, 0.15, -1.0, 1.7, 2.8]; // index = number of products
/** A fixed shuffle, so rising risk lights dots across the whole square */
const ORDER = (() => {
  const r = rng(77);
  const a = Array.from({ length: 100 }, (_, i) => i);
  for (let i = 99; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  const rank = Array<number>(100);
  a.forEach((dot, i) => { rank[dot] = i; });
  return rank;
})();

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
    { label: 'Years with you', w: -0.06 * (tenure - 5) },
    { label: 'Complaint', w: complaint ? 1.3 : -0.1 },
  ];
  const p = 1 / (1 + Math.exp(1.55 - parts.reduce((a, q) => a + q.w, 0)));
  const pct = Math.round(p * 100);
  const scale = Math.max(1.4, ...parts.map((q) => Math.abs(q.w))); // bars are relative to the strongest factor
  const [shown] = useGlide([pct], 380);
  const level = p >= 0.5 ? { t: 'High risk', c: 'text-danger' } : p >= 0.25 ? { t: 'Medium risk', c: 'text-warn' } : { t: 'Low risk', c: 'text-accent' };

  const action = p >= 0.5
    ? 'Prioritise this customer: a personal call or a tailored offer is likely worth the cost.'
    : p >= 0.25
      ? 'Worth watching: include them in the next targeted retention campaign.'
      : 'No special action needed. Spend the retention budget elsewhere.';

  return (
    <div className="grid lg:grid-cols-[1fr_19rem] gap-x-10 gap-y-7">
      <div className="grid grid-cols-[9.5rem_1fr] sm:grid-cols-[17rem_1fr] gap-x-5 sm:gap-x-10 items-center">
        <div className="grid grid-cols-10 gap-[3px] sm:gap-1.5" role="img" aria-label={`${pct} of 100 dots lit: ${pct} in 100 customers like this one would leave`}>
          {ORDER.map((rank, i) => (
            <span
              key={i}
              className={`aspect-square rounded-full transition duration-500 ease-out-expo ${rank < pct ? 'bg-hot' : 'bg-line-strong scale-[0.72]'}`}
              style={{ transitionDelay: `${(rank % 25) * 9}ms` }}
            />
          ))}
        </div>
        <div>
          <p className="num text-[3.1rem] sm:text-7xl text-fg">{Math.round(shown)}<span className="text-[0.5em] text-muted">%</span></p>
          <p className={`mt-2 text-lg font-semibold ${level.c}`}>{level.t}</p>
          <p className="mt-1.5 text-small leading-snug text-muted max-w-[26ch]">About {pct} in 100 customers like this one would leave in the next year.</p>
        </div>
      </div>

      <div className="space-y-5 lg:row-span-2">
        <Slider id="ch-age" label="Customer age" value={age} min={18} max={80} onChange={setAge} fmt={(n) => `${n} years`} />
        <Slider id="ch-ten" label="Years as a customer" value={tenure} min={0} max={10} onChange={setTenure} fmt={(n) => `${n} year${n === 1 ? '' : 's'}`} />
        <Segmented<number> label="Products held" value={products} onChange={setProducts} options={[1, 2, 3, 4].map((n) => ({ v: n, l: String(n) }))} />
        <Segmented<string> label="Uses the account actively?" value={active ? 'y' : 'n'} onChange={(v) => setActive(v === 'y')} options={[{ v: 'y', l: 'Yes' }, { v: 'n', l: 'No' }]} />
        <Segmented<string> label="Complained in the last 6 months?" value={complaint ? 'y' : 'n'} onChange={(v) => setComplaint(v === 'y')} options={[{ v: 'y', l: 'Yes' }, { v: 'n', l: 'No' }]} />
      </div>

      <div>
        <p className="mb-4 text-body font-semibold text-fg">What is driving this score</p>
        <ul className="space-y-4 sm:space-y-3">
          {parts.map((q) => {
            const up = q.w > 0;
            const size = Math.abs(q.w) / scale;
            return (
              <li key={q.label} className="grid grid-cols-[1fr_auto] sm:grid-cols-[9rem_1fr_4rem] items-center gap-x-3 gap-y-2.5 text-small">
                <span className="text-fg">{q.label}</span>
                <span className="relative h-2.5 max-sm:order-last max-sm:col-span-2" aria-hidden="true">
                  <span className="absolute inset-y-[-4px] left-1/2 w-px bg-line-strong" />
                  <span className="absolute inset-y-0 left-1/2 w-1/2 origin-left rounded-r-full bg-danger transition-transform duration-500 ease-out-expo" style={{ transform: `scaleX(${up ? size : 0})` }} />
                  <span className="absolute inset-y-0 right-1/2 w-1/2 origin-right rounded-l-full bg-accent transition-transform duration-500 ease-out-expo" style={{ transform: `scaleX(${up ? 0 : size})` }} />
                </span>
                <span className="text-right text-muted">{Math.abs(q.w) < 0.05 ? 'neutral' : up ? 'raises' : 'lowers'}</span>
              </li>
            );
          })}
        </ul>
        <div className="mt-7"><Takeaway title="Suggested action">{action}</Takeaway></div>
      </div>
    </div>
  );
}

/* ─── Section ───────────────────────────────────────────────── */

const TABS = [
  { id: 'forecast', label: 'Price forecast', who: 'For finance and procurement' },
  { id: 'churn', label: 'Churn risk', who: 'For sales and retention' },
] as const;

export default function Playground() {
  const [tab, setState] = useState<(typeof TABS)[number]['id']>('forecast');
  const setTab = (id: typeof tab) => { if (id !== tab) withTransition('view', () => setState(id)); };
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const next = tab === 'forecast' ? 'churn' : 'forecast';
    setTab(next);
    document.getElementById(`tab-${next}`)?.focus();
  };
  return (
    <div className="reveal panel overflow-hidden">
      <div role="tablist" aria-label="Demos" onKeyDown={onKey} className="relative grid grid-cols-2 border-b border-line">
        {TABS.map((t) => (
          <button
            key={t.id}
            id={`tab-${t.id}`}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            aria-controls="demo-panel"
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => setTab(t.id)}
            className={`min-h-14 px-4 sm:px-8 py-3 sm:py-5 text-left transition-colors focus-visible:-outline-offset-4 ${tab === t.id ? 'text-fg' : 'text-muted hover:text-fg hover:bg-surface'}`}
          >
            <span className="block text-body sm:text-xl font-semibold">{t.label}</span>
            <span className="hidden sm:block mt-0.5 text-small text-faint">{t.who}</span>
          </button>
        ))}
        <span className={`absolute bottom-[-1px] left-0 w-1/2 h-0.5 bg-hot transition-transform duration-500 ease-out-expo ${tab === 'churn' ? 'translate-x-full' : ''}`} aria-hidden="true" />
      </div>

      <div id="demo-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} key={tab} className="p-5 sm:p-8">
        {tab === 'forecast' ? <ForecastDemo /> : <ChurnDemo />}
      </div>

      <p className="px-5 sm:px-8 py-4 border-t border-line text-cap leading-relaxed text-faint">
        Illustrative demos on synthetic data, simplified from my forecasting and churn projects. They show how the models are used; they are not client data or the production models.
      </p>
    </div>
  );
}
