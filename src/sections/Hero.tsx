import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { ArrowDown, Download, Mail, Pause, Play, Plus, RotateCcw } from 'lucide-react';
import { MILESTONES, PROFILE, THESIS } from '../data';
import { useView } from '../view';
import { useTheme } from '../useTheme';
import { prefersReducedMotion } from '../lib';
import { GithubIcon, LinkedinIcon } from '../ui';
import FutureField, { type DataPoint, type FieldHandle } from '../fx/FutureField';
import { historyDrop, historyPath, type FanLayout } from '../fx/fan';
import { Posterior } from '../fx/posterior';
import { setPaused, useMedia, useStill } from '../fx/motion';
import { clamp01, follow, paint } from '../fx/scroll';
import { goTo } from '../fx/travel';

const d = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties;

const MAX_POINTS = 4;
/** Where the button drops points; a click on the chart can go anywhere */
const SUGGESTED = [{ t: 0.56, y: 0.5 }, { t: 0.27, y: -0.16 }, { t: 0.8, y: 0.16 }, { t: 0.42, y: 0.3 }];

/** What the flight (0…1) does to each layer in front of the fan: opacity, then movement */
const LAYERS: [string, (f: number) => [number, string?]][] = [
  ['hero-out', (f) => [1 - f * 3.4, `translate3d(0, ${(Math.min(f, 0.3) * -90).toFixed(2)}px, 0)`]],
  ['is-top', (f) => [f * 2.4]],
  ['is-end', (f) => [(f - 0.35) * 2.2]],
  ['hero-thesis', (f) => [(f - 0.55) * 7, `scaleX(${(0.62 + 0.38 * clamp01((f - 0.5) * 4.6)).toFixed(4)})`]], // opens with the fan
];

const START = MILESTONES[0].at;
const decimalYear = () => { const n = new Date(); return n.getFullYear() + (n.getMonth() + n.getDate() / 31) / 12; };

