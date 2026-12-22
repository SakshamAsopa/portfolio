import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import emailjs from '@emailjs/browser';
import {
  ArrowRight, ArrowUp, ArrowUpRight, Award, BrainCircuit, ChartLine, Check, Cloud, CodeXml, Copy,
  Database, Download, GraduationCap, LayoutDashboard, LoaderCircle, Mail, MapPin, Rocket, Send, Server, TrendingUp, Users,
} from 'lucide-react';
import {
  CAPABILITIES, EDUCATION, EXPERIENCE, GLANCE, PRINCIPLES, PROFILE, PROJECTS, ROLES, SKILLS, STATS,
  type CapIcon, type SkillIcon,
} from './data';
import Playground from './Playground';
import ViewToggle from './ViewToggle';
import MobileBar from './MobileBar';
import { useView } from './view';
import Nav from './Nav';
import Terminal from './Terminal';
import NetworkBG from './NetworkBG';
import ProjectViz from './ProjectViz';
import CommandPalette from './CommandPalette';
import { GithubIcon, LinkedinIcon, Logo, SectionHeader } from './ui';
import { goTo, prefersReducedMotion } from './lib';

const d = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties;

const CREDS = [
  { mark: 'MSS', name: 'Moresco Software', sub: 'ML Engineer · 2026 –' },
  { mark: 'ISI', name: 'Indian Statistical Inst.', sub: 'Research Intern · 2025' },
  { mark: 'AWS', name: 'AWS Certified', sub: 'ML Engineer – Associate' },
  { mark: 'B.T', name: 'GCECT Kolkata', sub: 'B.Tech IT · CGPA 8.67' },
];

/* ═══════════════════════════════════════════════════════════════
   Global behaviours: scroll reveal + card spotlight
═══════════════════════════════════════════════════════════════ */

function useReveal() {
  useEffect(() => {
    const reduce = prefersReducedMotion();
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }),
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );
    const scan = () => document.querySelectorAll<HTMLElement>('.reveal:not(.is-in)').forEach((el) => {
      if (reduce) el.classList.add('is-in'); else io.observe(el);
    });
    scan();
    // Content swapped in by the Business/Technical view switch also needs revealing
    let raf = 0;
    const mo = new MutationObserver(() => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; scan(); }); });
    mo.observe(document.getElementById('root') ?? document.body, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); cancelAnimationFrame(raf); };
  }, []);
}

function useSpotlight() {
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const el = (e.target as HTMLElement)?.closest?.('.spot') as HTMLElement | null;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    };
    addEventListener('pointermove', onMove, { passive: true });
    return () => removeEventListener('pointermove', onMove);
  }, []);
}

/* ═══════════════════════════════════════════════════════════════
   HERO
═══════════════════════════════════════════════════════════════ */

function RoleCycler() {
  const [text, setText] = useState(ROLES[0]);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    let t: number;
    let pos = ROLES[0].length;
    let deleting = false;
    let next = 0;
    const tick = () => {
      const word = ROLES[next];
      if (!deleting) {
        if (pos < word.length) { pos++; setText(word.slice(0, pos)); t = window.setTimeout(tick, 55); }
        else { deleting = true; t = window.setTimeout(tick, 2200); }
      } else if (pos > 0) { pos--; setText(word.slice(0, pos)); t = window.setTimeout(tick, 28); }
      else { deleting = false; next = (next + 1) % ROLES.length; t = window.setTimeout(tick, 250); }
    };
    t = window.setTimeout(tick, 2400);
    return () => clearTimeout(t);
  }, []);
  return (
    <span className="font-mono text-accent">
      <span className="text-faint">&gt; </span>
      <span aria-hidden="true">{text}</span>
      <span className="sr-only">{ROLES.join(', ')}</span>
      <span className="caret inline-block w-[0.55em] h-[1.05em] bg-accent align-[-0.15em] ml-0.5" aria-hidden="true" />
    </span>
  );
}

