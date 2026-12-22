import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { EDUCATION, EXPERIENCE, NAV, PROFILE, PROJECTS, SKILLS } from './data';
import { useTheme } from './useTheme';
import { goTo, prefersReducedMotion } from './lib';

interface Entry { id: number; cmd?: string; out: ReactNode }

const K = ({ children }: { children: ReactNode }) => <span className="text-[var(--syn-key)]">{children}</span>;
const S = ({ children }: { children: ReactNode }) => <span className="text-[var(--syn-str)]">{children}</span>;
const C = ({ children }: { children: ReactNode }) => <span className="text-[var(--syn-com)]">{children}</span>;
const A = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="text-accent underline decoration-dotted underline-offset-4 hover:decoration-solid">{children}</a>
);

const Prompt = () => (
  <span className="select-none"><span className="text-accent">saksham</span><span className="text-faint">:</span><span className="text-accent-2">~</span><span className="text-faint">$</span> </span>
);

const NEOFETCH = (
  <div className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-0">
    <pre className="hidden sm:block text-accent leading-[1.35] text-[11px] select-none" aria-hidden="true">{
`   ▄▄▄▄▄▄▄
  ██ ▄▄▄ ██
  ██ ███ ██
  ██▄▄▄▄▄██
     ▄▄▄
  ▄▄█████▄▄
 ▀▀▀▀▀▀▀▀▀▀▀`}</pre>
    <div className="leading-[1.6]">
      <p><span className="text-accent font-medium">saksham</span><span className="text-faint">@</span><span className="text-accent font-medium">asopa</span></p>
      <p className="text-faint">----------------</p>
      <p><K>role</K>      <span className="text-fg">ML Engineer @ Moresco</span></p>
      <p><K>location</K>  <span className="text-fg">{PROFILE.location}</span></p>
      <p><K>cert</K>      <span className="text-fg">AWS MLA-C01</span></p>
      <p><K>stack</K>     <span className="text-fg">Python · TensorFlow · AWS</span></p>
      <p><K>focus</K>     <span className="text-fg">forecasting · prediction</span></p>
      <p><K>edu</K>       <span className="text-fg">B.Tech IT · {EDUCATION.cgpa} CGPA</span></p>
    </div>
  </div>
);

const HINT = <C>Type <span className="text-fg">help</span> to explore, or try <span className="text-fg">projects</span>.</C>;

const HELP: [string, string][] = [
  ['about', 'who I am'],
  ['experience', 'where I have worked'],
  ['projects', 'things I have built'],
  ['skills', 'my tech stack'],
  ['contact', 'how to reach me'],
  ['goto <section>', 'scroll to a section'],
  ['theme', 'toggle light / dark'],
  ['clear', 'clear the screen'],
];

