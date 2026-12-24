import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { PROFILE, PROJECTS } from '../data';
import { useView } from '../view';
import { useTheme } from '../useTheme';
import { Opening, SectionHeader } from '../ui';
import PointScene from '../fx/PointScene';
import { onScrollFrame } from '../fx/scroll';

const ROWS = [
  { k: 'problem', label: 'Problem' },
  { k: 'built', label: 'What I built' },
  { k: 'result', label: 'Result' },
  { k: 'value', label: 'Why it matters' },
] as const;

export default function Projects() {
  const { view } = useView();
  const { isDark } = useTheme();
  const list = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [picture, setPicture] = useState(true); // false when the browser has no WebGL
  const noPicture = useCallback(() => setPicture(false), []);

  // The picture follows whichever project is being read
  useEffect(() => onScrollFrame((vh) => {
    const items = list.current?.children;
    if (!items) return;
    let i = 0;
    for (let k = 0; k < items.length; k++) if (items[k].getBoundingClientRect().top < vh * 0.6) i = k;
    setActive(i);
  }), []);

  return (
    <section id="projects" data-anchor className="relative pt-24 sm:pt-36" aria-label="Projects">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <SectionHeader
          title="Prices, customers, harvests."
          lede={view === 'business'
            ? 'Three prediction problems, each told the way I would explain it in a meeting: what was hard, what I built and what came out of it.'
            : 'Forecasting, classification and regression, from data preparation to something people can use.'}
        />

        <div className={picture ? 'relative side:grid side:grid-cols-[1.12fr_1fr] side:gap-10 lg:gap-14 xl:gap-20' : 'max-w-[44rem]'}>
          {picture && <div className="scene sticky z-10 top-0 side:top-[11svh] h-[35svh] min-h-[230px] side:h-[78svh] -mx-5 sm:-mx-8 side:mr-0 lg:-ml-16 bg-bg side:bg-transparent">
            <PointScene scene={PROJECTS[active].scene} dark={isDark} onUnavailable={noPicture} className="block w-full h-full" />
            <div className="absolute inset-x-0 bottom-3 side:bottom-6 short:hidden flex justify-center gap-1.5 pointer-events-none" aria-hidden="true">
              {PROJECTS.map((p, i) => (
                <span key={p.slug} className={`h-1 rounded-full transition-all duration-500 ease-out-expo ${i === active ? 'w-7 bg-hot' : 'w-1.5 bg-line-strong'}`} />
              ))}
            </div>
          </div>}

          <div ref={list}>
            {PROJECTS.map((p, i) => (
              <article
                key={p.slug}
                id={`project-${p.slug}`}
                data-anchor
                className={`@container pt-10 pb-16 ${picture ? 'scroll-mt-[38svh] side:scroll-mt-20 side:min-h-[96svh] side:flex side:flex-col side:justify-center lg:py-0' : 'scroll-mt-20'} ${i ? 'border-t border-line' : ''} ${picture ? 'side:border-0' : ''}`}
              >
                <p className="reveal text-small text-faint">{p.context}</p>
                <h3 className="reveal mt-2">
                  <span className="display t-xl !text-[clamp(2.2rem,13.5cqi,4.6rem)] block text-fg"><Opening text={p.subject} /><span className="sr-only">{p.subject}: </span></span>
                  <span className="t-sm block mt-3 text-fg">{p.title}</span>
                </h3>

                {view === 'business' ? (
                  <>
                    <p className="reveal mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <span className="num text-[2.1rem] text-hot">{p.headline.value}</span>
                      <span className="text-body text-muted">{p.headline.label}</span>
                    </p>
                    <dl className="mt-6 space-y-5">
                      {ROWS.map((r, k) => (
                        <div key={r.k} className="reveal grid @sm:grid-cols-[8.5rem_1fr] items-baseline gap-x-6 gap-y-1" style={{ '--d': `${k * 50}ms` } as CSSProperties}>
                          <dt className="text-small text-faint">{r.label}</dt>
                          <dd className={`text-body leading-relaxed ${r.k === 'value' ? 'text-fg' : 'text-muted'}`}>{p.caseStudy[r.k]}</dd>
                        </div>
                      ))}
                    </dl>
                  </>
                ) : (
                  <>
                    <p className="reveal mt-5 text-body leading-relaxed text-muted">{p.description}</p>
                    <dl className="reveal mt-7 divide-y divide-line border-y border-line">
                      {p.metrics.map((m) => (
                        <div key={m.label} className="flex items-baseline justify-between gap-6 py-3">
                          <dt className="text-small text-faint">{m.label}</dt>
                          <dd className="font-mono text-small text-fg text-right">{m.value}</dd>
                        </div>
                      ))}
                    </dl>
                    <ul className="reveal mt-6 flex flex-wrap gap-2">{p.tags.map((t) => <li key={t} className="chip">{t}</li>)}</ul>
                  </>
                )}

                {picture && <p className="reveal mt-7 max-w-[52ch] text-sm leading-relaxed text-faint">
                  <span className="font-semibold text-muted">The picture:</span> {p.picture[view]} It is an illustration on synthetic data.
                </p>}
                {p.link && (
                  <p className="reveal mt-5">
                    <a href={p.link.href} target="_blank" rel="noopener noreferrer" className="btn btn-ghost h-11 text-sm" aria-label={`${p.link.label}: ${p.title}`}>
                      {p.link.label} <ArrowUpRight size={16} />
                    </a>
                  </p>
                )}
              </article>
            ))}
          </div>
        </div>

        <p className="reveal mt-4 lg:mt-0 text-center text-body text-muted">
          More experiments and notebooks at{' '}
          <a href={PROFILE.github} target="_blank" rel="noopener noreferrer" className="link-u inline-block pt-4 -mt-1.5 text-fg hover:text-accent">github.com/{PROFILE.githubHandle}</a>
        </p>
      </div>
    </section>
  );
}
