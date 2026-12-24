import { useEffect, useRef, type CSSProperties } from 'react';
import { ArrowUpRight, Download } from 'lucide-react';
import { CERTIFICATION, FACTS, GLANCE, PRINCIPLES, PROFILE } from '../data';
import { useView } from '../view';
import { goTo } from '../fx/travel';
import ViewToggle from '../ViewToggle';
import Terminal from '../Terminal';
import { isStill } from '../fx/motion';
import { clamp01, follow, paint } from '../fx/scroll';

const d = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties;
const WORDS = PROFILE.statement.split(' ');

/** Counts up to its value the first time it is seen. The real value is always in the markup. */
function Count({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || isStill()) return;
    const to = parseFloat(value);
    const places = (value.split('.')[1] ?? '').length;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const step = (t: number) => {
        const k = Math.min(1, (t - start) / 1200);
        el.textContent = k < 1 ? (to * (1 - Math.pow(1 - k, 4))).toFixed(places) : value;
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); el.textContent = value; };
  }, [value]);
  return <span ref={ref}>{value}</span>;
}

function Glance() {
  return (
    <div className="panel overflow-hidden">
      <h3 className="t-sm px-5 sm:px-7 pt-6 text-fg">In 30 seconds</h3>
      <dl className="px-5 sm:px-7 mt-2 divide-y divide-line">
        {GLANCE.map((g) => (
          <div key={g.k} className="grid grid-cols-[6.6rem_1fr] sm:grid-cols-[8rem_1fr] items-baseline gap-4 py-3.5">
            <dt className="text-small text-faint">{g.k}</dt>
            <dd className="text-small sm:text-base leading-relaxed text-fg">{g.v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-2 p-5 sm:px-7 flex flex-wrap gap-2.5 border-t border-line">
        <a href={PROFILE.cv} download className="btn btn-primary flex-1"><Download size={17} /> Download CV</a>
        <a href="#demo" onClick={(e) => { e.preventDefault(); goTo('demo'); }} className="btn btn-ghost flex-1">Try a live demo</a>
      </div>
    </div>
  );
}

export default function About() {
  const { view } = useView();
  const statement = useRef<HTMLParagraphElement>(null);

  // The words light up one after the other while the sentence crosses the screen
  useEffect(() => {
    const el = statement.current;
    if (!el) return;
    const words = [...el.children] as HTMLElement[];
    return follow(
      (vh) => { const r = el.getBoundingClientRect(); return clamp01((vh * 0.88 - r.top) / (r.height + vh * 0.26)); },
      (p) => words.forEach((w, i) => paint(w, Math.max(0.28, (p * (words.length + 5) - i) * 0.3))),
    );
  }, []);

  return (
    <section id="about" data-anchor className="relative py-24 sm:py-36">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <h2 className="sr-only">About</h2>
        <div className="grid lg:grid-cols-[1.12fr_1fr] gap-12 lg:gap-20 items-start">
          <div>
            <p ref={statement} className="lit text-[clamp(1.6rem,1.15rem+2vw,2.5rem)] leading-[1.27] font-medium tracking-[-0.02em] text-fg">
              {WORDS.map((w, i) => <span key={i}>{w} </span>)}
            </p>
            <div className="reveal mt-10 flex flex-wrap items-center gap-x-5 gap-y-3">
              <p className="text-small text-muted">Choose how much detail you want:</p>
              <ViewToggle />
            </div>
          </div>
          <div className="reveal min-w-0" style={d(80)}>
            {view === 'business' ? <Glance /> : <Terminal />}
          </div>
        </div>

        <dl className="[--n:clamp(2.05rem,10.8vw,2.6rem)] sm:[--n:3.75rem] lg:[--n:clamp(3rem,5.2vw,3.75rem)] mt-20 sm:mt-28 grid grid-cols-2 lg:grid-cols-4 border-t border-line-strong">
          {FACTS.map((f, i) => (
            <div key={f.label} className={`reveal py-7 pr-4 flex flex-col-reverse justify-end border-b border-line lg:border-b-0 ${i % 2 ? 'pl-5 border-l lg:pl-7' : 'lg:pl-7 lg:border-l lg:first:pl-0 lg:first:border-l-0'}`} style={d(i * 70)}>
              <dt className="mt-3 text-small leading-snug text-fg">{f.label}<span className="block text-muted">{f.note}</span></dt>
              <dd className="num text-[length:var(--n)] text-fg"><Count value={f.value} /><span className="text-[0.5em] text-muted">{f.unit}</span></dd>
            </div>
          ))}
          <div className="reveal py-7 pl-5 lg:pl-7 flex flex-col-reverse justify-end border-b border-l border-line lg:border-b-0" style={d(210)}>
            <dt className="mt-3 text-small leading-snug text-fg">
              AWS Certified ML Engineer
              <a href={PROFILE.credly} target="_blank" rel="noopener noreferrer" className="mt-0.5 flex w-fit items-center gap-1 min-h-11 lg:min-h-6 text-accent hover:text-fg transition-colors" aria-label={`Verify ${CERTIFICATION.title} on Credly`}>
                Verify <ArrowUpRight size={15} />
              </a>
            </dt>
            <dd className="num relative top-[0.19em] text-[length:calc(var(--n)*0.64)] leading-[var(--n)] text-fg whitespace-nowrap">{CERTIFICATION.code}</dd>
          </div>
        </dl>

        <div className="mt-14 sm:mt-20 grid md:grid-cols-3 gap-x-12 gap-y-9">
          {PRINCIPLES.map((p, i) => (
            <div key={p.title} className="reveal" style={d(i * 70)}>
              <h3 className="t-sm text-fg">{p.title}</h3>
              <p className="mt-2.5 text-body leading-relaxed text-muted">{p.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
