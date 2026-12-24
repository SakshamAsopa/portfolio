import type { CSSProperties, ReactNode } from 'react';
import { ArrowUpRight, Award } from 'lucide-react';
import { CERTIFICATION, EDUCATION, EXPERIENCE, PROFILE } from '../data';
import { useView } from '../view';
import { SectionHeader } from '../ui';

const d = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties;

function Entry({ period, kind, current, children }: { period: string; kind: string; current?: boolean; children: ReactNode }) {
  return (
    <li data-anchor className="relative grid lg:grid-cols-[13rem_1fr] gap-x-24 gap-y-2 pl-9 lg:pl-0 pb-16 sm:pb-24 last:pb-4">
      <span className={`trace-node ${current ? 'is-now' : ''}`} aria-hidden="true" />
      <div className="reveal lg:text-right">
        <p className="display text-lg lg:text-xl text-fg">{period}</p>
        <p className="mt-1 text-small text-faint">{kind}</p>
      </div>
      <div className="mt-3 lg:mt-0">{children}</div>
    </li>
  );
}

export default function Experience() {
  const { view } = useView();

  return (
    <section id="experience" data-anchor className="sunk relative py-24 sm:py-36">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <SectionHeader title="Experience so far." lede="Forecasting in industry now, applied research before that." />

        <ol className="trace relative">
          <span className="trace-track" aria-hidden="true"><span className="trace-line"><span /></span><span className="trace-head" /></span>
          {EXPERIENCE.map((job) => (
            <Entry key={job.company} period={job.period} kind={job.type} current={job.current}>
              <h3 className="reveal t-md text-fg">{job.role}</h3>
              <p className="reveal mt-1.5 text-body text-accent">{job.company}</p>
              <ul className="mt-6 space-y-3.5 max-w-[62ch]">
                {(view === 'business' ? job.execBullets : job.bullets).map((b, i) => (
                  <li key={b} className="reveal relative pl-6 text-body leading-relaxed text-muted" style={d(i * 45)}>
                    <span className="absolute left-0 top-[0.8em] w-3 h-px bg-line-strong" aria-hidden="true" />
                    {b}
                  </li>
                ))}
              </ul>
              {view === 'tech' && <ul className="reveal mt-7 flex flex-wrap gap-2">{job.tags.map((t) => <li key={t} className="chip">{t}</li>)}</ul>}
            </Entry>
          ))}
          <Entry period={EDUCATION.years} kind="Education">
            <h3 className="reveal t-md text-fg">{EDUCATION.degree}</h3>
            <p className="reveal mt-1.5 text-body text-accent">{EDUCATION.school}</p>
            <p className="reveal mt-4 text-body text-muted">CGPA {EDUCATION.cgpa} out of 10.</p>
          </Entry>
        </ol>

        <div className="reveal mt-8 lg:ml-[19rem]"><a
          href={PROFILE.credly}
          target="_blank"
          rel="noopener noreferrer"
          className="group flex items-center gap-4 sm:gap-5 rounded-[18px] border border-line-strong p-4 sm:p-5 transition-colors duration-300 hover:bg-surface-hover"
        >
          <span className="w-12 h-12 shrink-0 rounded-[14px] bg-[#232f3e] text-[#ff9900] grid place-items-center"><Award size={23} /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-base sm:text-body font-semibold leading-snug text-fg">{CERTIFICATION.title}</span>
            <span className="block mt-0.5 text-small text-muted">{CERTIFICATION.code}, verified on Credly</span>
          </span>
          <ArrowUpRight size={20} className="shrink-0 text-faint transition duration-300 group-hover:text-fg group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </a></div>
      </div>
    </section>
  );
}