function AtAGlance() {
  const { setView } = useView();
  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between px-5 h-11 border-b border-line bg-surface">
        <p className="text-sm font-medium text-fg">In 30 seconds</p>
        <span className="font-mono text-[11px] text-faint">summary</span>
      </div>
      <dl className="divide-y divide-line">
        {GLANCE.map((g) => (
          <div key={g.k} className="grid grid-cols-[88px_1fr] sm:grid-cols-[110px_1fr] gap-3 sm:gap-4 px-5 py-3.5">
            <dt className="text-xs text-faint pt-0.5">{g.k}</dt>
            <dd className="text-sm leading-relaxed text-fg">{g.v}</dd>
          </div>
        ))}
        <div className="grid grid-cols-[88px_1fr] sm:grid-cols-[110px_1fr] gap-3 sm:gap-4 px-5 py-3.5">
          <dt className="text-xs text-faint pt-0.5">Availability</dt>
          <dd className="text-sm text-fg flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-accent" aria-hidden="true" /> Open to roles and projects
          </dd>
        </div>
      </dl>
      <div className="flex flex-wrap gap-2 p-4 border-t border-line bg-surface">
        <a href={PROFILE.cv} download className="btn btn-primary h-10 flex-1"><Download size={15} /> Download CV</a>
        <a href="#demo" onClick={(e) => { e.preventDefault(); goTo('demo'); }} className="btn btn-ghost h-10 flex-1">Try a live demo</a>
      </div>
      <button type="button" onClick={() => setView('tech')} className="w-full px-5 py-2.5 border-t border-line font-mono text-[11px] text-faint hover:text-fg transition-colors text-left">
        engineer? switch to the technical view (with an interactive terminal) →
      </button>
    </div>
  );
}

