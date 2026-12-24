import { useState, type CSSProperties } from 'react';
import { BrainCircuit, ChartLine, Cloud, CodeXml, Database, LayoutDashboard, Rocket, Server, TrendingUp, Users } from 'lucide-react';
import { CAPABILITIES, SKILLS, USED_IN, type CapIcon, type SkillIcon } from '../data';
import { useView } from '../view';
import { SectionHeader } from '../ui';

const SKILL_ICONS: Record<SkillIcon, typeof CodeXml> = {
  code: CodeXml, brain: BrainCircuit, chart: ChartLine, server: Server, cloud: Cloud, database: Database,
};
const CAP_ICONS: Record<CapIcon, typeof CodeXml> = { trend: TrendingUp, users: Users, dashboard: LayoutDashboard, rocket: Rocket };
const d = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties;

export default function Stack() {
  const { view } = useView();
  const [pick, setPick] = useState<string | null>(null);
  const used = USED_IN.find((u) => u.id === pick);
  let order = 0; // lit skills switch on one after another
  const Heading = view === 'business' ? 'h4' : 'h3'; // one level below whatever precedes the list

  return (
    <section id="skills" data-anchor className="sunk relative py-24 sm:py-36">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        {view === 'business' ? (
          <>
            <SectionHeader title="What I can do for your team." lede="Four kinds of work, with the proof behind each one." />
            <div className="mb-24 sm:mb-32 grid sm:grid-cols-2 gap-x-14 lg:gap-x-24">
              {CAPABILITIES.map((c, i) => {
                const Icon = CAP_ICONS[c.icon];
                return (
                  <div key={c.title} className="reveal py-8 border-t border-line-strong" style={d((i % 2) * 80)}>
                    <h3 className="t-sm flex items-center gap-3 text-fg"><Icon size={22} strokeWidth={1.75} className="text-hot" /> {c.title}</h3>
                    <p className="mt-3 text-body leading-relaxed text-muted">{c.body}</p>
                    <p className="mt-4 text-small text-fg"><span className="text-faint">Proof:</span> {c.proof}</p>
                  </div>
                );
              })}
            </div>
            <h3 className="reveal t-md text-fg">The tools behind it</h3>
          </>
        ) : (
          <SectionHeader title="Tools I work with." className="!mb-8" lede="Languages, libraries and cloud services I use to build and ship models." />
        )}

        <div className="reveal mt-6 flex flex-wrap items-center gap-2" role="group" aria-label="Show the tools used in">
          <span className="w-full sm:w-auto sm:mr-2 text-small text-muted">Show what I used for</span>
          {USED_IN.map((u) => (
            <button
              key={u.id}
              type="button"
              aria-pressed={pick === u.id}
              onClick={() => setPick((p) => (p === u.id ? null : u.id))}
              className={`h-11 px-4 rounded-[14px] border text-small transition-colors duration-200 ${pick === u.id ? 'bg-hot border-hot text-hot-ink font-semibold' : 'border-line-strong text-fg hover:bg-surface-hover'}`}
            >
              {u.label}
            </button>
          ))}
        </div>
        <p className="sr-only" aria-live="polite">{used ? `${used.items.length} tools used for ${used.label}: ${used.items.join(', ')}` : ''}</p>

        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-x-12 gap-y-11">
          {SKILLS.map((g, i) => {
            const Icon = SKILL_ICONS[g.icon];
            return (
              <div key={g.category} className="reveal" style={d((i % 3) * 70)}>
                <Heading className="flex items-center gap-2.5 pb-3 border-b border-line text-small font-semibold text-fg"><Icon size={17} strokeWidth={1.75} className="text-accent" /> {g.category}</Heading>
                <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-body sm:text-lg">
                  {g.items.map((s) => {
                    const on = used?.items.includes(s);
                    return (
                      <li
                        key={s}
                        className={`transition duration-300 ${used ? (on ? 'text-hot font-semibold' : 'text-faint opacity-45') : 'text-muted'}`}
                        style={{ transitionDelay: on ? `${order++ * 35}ms` : '0ms' }}
                      >
                        {s}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