export default function Hero() {
  const { view } = useView();
  const { isDark } = useTheme();
  const still = useStill();
  const sideways = useMedia('(width < 64rem) and (height < 34rem)');
  const flat = still || sideways; // no flight
  const wrap = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const plot = useRef<HTMLDivElement>(null);
  const field = useRef<FieldHandle>(null);
  const nextId = useRef(1);
  const [layout, setLayout] = useState<FanLayout | null>(null);
  const [roomy, setRoomy] = useState(true); // is there space for the caption above the fan?
  const [points, setPoints] = useState<DataPoint[]>([]);
  const [now] = useState(decimalYear);

  // The chart is placed relative to the free space the text leaves, so it adapts to any screen
  useEffect(() => {
    const s = stage.current, p = plot.current;
    if (!s || !p) return;
    const measure = () => {
      const a = s.getBoundingClientRect(), b = p.getBoundingClientRect();
      if (!a.width || !b.height) return;
      const wide = a.width >= 1024;
      const w = Math.round(a.width), h = Math.round(a.height);
      const nowX = Math.round(w * (wide ? 0.46 : 0.21));
      setRoomy(wide || b.height > 235);
      setLayout({
        w, h, nowX,
        nowY: Math.round(b.top - a.top + b.height * (wide ? 0.9 : 0.78)),
        len: w * 1.02 - nowX,
        rise: b.height * (wide ? 0.45 : 0.36),
        amp: b.height * (wide ? 0.195 : 0.23),
        drop: b.height * (wide ? 0.08 : 0.17),
      });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(s);
    ro.observe(p);
    return () => ro.disconnect();
  }, []);

  // Scroll drives the flight into the fan
  const ready = !!layout;
  useEffect(() => {
    const w = wrap.current, s = stage.current;
    if (!w || !s) return;
    const place = (f: number) => {
      LAYERS.forEach(([name, at]) => { for (const el of s.getElementsByClassName(name)) paint(el as HTMLElement, ...at(f)); });
      s.toggleAttribute('data-past', f > 0.3);
      field.current?.flight(clamp01((f - 0.02) / 0.66));
    };
    if (flat) { place(0); return; }
    // How far the sticky stage has travelled inside its section
    return follow(() => {
      const room = w.offsetHeight - s.offsetHeight;
      return room > 0 ? clamp01((s.getBoundingClientRect().top - w.getBoundingClientRect().top) / room) : 0;
    }, place);
  }, [flat, ready]);

  const narrower = useMemo(() => {
    const p = new Posterior(2);
    p.update(points.map((o) => ({ t: o.t, y: o.y, s: 1 })));
    return Math.round((1 - p.horizonWidth) * 100);
  }, [points]);

  const add = useCallback((t: number, y: number) => {
    setPoints((ps) => [...ps.slice(-(MAX_POINTS - 1)), { id: nextId.current++, t, y }]);
  }, []);
  const addNext = () => {
    const spot = SUGGESTED.find((s) => !points.some((p) => Math.abs(p.t - s.t) < 0.06)) ?? SUGGESTED[0];
    add(spot.t, spot.y);
  };

  const locate = (e: { clientX: number; clientY: number }) => {
    const r = stage.current?.getBoundingClientRect();
    if (!r || !layout) return null;
    const t = (e.clientX - r.left - layout.nowX) / layout.len;
    const y = (layout.nowY - (e.clientY - r.top) - layout.rise * t) / layout.amp;
    return t < 0.05 || t > 0.985 || Math.abs(y) > 2.6 ? null : { t, y };
  };
  const onMove = (e: PointerEvent) => { if (e.pointerType === 'mouse') field.current?.hover(locate(e)); };

  const at = (t: number, y: number) => layout && ({ left: layout.nowX + t * layout.len, top: layout.nowY - layout.rise * t - layout.amp * y });
  const inset = layout ? Math.max(layout.w >= 640 ? 32 : 20, (layout.w - 1240) / 2 + 32) : 0; // the text column's left edge
  const milestones = layout ? MILESTONES.map((m) => {
    const x = inset + ((layout.nowX - inset) * (m.at - START)) / (now - START);
    return { ...m, x, y: layout.nowY + historyDrop(x / layout.nowX, layout) };
  }) : [];

  const thesis = (
    <>
      <p className="display t-stage whitespace-pre text-fg">{THESIS.line}</p>
      <p className="mx-auto mt-6 max-w-[34ch] sm:max-w-[42ch] text-body sm:text-xl leading-relaxed text-fg/85">{THESIS.body}</p>
    </>
  );

  return (
    <section id="top" data-anchor ref={wrap} data-flat={flat || undefined} className="hero relative" aria-labelledby="hero-title">
      <div ref={stage} className="hero-stage flex flex-col">
        <FutureField ref={field} layout={layout} points={points} dark={isDark} className="hero-field absolute inset-0 w-full h-full" />

        {/* ── Copy ── */}
        <div className="hero-out fly relative z-10 w-full mx-auto max-w-[1240px] px-5 sm:px-8 pt-[5.25rem] lg:pt-[min(7.25rem,12.5svh)] pointer-events-none">
          <div className="pointer-events-auto w-fit max-w-full lg:max-w-[39rem]">
            <p className="rise text-small max-[349px]:text-cap sm:text-base text-muted" style={d(60)}>
              {PROFILE.role} <span className="text-faint" aria-hidden="true">/</span> {PROFILE.location}
            </p>
            <h1
              id="hero-title"
              aria-label={PROFILE.name}
              className="display t-name mt-3.5 lg:mt-[min(1.5rem,2.8svh)] text-fg"
            >
              {PROFILE.name.split(' ').map((word) => (
                <span key={word} aria-hidden="true" className="name block">
                  {[...word].map((letter, i) => <span key={i} style={{ '--i': i } as CSSProperties}>{letter}</span>)}
                </span>
              ))}
            </h1>
            <p className="rise mt-5 lg:mt-[min(1.75rem,3.2svh)] max-w-[30rem] text-[1.2rem] sm:text-[1.4rem] leading-[1.38] text-fg" style={d(340)}>{PROFILE.headline}</p>
            <p className="rise hidden sm:block mt-3 text-small sm:text-base leading-relaxed text-muted" style={d(410)}>{PROFILE.support[view]}</p>

            <div className="rise mt-6 lg:mt-[min(1.75rem,3.2svh)] flex flex-wrap items-center gap-2.5 sm:gap-3 max-sm:[&_.btn]:px-4" style={d(480)}>
              <a href="#projects" onClick={(e) => { e.preventDefault(); goTo('projects'); }} className="btn btn-primary group">
                See my work <ArrowDown size={17} className="transition-transform duration-300 group-hover:translate-y-0.5" />
              </a>
              <a href={PROFILE.cv} download className="btn btn-ghost"><Download size={17} /> Download CV</a>
              <span className="hidden sm:flex items-center gap-2">
                <a href={PROFILE.github} target="_blank" rel="noopener noreferrer" className="btn btn-icon" aria-label="GitHub profile"><GithubIcon width={18} height={18} /></a>
                <a href={PROFILE.linkedin} target="_blank" rel="noopener noreferrer" className="btn btn-icon" aria-label="LinkedIn profile"><LinkedinIcon width={17} height={17} /></a>
                <a href={`mailto:${PROFILE.email}`} className="btn btn-icon" aria-label="Send an email"><Mail size={18} strokeWidth={1.75} /></a>
              </span>
            </div>
          </div>
        </div>

        {/* ── The space the chart is laid out in ── */}
        <div ref={plot} className="flex-1 min-h-[180px] lg:absolute lg:inset-x-0 lg:top-16 lg:bottom-[124px] pointer-events-none" />

        {layout && (
          <div className="hero-out fly absolute inset-0 z-[1]">
            <svg className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
              <defs>
                <linearGradient id="past" gradientUnits="userSpaceOnUse" x1="0" x2={layout.nowX} y1="0" y2="0">
                  <stop offset="0" stopColor="var(--fg)" stopOpacity="0" />
                  <stop offset="0.55" stopColor="var(--fg)" />
                </linearGradient>
              </defs>
              {[{ w: 9, o: 0.1 }, { w: 2, o: 1 }].map((l) => (
                <path key={l.w} className="draw" d={historyPath(layout)} pathLength={1} fill="none" stroke="url(#past)" strokeWidth={l.w} strokeOpacity={l.o} strokeLinejoin="round" strokeLinecap="round" />
              ))}
            </svg>
            {/* Where the future is: hover to preview a data point, click or tap to keep it */}
            <div
              className="absolute cursor-crosshair"
              style={{ left: layout.nowX + layout.len * 0.05, right: 0, top: layout.nowY - layout.rise - layout.amp * 2, height: layout.rise + layout.amp * 2.9 }}
              onPointerMove={onMove}
              onPointerLeave={() => field.current?.hover(null)}
              onClick={(e) => { const p = locate(e); if (p) add(p.t, p.y); }}
            />
            {milestones.map((m, i) => (
              <span key={m.when} className="fade-in hidden lg:block" style={{ animationDelay: `${250 + i * 200}ms`, animationDuration: '600ms' }} aria-hidden="true">
                <span className="absolute w-px border-l border-dashed border-line-strong" style={{ left: m.x, top: m.y, bottom: 124 }} />
                <span className="absolute w-[9px] h-[9px] -ml-1 -mt-1 rounded-full bg-fg ring-4 ring-bg" style={{ left: m.x, top: m.y }} />
              </span>
            ))}
            <span className="absolute w-px bg-hot/50 bottom-[92px] lg:bottom-[124px]" style={{ left: layout.nowX, top: layout.nowY }} aria-hidden="true" />
            <span className="absolute w-3 h-3 -ml-1.5 -mt-1.5" style={{ left: layout.nowX, top: layout.nowY }} aria-hidden="true">
              <span className="ping absolute inset-0 rounded-full bg-hot" />
              <span className="absolute inset-0 rounded-full bg-hot ring-4 ring-bg/70" />
            </span>
            {points.map((p, i) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPoints((ps) => ps.filter((q) => q.id !== p.id))}
                className="group absolute w-11 h-11 -ml-[22px] -mt-[22px] grid place-items-center cursor-pointer"
                style={at(p.t, p.y) ?? undefined}
                aria-label={`Remove data point ${i + 1}`}
              >
                <span className="pop w-4 h-4 rounded-full border-[3px] border-bg bg-fg outline-2 outline-fg transition-transform group-hover:scale-125" />
              </button>
            ))}
          </div>
        )}

        {/* ── Time axis and controls ── */}
        <div className="hero-out fly relative z-10 shrink-0 h-[92px] lg:absolute lg:inset-x-0 lg:bottom-0 lg:h-[124px] pointer-events-none">
          <div className="absolute inset-x-0 top-0 h-px bg-line-strong" aria-hidden="true" />
          {layout && (
            <div className="rise text-cap leading-snug" style={d(620)}>
              {milestones.map((m, i) => (
                <p key={m.when} className={`absolute top-2.5 lg:top-4 ${i ? 'hidden lg:block' : ''}`} style={{ left: m.x }}>
                  <span className="block text-faint">{m.when}</span>
                  <span className="hidden lg:block text-muted">{m.what}</span>
                </p>
              ))}
              <p className="absolute top-2.5 lg:top-4 font-semibold text-hot" style={{ left: layout.nowX }}>Now</p>
              <p className="absolute top-2.5 lg:top-4 max-[349px]:hidden lg:hidden xl:block" style={{ left: layout.nowX + (layout.w < 1024 ? 48 : 76) }}>
                <span className="text-faint">Next </span>
                <span className="lg:block lg:max-w-[13.5rem] text-muted">{layout.w < 1024 ? 'Open to ML engineering roles' : PROFILE.status}</span>
              </p>
            </div>
          )}

          <div className="rise absolute left-5 right-5 bottom-3 sm:left-8 sm:right-8 lg:left-auto lg:right-[max(2rem,calc((100%-1240px)/2+2rem))] lg:top-4 lg:bottom-auto flex items-center gap-2 pointer-events-auto" style={d(700)}>
            <button type="button" onClick={addNext} className="btn btn-ghost h-11 px-4 text-sm"><Plus size={16} /> Add a data point</button>
            {points.length > 0 && (
              <button type="button" onClick={() => setPoints([])} className="btn btn-icon palette-in" aria-label="Clear data points" title="Clear data points"><RotateCcw size={16} /></button>
            )}
            {!prefersReducedMotion() && (
              <button type="button" onClick={() => setPaused(!still)} className="btn btn-icon ml-auto lg:ml-0" aria-label={still ? 'Play background motion' : 'Pause background motion'} title={still ? 'Play motion' : 'Pause motion'}>
                {still ? <Play size={16} /> : <Pause size={16} />}
              </button>
            )}
          </div>
        </div>

        {/* ── What the picture means ── */}
        {layout && roomy && <p
          className="hero-out fly absolute z-[2] left-5 sm:left-8 lg:left-auto lg:right-[max(2rem,calc((100%-1240px)/2+2rem))] lg:!top-auto lg:bottom-[142px] max-w-[11.5rem] lg:max-w-[19rem] lg:text-right text-cap leading-snug text-muted pointer-events-none"
          style={{ top: layout.nowY - layout.rise - layout.amp * 1.5 }}
        >
          <span className="rise block" style={d(1300)} aria-live="polite">
            {points.length
              ? <><strong className="font-semibold text-fg">{points.length} data point{points.length > 1 ? 's' : ''}.</strong> The range at the end is {narrower}% narrower.</>
              : view === 'business'
                ? 'Each line is a possible future. Every data point you add narrows the range.'
                : 'Sampled Brownian-motion paths. Each point you add conditions all of them.'}
          </span>
        </p>}

        {/* ── Seen from inside the fan ── */}
        <div className="hero-veil is-top fly" aria-hidden="true" />
        <div className="hero-veil is-end fly" aria-hidden="true" />
        {!flat && <div className="hero-thesis fly absolute inset-0 z-[3] grid place-content-center px-5 text-center pointer-events-none">{thesis}</div>}
      </div>
      {flat && <div className="px-5 pt-24 sm:pt-32 text-center">{thesis}</div>}
    </section>
  );
}