function Hero() {
  const { view } = useView();
  return (
    <section id="top" className="relative overflow-hidden pt-28 sm:pt-32 lg:pt-36 pb-16 sm:pb-20" aria-labelledby="hero-title">
      <div className="absolute inset-0 bg-grid mask-fade-b pointer-events-none" aria-hidden="true" />
      <div className="absolute inset-0 hero-glow pointer-events-none" aria-hidden="true" />
      <NetworkBG className="absolute inset-0 w-full h-full mask-fade-b opacity-70" />

      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid lg:grid-cols-[1.08fr_1fr] gap-12 lg:gap-14 items-center">
          <div>
            <div className="rise flex flex-wrap items-center gap-3" style={d(0)}>
              <p className="inline-flex items-center gap-2.5 rounded-full border border-line bg-bg-elev/70 backdrop-blur px-3 py-1.5 text-xs text-muted">
                <span className="relative flex w-2 h-2">
                  <span className="ping absolute inset-0 rounded-full bg-accent" />
                  <span className="relative w-2 h-2 rounded-full bg-accent" />
                </span>
                {PROFILE.status}
              </p>
            </div>

            <h1 id="hero-title" className="rise mt-7 text-[2.75rem] leading-[1.02] sm:text-6xl lg:text-[4.4rem] font-semibold tracking-[-0.045em] text-fg" style={d(80)}>
              {PROFILE.name.split(' ')[0]}{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-fg via-fg to-muted">{PROFILE.name.split(' ')[1]}</span>
            </h1>

            <p className="rise mt-4 text-lg sm:text-xl min-h-[1.75em]" style={d(160)}><RoleCycler /></p>

            <p className="rise mt-6 max-w-xl text-base sm:text-[17px] leading-relaxed text-muted" style={d(240)}>
              {view === 'business' ? PROFILE.execTagline : PROFILE.tagline}
            </p>

            <div className="rise mt-9 flex flex-wrap items-center gap-3" style={d(320)}>
              <a href="#projects" onClick={(e) => { e.preventDefault(); goTo('projects'); }} className="btn btn-primary group">
                View my work
                <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
              </a>
              <a href={PROFILE.cv} download className="btn btn-ghost">
                <Download size={16} /> Download CV
              </a>
              <span className="hidden sm:block w-px h-6 bg-line mx-1" aria-hidden="true" />
              <div className="flex items-center gap-3">
              <a href={PROFILE.github} target="_blank" rel="noopener noreferrer" className="btn btn-icon" aria-label="GitHub profile">
                <GithubIcon width={17} height={17} />
              </a>
              <a href={PROFILE.linkedin} target="_blank" rel="noopener noreferrer" className="btn btn-icon" aria-label="LinkedIn profile">
                <LinkedinIcon width={16} height={16} />
              </a>
              <a href={`mailto:${PROFILE.email}`} className="btn btn-icon" aria-label="Send an email">
                <Mail size={17} strokeWidth={1.75} />
              </a>
              </div>
            </div>
          </div>

          <div className="rise relative" style={d(300)}>
            <div className="absolute -inset-6 rounded-[28px] bg-[radial-gradient(closest-side,var(--glow),transparent)] pointer-events-none" aria-hidden="true" />
            <div className="relative">
              <div className="flex items-center justify-between gap-3 mb-3">
                <span className="text-xs text-faint">Show me the</span>
                <ViewToggle />
              </div>
              {view === 'business' ? <AtAGlance /> : (
                <>
                  <Terminal />
                  <p className="mt-3 text-center lg:text-right font-mono text-[11px] text-faint">
                    interactive · try <span className="text-muted">help</span>, <span className="text-muted">projects</span> or <span className="text-muted">theme</span>
                  </p>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Stats */}
        <dl className="rise mt-16 sm:mt-20 grid grid-cols-2 md:grid-cols-4 rounded-xl border border-line bg-bg-elev/60 backdrop-blur divide-line overflow-hidden" style={d(450)}>
          {STATS.map((s, i) => (
            <div key={s.label} className={`px-5 py-5 sm:px-6 sm:py-6 border-line ${i % 2 ? 'border-l' : ''} ${i >= 2 ? 'border-t md:border-t-0' : ''} ${i === 2 ? 'md:border-l' : ''}`}>
              <dt className="font-mono text-[11px] uppercase tracking-wider text-faint">{s.label}</dt>
              <dd className="mt-1.5 text-2xl sm:text-[1.7rem] font-semibold tracking-tight text-fg">
                {s.value}<span className="text-base text-muted font-normal">{s.unit}</span>
              </dd>
            </div>
          ))}
        </dl>

        {/* Credibility strip */}
        <div className="rise mt-6 sm:mt-8" style={d(520)}>
          <p className="font-mono text-[11px] uppercase tracking-wider text-faint mb-3">experience &amp; credentials</p>
          <ul className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3">
            {CREDS.map((c) => (
              <li key={c.name} className="flex items-center gap-3 rounded-xl border border-line bg-bg-elev/40 backdrop-blur px-3 py-3">
                <span className="w-9 h-9 shrink-0 rounded-lg border border-line-strong bg-surface grid place-items-center font-mono text-[10px] font-medium text-fg tracking-tight">{c.mark}</span>
                <span className="min-w-0">
                  <span className="block text-[13px] leading-tight text-fg truncate">{c.name}</span>
                  <span className="block mt-0.5 text-[11px] text-faint truncate">{c.sub}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   ABOUT
═══════════════════════════════════════════════════════════════ */

function YamlLine({ k, v, indent = 0, kind = 'str' }: { k?: string; v?: string; indent?: number; kind?: 'str' | 'num' | 'raw' }) {
  return (
    <div style={{ paddingLeft: `${indent * 2}ch` }}>
      {k && <><span className="text-[var(--syn-key)]">{k}</span><span className="text-faint">: </span></>}
      {v !== undefined && (
        <span className={kind === 'num' ? 'text-[var(--syn-num)]' : kind === 'raw' ? 'text-fg' : 'text-[var(--syn-str)]'}>{v}</span>
      )}
    </div>
  );
}

function About() {
  return (
    <section id="about" className="relative py-24 sm:py-32 border-t border-line">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeader index="01" label="about" title="I turn data into models people can use." />

        <div className="grid lg:grid-cols-[1.1fr_1fr] gap-10 lg:gap-16">
          <div className="space-y-5 text-muted text-[17px] leading-relaxed">
            <p className="reveal">
              I'm <span className="text-fg font-medium">Saksham</span>, a machine learning engineer in Kolkata. I work across the full model
              lifecycle: exploring and cleaning data, engineering features, training and evaluating models, and putting the results in front of people.
            </p>
            <p className="reveal" style={d(60)}>
              At <span className="text-fg">Moresco</span> I build forecasting models for industrial commodity prices on AWS SageMaker and
              share the results through QuickSight dashboards. Before that, as a research intern at the{' '}
              <span className="text-fg">Indian Statistical Institute</span>, I built a neural network that predicts crop yields from rainfall,
              temperature and seasonal data.
            </p>
            <p className="reveal" style={d(120)}>
              I'm an <span className="text-fg">AWS Certified Machine Learning Engineer – Associate</span> and hold a B.Tech in Information
              Technology from GCECT Kolkata (CGPA 8.67). I'm most interested in time-series forecasting, predictive analytics and
              applied deep learning.
            </p>

            <div className="grid sm:grid-cols-3 gap-3 pt-6">
              {PRINCIPLES.map((p, i) => (
                <div key={p.title} className="reveal card spot p-4" style={d(i * 70)}>
                  <p className="font-mono text-[11px] text-accent">0{i + 1}</p>
                  <p className="mt-2 text-sm font-medium text-fg">{p.title}</p>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{p.body}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div className="reveal card overflow-hidden" style={d(80)}>
              <div className="flex items-center justify-between px-4 h-10 border-b border-line bg-surface font-mono text-xs text-faint">
                <span>profile.yaml</span>
                <span>yaml</span>
              </div>
              <div className="grid grid-cols-[auto_1fr] font-mono text-[12.5px] leading-[1.75] p-4 overflow-x-auto">
                <div className="pr-4 text-right text-faint/60 select-none" aria-hidden="true">
                  {Array.from({ length: 13 }, (_, i) => <div key={i}>{i + 1}</div>)}
                </div>
                <div className="text-muted min-w-0">
                  <YamlLine k="name" v="Saksham Asopa" />
                  <YamlLine k="role" v="Machine Learning Engineer" />
                  <YamlLine k="location" v="Kolkata, IN" />
                  <YamlLine k="education" />
                  <YamlLine k="degree" v={EDUCATION.degree} indent={1} />
                  <YamlLine k="school" v={EDUCATION.short} indent={1} />
                  <YamlLine k="cgpa" v={EDUCATION.cgpa} indent={1} kind="num" />
                  <YamlLine k="years" v={EDUCATION.years} indent={1} />
                  <YamlLine k="certifications" />
                  <YamlLine v="- AWS Certified ML Engineer – Associate" indent={1} kind="raw" />
                  <YamlLine k="focus" v="[forecasting, predictive-analytics, deep-learning]" kind="raw" />
                  <YamlLine k="open_to_work" v="true" kind="num" />
                  <div className="text-[var(--syn-com)]"># last updated {new Date().getFullYear()}</div>
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <a href={PROFILE.credly} target="_blank" rel="noopener noreferrer" className="reveal card spot group p-5 block hover:border-line-strong" style={d(140)}>
                <div className="flex items-center justify-between">
                  <span className="w-10 h-10 rounded-lg bg-[#232F3E] grid place-items-center text-[#FF9900]"><Award size={19} /></span>
                  <ArrowUpRight size={16} className="text-faint transition group-hover:text-accent group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </div>
                <p className="mt-4 text-sm font-medium text-fg">AWS Certified ML Engineer</p>
                <p className="mt-1 font-mono text-xs text-faint">MLA-C01 · verify on Credly</p>
              </a>
              <div className="reveal card spot p-5" style={d(200)}>
                <span className="w-10 h-10 rounded-lg bg-surface-hover border border-line grid place-items-center text-accent-2"><GraduationCap size={19} /></span>
                <p className="mt-4 text-sm font-medium text-fg">B.Tech, Information Technology</p>
                <p className="mt-1 font-mono text-xs text-faint">{EDUCATION.short} · {EDUCATION.cgpa} CGPA</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   EXPERIENCE — git-log style timeline
═══════════════════════════════════════════════════════════════ */

function Experience() {
  const { view } = useView();
  return (
    <section id="experience" className="relative py-24 sm:py-32 border-t border-line bg-bg-sunk/40">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeader index="02" label="experience" title="Experience." lede="Industry ML at Moresco, and applied research at the Indian Statistical Institute." />

        <ol className="relative">
          <span className="absolute left-[7px] top-2 bottom-2 w-px bg-gradient-to-b from-accent via-line-strong to-transparent" aria-hidden="true" />
          {EXPERIENCE.map((job, i) => (
            <li key={job.company} className="reveal relative pl-10 pb-14 last:pb-0" style={d(i * 80)}>
              <span className={`absolute left-0 top-1.5 w-[15px] h-[15px] rounded-full border-2 ${job.current ? 'border-accent bg-bg' : 'border-line-strong bg-bg'}`} aria-hidden="true">
                {job.current && <span className="absolute inset-[3px] rounded-full bg-accent" />}
              </span>

              <div className="grid md:grid-cols-[200px_1fr] gap-3 md:gap-10">
                <div className="font-mono text-xs space-y-2 md:pt-1">
                  <p className="text-muted">{job.period}</p>
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded border border-line px-1.5 py-0.5 text-faint">
                      <svg width="10" height="10" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M5 3.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm0 2.122a2.25 2.25 0 1 0-1.5 0v.878A2.25 2.25 0 0 0 5.75 8.5h1.5v2.128a2.251 2.251 0 1 0 1.5 0V8.5h1.5a2.25 2.25 0 0 0 2.25-2.25v-.878a2.25 2.25 0 1 0-1.5 0v.878a.75.75 0 0 1-.75.75h-4.5A.75.75 0 0 1 5 6.25v-.878Z" /></svg>
                      {job.branch}
                    </span>
                    {job.current && <span className="rounded bg-accent/12 text-accent px-1.5 py-0.5">HEAD</span>}
                  </p>
                </div>

                <div className="card spot p-6 sm:p-7">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <h3 className="text-lg sm:text-xl font-semibold tracking-tight text-fg">{job.role}</h3>
                    <span className="font-mono text-xs text-faint">{job.type}</span>
                  </div>
                  <p className="mt-1 text-sm text-accent-2">{job.company}</p>
                  <ul className="mt-5 space-y-2.5">
                    {(view === 'business' ? job.execBullets : job.bullets).map((b) => (
                      <li key={b} className="flex gap-3 text-[15px] leading-relaxed text-muted">
                        <span className="mt-[0.7em] w-1 h-1 rounded-full bg-faint shrink-0" aria-hidden="true" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                  {view === 'tech' && (
                    <div className="mt-6 flex flex-wrap gap-2">
                      {job.tags.map((t) => <span key={t} className="chip">{t}</span>)}
                    </div>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   PROJECTS
═══════════════════════════════════════════════════════════════ */

const CASE_ROWS = [
  { k: 'problem', label: 'The problem' },
  { k: 'built', label: 'What I built' },
  { k: 'result', label: 'Result' },
  { k: 'value', label: 'Why it matters' },
] as const;

function Projects() {
  const { view } = useView();
  return (
    <section id="projects" className="relative py-24 sm:py-32 border-t border-line">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeader index="03" label="projects" title="Selected work." lede={view === 'business'
          ? 'Each project as a short case study: the business problem, what I built, and what it changed.'
          : 'Forecasting, classification and regression work, from data preparation to a usable interface.'} />

        <div className="grid md:grid-cols-2 gap-5">
          {PROJECTS.map((p, i) => {
            const featured = i === 0;
            return (
              <article
                key={p.slug}
                id={`project-${p.slug}`}
                className={`reveal card spot group flex flex-col overflow-hidden hover:border-line-strong scroll-mt-24 ${featured ? 'featured-ring md:col-span-2 md:grid md:grid-cols-[1.15fr_1fr]' : ''}`}
                style={d((i % 2) * 80)}
              >
                {featured && <span className="ring" aria-hidden="true" />}
                <div className={`relative border-line bg-bg-sunk/60 ${featured ? 'md:border-r md:order-2 border-b md:border-b-0 min-h-[300px]' : 'border-b h-44'}`}>
                  <div className="absolute inset-0 bg-dots opacity-70" aria-hidden="true" />
                  <div className="absolute inset-0 p-4 sm:p-6 pt-8 flex flex-col gap-4">
                    <div className="flex-1 min-h-0 flex items-center"><ProjectViz kind={p.viz} /></div>
                    {featured && (
                      <dl className="grid grid-cols-3 gap-2">
                        {p.metrics.map((m) => (
                          <div key={m.label} className="rounded-lg border border-line bg-bg-elev/80 backdrop-blur px-2.5 sm:px-3 py-2.5 min-w-0">
                            <dt className="font-mono text-[10px] uppercase tracking-wider text-faint truncate">{m.label}</dt>
                            <dd className="mt-0.5 font-mono text-[11.5px] sm:text-[13px] text-fg truncate" title={m.value}>{m.value}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </div>
                  <span className="absolute top-3 left-3 font-mono text-[10px] uppercase tracking-wider text-faint">fig.{i + 1}</span>
                </div>

                <div className={`flex flex-col flex-1 p-6 sm:p-7 ${featured ? 'md:p-9' : ''}`}>
                  <p className="font-mono text-xs text-faint flex items-center gap-2">
                    <span className="text-accent">{String(i + 1).padStart(2, '0')}</span>
                    <span className="w-4 h-px bg-line-strong" aria-hidden="true" />
                    {p.context}
                  </p>
                  <h3 className={`mt-3 font-semibold tracking-tight text-fg ${featured ? 'text-2xl sm:text-[1.7rem]' : 'text-xl'}`}>{p.title}</h3>
                  {view === 'business' ? (
                    <>
                      <p className="mt-4 flex flex-col sm:flex-row sm:items-baseline gap-0.5 sm:gap-2">
                        <span className="text-3xl font-semibold tracking-tight text-accent">{p.headline.value}</span>
                        <span className="text-sm text-muted">{p.headline.label}</span>
                      </p>
                      <dl className="mt-5 space-y-4 flex-1">
                        {CASE_ROWS.map((r) => (
                          <div key={r.k} className="grid sm:grid-cols-[120px_1fr] gap-1 sm:gap-4">
                            <dt className="font-mono text-[11px] uppercase tracking-wider text-faint pt-0.5">{r.label}</dt>
                            <dd className={`text-[15px] leading-relaxed ${r.k === 'value' ? 'text-fg' : 'text-muted'}`}>{p.caseStudy[r.k]}</dd>
                          </div>
                        ))}
                      </dl>
                    </>
                  ) : (
                  <>
                  <p className="mt-3 text-[15px] leading-relaxed text-muted flex-1">{p.description}</p>

                  <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3 py-4 border-y border-line">
                    {p.metrics.map((m) => (
                      <div key={m.label}>
                        <dt className="font-mono text-[10.5px] uppercase tracking-wider text-faint">{m.label}</dt>
                        <dd className="mt-0.5 font-mono text-sm text-fg">{m.value}</dd>
                      </div>
                    ))}
                  </dl>

                  </>
                  )}

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap gap-2">
                      {view === 'tech' && p.tags.map((t) => <span key={t} className="chip">{t}</span>)}
                    </div>
                    {p.github ? (
                      <a href={p.github} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-fg hover:text-accent transition-colors" aria-label={`${p.title} on GitHub`}>
                        <GithubIcon width={15} height={15} /> Code <ArrowUpRight size={14} />
                      </a>
                    ) : (
                      <span className="font-mono text-xs text-faint">private · internal</span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <p className="reveal mt-10 text-center text-sm text-muted">
          More experiments and notebooks on{' '}
          <a href={PROFILE.github} target="_blank" rel="noopener noreferrer" className="link-u text-fg hover:text-accent">github.com/{PROFILE.githubHandle}</a>
        </p>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   SKILLS
═══════════════════════════════════════════════════════════════ */

const SKILL_ICONS: Record<SkillIcon, typeof CodeXml> = {
  code: CodeXml, brain: BrainCircuit, chart: ChartLine, server: Server, cloud: Cloud, database: Database,
};

const CAP_ICONS: Record<CapIcon, typeof CodeXml> = { trend: TrendingUp, users: Users, dashboard: LayoutDashboard, rocket: Rocket };

function Demo() {
  return (
    <section id="demo" className="relative py-24 sm:py-32 border-t border-line">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeader
          index="04"
          label="demo"
          title="See how the models get used."
          lede="Two hands-on demos. Change the inputs and watch the forecast, the budget range or the risk score update, with a plain-language takeaway."
        />
        <Playground />
      </div>
    </section>
  );
}

function Skills() {
  const { view } = useView();
  return (
    <section id="skills" className="relative py-24 sm:py-32 border-t border-line bg-bg-sunk/40">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeader
          index="05"
          label="stack"
          title={view === 'business' ? 'What I can do for your team.' : 'Tools I reach for.'}
          lede={view === 'business'
            ? 'The business problems I solve, each backed by work I have already delivered.'
            : 'The languages, libraries and cloud services I use to build and deploy models.'}
        />

        {view === 'business' && (
          <>
            <div className="grid sm:grid-cols-2 gap-4 mb-14">
              {CAPABILITIES.map((c, i) => {
                const Icon = CAP_ICONS[c.icon];
                return (
                  <div key={c.title} className="reveal card spot p-6" style={d((i % 2) * 70)}>
                    <div className="flex items-start gap-4">
                      <span className="w-10 h-10 shrink-0 rounded-lg border border-accent/30 bg-accent/10 text-accent grid place-items-center"><Icon size={18} strokeWidth={1.75} /></span>
                      <div className="min-w-0">
                        <h3 className="text-base font-semibold tracking-tight text-fg">{c.title}</h3>
                        <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{c.body}</p>
                        <p className="mt-4 flex items-center gap-2 text-[13px] text-fg">
                          <Check size={14} className="text-accent shrink-0" /> {c.proof}
                        </p>
                        <p className="mt-2 font-mono text-[11px] text-faint">{c.tools.join(' · ')}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="reveal font-mono text-xs text-faint mb-4">// the tools behind it</p>
          </>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-px rounded-2xl overflow-hidden border border-line bg-line">
          {SKILLS.map((g, i) => {
            const Icon = SKILL_ICONS[g.icon];
            return (
              <div key={g.category} className="reveal spot relative bg-bg-elev p-6 sm:p-7" style={d((i % 3) * 70)}>
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-lg border border-line bg-surface grid place-items-center text-accent">
                    <Icon size={17} strokeWidth={1.75} />
                  </span>
                  <h3 className="text-[15px] font-medium text-fg">{g.category}</h3>
                  <span className="ml-auto font-mono text-xs text-faint">{String(g.items.length).padStart(2, '0')}</span>
                </div>
                <ul className="mt-5 flex flex-wrap gap-2">
                  {g.items.map((s) => <li key={s} className="chip">{s}</li>)}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   CONTACT
═══════════════════════════════════════════════════════════════ */

function Contact({ onToast }: { onToast: (m: string) => void }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [copied, setCopied] = useState(false);

  const copyEmail = () => {
    navigator.clipboard?.writeText(PROFILE.email).then(() => {
      setCopied(true);
      onToast('Email copied to clipboard');
      setTimeout(() => setCopied(false), 1800);
    });
  };

  const send = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!formRef.current) return;
    const SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID || '';
    const TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID || '';
    const PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY || '';
    if (!SERVICE_ID || !TEMPLATE_ID || !PUBLIC_KEY) {
      console.error('EmailJS credentials are missing in the .env file.');
      setStatus('error');
      return;
    }
    setStatus('sending');
    emailjs.sendForm(SERVICE_ID, TEMPLATE_ID, formRef.current, PUBLIC_KEY).then(
      () => { setStatus('success'); formRef.current?.reset(); },
      () => setStatus('error'),
    );
  };

  const channels = [
    { label: 'GitHub', value: `@${PROFILE.githubHandle}`, href: PROFILE.github, icon: <GithubIcon width={16} height={16} /> },
    { label: 'LinkedIn', value: PROFILE.linkedinHandle, href: PROFILE.linkedin, icon: <LinkedinIcon width={15} height={15} /> },
    { label: 'CV', value: 'Download PDF', href: PROFILE.cv, icon: <Download size={16} strokeWidth={1.75} /> },
    { label: 'Location', value: PROFILE.location, href: null, icon: <MapPin size={16} strokeWidth={1.75} /> },
  ];

  return (
    <section id="contact" className="relative py-24 sm:py-32 border-t border-line overflow-hidden">
      <div className="absolute inset-0 bg-grid mask-fade-b opacity-60 pointer-events-none" aria-hidden="true" />
      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid lg:grid-cols-[1fr_1.05fr] gap-12 lg:gap-16 items-start">
          <div>
            <SectionHeader index="06" label="contact" title="Let's build something together." lede="I'm open to ML engineering roles, research collaborations and freelance projects. Send a message or email me directly." />

            <div className="reveal card overflow-hidden" style={d(100)}>
              <div className="flex items-center gap-3 p-4 sm:p-5">
                <span className="w-10 h-10 rounded-lg border border-line bg-surface grid place-items-center text-accent shrink-0"><Mail size={17} strokeWidth={1.75} /></span>
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-faint">email</p>
                  <a href={`mailto:${PROFILE.email}`} className="block truncate text-fg hover:text-accent transition-colors">{PROFILE.email}</a>
                </div>
                <button type="button" onClick={copyEmail} className="btn btn-icon shrink-0" aria-label="Copy email address">
                  {copied ? <Check size={16} className="text-accent" /> : <Copy size={15} />}
                </button>
              </div>
              {channels.map((c) => {
                const inner = (
                  <>
                    <span className="w-10 h-10 rounded-lg border border-line bg-surface grid place-items-center text-muted group-hover:text-fg shrink-0">{c.icon}</span>
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-[11px] uppercase tracking-wider text-faint">{c.label}</p>
                      <p className="truncate text-fg">{c.value}</p>
                    </div>
                    {c.href && <ArrowUpRight size={16} className="text-faint group-hover:text-accent transition shrink-0" />}
                  </>
                );
                return c.href ? (
                  <a key={c.label} href={c.href} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-3 p-4 sm:p-5 border-t border-line hover:bg-surface-hover transition-colors">{inner}</a>
                ) : (
                  <div key={c.label} className="flex items-center gap-3 p-4 sm:p-5 border-t border-line">{inner}</div>
                );
              })}
            </div>
          </div>

          <div className="reveal card p-6 sm:p-8 lg:mt-24" style={d(160)}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold tracking-tight text-fg">Send a message</h3>
              <span className="font-mono text-xs text-faint">POST /contact</span>
            </div>

            {status === 'success' ? (
              <div className="py-12 text-center" role="status">
                <span className="mx-auto w-12 h-12 rounded-full bg-accent/15 text-accent grid place-items-center"><Check size={22} /></span>
                <p className="mt-5 text-lg font-medium text-fg">Message sent</p>
                <p className="mt-1.5 text-sm text-muted">Thanks for reaching out. I'll get back to you soon.</p>
                <button type="button" onClick={() => setStatus('idle')} className="btn btn-ghost mt-6">Send another</button>
              </div>
            ) : (
              <form ref={formRef} onSubmit={send} className="space-y-5" noValidate={false}>
                <div className="grid sm:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="user_name" className="block text-sm text-muted mb-2">Name</label>
                    <input id="user_name" name="user_name" type="text" required autoComplete="name" className="field" placeholder="Saksham Asopa" />
                  </div>
                  <div>
                    <label htmlFor="user_email" className="block text-sm text-muted mb-2">Email</label>
                    <input id="user_email" name="user_email" type="email" required autoComplete="email" className="field" placeholder="saksham@gmail.com" />
                  </div>
                </div>
                <div>
                  <label htmlFor="message" className="block text-sm text-muted mb-2">Message</label>
                  <textarea id="message" name="message" rows={5} required minLength={10} className="field resize-y min-h-[130px]" placeholder="Tell me about the role or project…" />
                </div>
                <button type="submit" disabled={status === 'sending'} className="btn btn-primary w-full h-12 disabled:opacity-60 disabled:cursor-not-allowed">
                  {status === 'sending' ? <><LoaderCircle size={16} className="animate-spin" /> Sending…</> : <><Send size={15} /> Send message</>}
                </button>
                <p aria-live="polite" className="min-h-5 text-sm text-center">
                  {status === 'error' && (
                    <span className="text-danger">
                      Couldn't send right now. Please email me at{' '}
                      <a className="underline" href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a>.
                    </span>
                  )}
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   FOOTER
═══════════════════════════════════════════════════════════════ */

function LocalTime() {
  const fmt = useCallback(() => new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: PROFILE.timezone }).format(new Date()), []);
  const [t, setT] = useState(fmt);
  useEffect(() => { const id = setInterval(() => setT(fmt()), 15000); return () => clearInterval(id); }, [fmt]);
  return <span>{t} IST</span>;
}

function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto max-w-6xl px-5 sm:px-8 pt-10 pb-28 lg:pb-10 flex flex-col sm:flex-row items-center justify-between gap-6 font-mono text-xs text-faint">
        <div className="flex items-center gap-3">
          <Logo className="w-4 h-4 text-accent" />
          <span>© {new Date().getFullYear()} Saksham Asopa</span>
        </div>
        <div className="flex items-center gap-5">
          <span className="hidden md:inline">built with react · typescript · tailwind</span>
          <span className="flex items-center gap-1.5"><MapPin size={12} /> Kolkata · <LocalTime /></span>
          <button type="button" onClick={() => goTo('top')} className="inline-flex items-center gap-1 text-muted hover:text-fg transition-colors">
            top <ArrowUp size={12} />
          </button>
        </div>
      </div>
    </footer>
  );
}

/* ═══════════════════════════════════════════════════════════════
   APP
═══════════════════════════════════════════════════════════════ */

export default function App() {
  const [palette, setPalette] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number>(0);

  useReveal();
  useSpotlight();

  const showToast = useCallback((m: string) => {
    setToast(m);
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette((p) => !p); }
      else if (e.key === '/' && !palette) {
        const t = e.target as HTMLElement;
        if (t.closest('input, textarea, [contenteditable="true"]')) return;
        e.preventDefault(); setPalette(true);
      }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [palette]);

  // Honour a #hash on first load (content renders after the browser's own jump)
  useEffect(() => {
    const id = location.hash.slice(1);
    if (id) setTimeout(() => document.getElementById(id)?.scrollIntoView(), 50);
  }, []);

  return (
    <div className="min-h-screen bg-bg text-fg">
      <Nav onOpenPalette={() => setPalette(true)} />
      <main id="main">
        <Hero />
        <About />
        <Experience />
        <Projects />
        <Demo />
        <Skills />
        <Contact onToast={showToast} />
      </main>
      <Footer />
      <MobileBar />

      {palette && <CommandPalette onClose={() => setPalette(false)} onToast={showToast} />}

      <div aria-live="polite" className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-[110] pointer-events-none">
        {toast && (
          <div className="palette-in flex items-center gap-2 rounded-lg border border-line-strong bg-bg-elev px-4 py-2.5 text-sm text-fg shadow-2xl">
            <Check size={15} className="text-accent" /> {toast}
          </div>
        )}
      </div>
    </div>
  );
}