export default function Terminal() {
  const { toggleTheme } = useTheme();
  const [reduce] = useState(prefersReducedMotion);
  const [entries, setEntries] = useState<Entry[]>(() => (reduce ? [{ id: -2, cmd: 'neofetch', out: NEOFETCH }, { id: -1, out: HINT }] : []));
  const [typing, setTyping] = useState('');
  const [booted, setBooted] = useState(reduce);
  const [input, setInput] = useState('');
  const [hist, setHist] = useState<string[]>([]);
  const [hIdx, setHIdx] = useState(-1);
  const idRef = useRef(0);
  const bodyRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const push = useCallback((e: Omit<Entry, 'id'>) => setEntries((xs) => [...xs, { ...e, id: idRef.current++ }]), []);

  // Boot sequence: type `neofetch`, print, then hand over the prompt
  useEffect(() => {
    if (reduce) return;
    const cmd = 'neofetch';
    const timers: number[] = [];
    let t = 700;
    for (let i = 1; i <= cmd.length; i++) {
      timers.push(window.setTimeout(() => setTyping(cmd.slice(0, i)), t));
      t += 70 + Math.random() * 50;
    }
    timers.push(window.setTimeout(() => { setTyping(''); push({ cmd, out: NEOFETCH }); }, t + 250));
    timers.push(window.setTimeout(() => {
      push({ out: HINT });
      setBooted(true);
    }, t + 650));
    return () => timers.forEach(clearTimeout);
  }, [push, reduce]);

  useEffect(() => {
    const el = bodyRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [entries, typing]);

  const run = (raw: string) => {
    const line = raw.trim();
    const [cmd, ...args] = line.split(/\s+/);
    const c = (cmd || '').toLowerCase();
    if (line) setHist((h) => [line, ...h].slice(0, 50));
    setHIdx(-1);

    const out = ((): ReactNode | null => {
      switch (c) {
        case '':
          return null;
        case 'help':
        case '?':
          return (
            <div className="grid grid-cols-[auto_1fr] gap-x-6">
              {HELP.map(([k, v]) => (<Fragment key={k}><span className="text-accent">{k}</span><C>{v}</C></Fragment>))}
            </div>
          );
        case 'neofetch':
          return NEOFETCH;
        case 'whoami':
          return <span>{PROFILE.name.toLowerCase().replace(' ', '')} <C>— {PROFILE.role}</C></span>;
        case 'about':
          return <p className="max-w-prose">{PROFILE.tagline}</p>;
        case 'experience':
        case 'exp':
          return (
            <div className="space-y-1">
              {EXPERIENCE.map((e) => (
                <p key={e.company}><span className="text-[var(--syn-num)]">{e.branch.padEnd(13)}</span><span className="text-fg">{e.role}</span> <C>@ {e.company} · {e.period}</C></p>
              ))}
            </div>
          );
        case 'projects':
        case 'ls':
          return (
            <div className="space-y-1">
              {PROJECTS.map((p) => (
                <p key={p.slug}>
                  <button type="button" className="text-accent hover:underline" onClick={() => goTo(`project-${p.slug}`)}>{p.slug}/</button>{' '}
                  <C>{p.summary}</C>
                </p>
              ))}
            </div>
          );
        case 'skills':
        case 'stack':
          return (
            <div className="space-y-0.5">
              <p>{'{'}</p>
              {SKILLS.map((s, i) => (
                <p key={s.category} className="pl-4"><K>"{s.category}"</K>: [{s.items.slice(0, 5).map((x, j) => <span key={x}><S>"{x}"</S>{j < Math.min(4, s.items.length - 1) ? ', ' : ''}</span>)}{s.items.length > 5 && <C>, …</C>}]{i < SKILLS.length - 1 ? ',' : ''}</p>
              ))}
              <p>{'}'}</p>
            </div>
          );
        case 'contact':
          return (
            <div className="space-y-0.5">
              <p><K>email   </K> <A href={`mailto:${PROFILE.email}`}>{PROFILE.email}</A></p>
              <p><K>github  </K> <A href={PROFILE.github}>@{PROFILE.githubHandle}</A></p>
              <p><K>linkedin</K> <A href={PROFILE.linkedin}>{PROFILE.linkedinHandle}</A></p>
            </div>
          );
        case 'goto':
        case 'cd': {
          const target = (args[0] || '').replace(/^[#./~]+/, '').toLowerCase();
          const hit = NAV.find((n) => n.id === target || n.label === target);
          if (!hit) return <span className="text-danger">no such section: {args[0] || '(none)'} <C>— try {NAV.map((n) => n.label).join(', ')}</C></span>;
          setTimeout(() => goTo(hit.id), 150);
          return <C>→ jumping to #{hit.id}</C>;
        }
        case 'theme':
          toggleTheme();
          return <C>theme toggled</C>;
        case 'date':
          return new Date().toString();
        case 'echo':
          return args.join(' ');
        case 'sudo':
          return <span className="text-warn">nice try. this incident will be reported. 🙂</span>;
        case 'rm':
          return <span className="text-warn">let's not.</span>;
        case 'clear':
        case 'cls':
          setEntries([]);
          return undefined;
        default:
          return <span className="text-danger">command not found: {cmd} <C>— type help</C></span>;
      }
    })();

    if (out === undefined) return;
    push({ cmd: line, out });
  };

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') { run(input); setInput(''); }
    else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const n = Math.min(hIdx + 1, hist.length - 1);
      if (hist[n] !== undefined) { setHIdx(n); setInput(hist[n]); }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const n = hIdx - 1;
      setHIdx(Math.max(n, -1));
      setInput(n < 0 ? '' : hist[n]);
    } else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); setEntries([]); }
    else if (e.key === 'Tab') {
      const cmds = ['help', 'about', 'experience', 'projects', 'skills', 'contact', 'goto', 'theme', 'clear', 'whoami', 'neofetch'];
      const m = cmds.filter((x) => x.startsWith(input.toLowerCase()));
      if (input && m.length === 1) { e.preventDefault(); setInput(m[0] + ' '); }
    }
  };

  return (
    <div className="card overflow-hidden font-mono text-[12.5px] sm:text-[13px]" onClick={() => { if (!window.getSelection()?.toString()) inputRef.current?.focus({ preventScroll: true }); }}>
      <div className="flex items-center gap-2 px-4 h-10 border-b border-line bg-surface">
        <span className="w-3 h-3 rounded-full bg-[#ff5f57]" aria-hidden="true" />
        <span className="w-3 h-3 rounded-full bg-[#febc2e]" aria-hidden="true" />
        <span className="w-3 h-3 rounded-full bg-[#28c840]" aria-hidden="true" />
        <span className="flex-1 text-center text-faint text-xs truncate">saksham@asopa: ~ — zsh</span>
        <span className="w-12" aria-hidden="true" />
      </div>
      <div ref={bodyRef} className="term-scroll h-[300px] sm:h-[380px] overflow-y-auto p-4 sm:p-5 text-muted cursor-text" aria-live="polite">
        {entries.map((e) => (
          <div key={e.id} className="mb-3">
            {e.cmd !== undefined && <p className="text-fg"><Prompt />{e.cmd}</p>}
            {e.out && <div className="mt-1 whitespace-pre-wrap break-words">{e.out}</div>}
          </div>
        ))}
        {!booted && (
          <p className="text-fg"><Prompt />{typing}<span className="caret inline-block w-[7px] h-[15px] bg-accent align-[-2px] ml-px" aria-hidden="true" /></p>
        )}
        {booted && (
          <label className="flex items-center text-fg">
            <Prompt />
            <span className="sr-only">Terminal command</span>
            <input
              id="term-input"
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKey}
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="send"
              placeholder="type help"
              className="flex-1 min-w-0 bg-transparent outline-none text-fg text-base sm:text-[13px] placeholder:text-faint/70 caret-[var(--accent)]"
            />
          </label>
        )}
      </div>
    </div>
  );
}
