import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowUpRight, Briefcase, Copy, CornerDownLeft, Download, Hash, Mail, Moon, Pause, Play, Search, SquareTerminal } from 'lucide-react';
import { useView } from './view';
import { NAV, PROFILE, PROJECTS } from './data';
import { useTheme } from './useTheme';
import { GithubIcon, LinkedinIcon } from './ui';
import { prefersReducedMotion } from './lib';
import { setPaused, useStill } from './fx/motion';
import { lockPage } from './fx/scroll';
import { goTo } from './fx/travel';

interface Action {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: ReactNode;
  run: () => void;
}

export default function CommandPalette({ open, onClose, onToast }: { open: boolean; onClose: () => void; onToast: (msg: string) => void }) {
  const { toggleTheme, isDark } = useTheme();
  const { view, setView } = useView();
  const still = useStill();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const actions = useMemo<Action[]>(() => [
    { id: 'top', group: 'Navigate', label: 'Home', hint: 'top', icon: <Hash size={15} />, run: () => goTo('top') },
    ...NAV.map((n) => ({ id: n.id, group: 'Navigate', label: n.label, hint: `#${n.id}`, icon: <Hash size={15} />, run: () => goTo(n.id) })),
    { id: 'terminal', group: 'Navigate', label: 'Open the terminal', hint: 'technical view', icon: <SquareTerminal size={15} />, run: () => { setView('tech'); setTimeout(() => goTo('about'), 350); setTimeout(() => document.getElementById('term-input')?.focus({ preventScroll: true }), 1700); } },
    ...PROJECTS.map((p) => ({ id: `p-${p.slug}`, group: 'Projects', label: p.title, hint: p.context, icon: <ArrowUpRight size={15} />, run: () => goTo(`project-${p.slug}`) })),
    { id: 'email', group: 'Contact', label: 'Copy email address', hint: PROFILE.email, icon: <Copy size={15} />, run: () => { navigator.clipboard?.writeText(PROFILE.email).then(() => onToast('Email copied to clipboard'), () => onToast(PROFILE.email)); } },
    { id: 'mail', group: 'Contact', label: 'Send an email', hint: 'mailto', icon: <Mail size={15} />, run: () => { location.href = `mailto:${PROFILE.email}`; } },
    { id: 'gh', group: 'Contact', label: 'Open GitHub', hint: `@${PROFILE.githubHandle}`, icon: <GithubIcon width={15} height={15} />, run: () => open_(PROFILE.github) },
    { id: 'li', group: 'Contact', label: 'Open LinkedIn', hint: PROFILE.linkedinHandle, icon: <LinkedinIcon width={15} height={15} />, run: () => open_(PROFILE.linkedin) },
    { id: 'cv', group: 'Contact', label: 'Download CV (PDF)', hint: 'resume', icon: <Download size={15} />, run: () => { const a = document.createElement('a'); a.href = PROFILE.cv; a.download = ''; a.click(); } },
    { id: 'view', group: 'Preferences', label: view === 'business' ? 'Switch to technical view' : 'Switch to business view', hint: 'detail level', icon: <Briefcase size={15} />, run: () => setView(view === 'business' ? 'tech' : 'business') },
    { id: 'theme', group: 'Preferences', label: `Switch to ${isDark ? 'light' : 'dark'} theme`, hint: 'theme', icon: <Moon size={15} />, run: () => toggleTheme() },
    ...(prefersReducedMotion() ? [] : [{ id: 'motion', group: 'Preferences', label: still ? 'Play background motion' : 'Pause background motion', hint: 'animation', icon: still ? <Play size={15} /> : <Pause size={15} />, run: () => setPaused(!still) }]),
  ], [isDark, toggleTheme, onToast, view, setView, still]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return actions;
    return actions.filter((a) => `${a.label} ${a.hint ?? ''} ${a.group}`.toLowerCase().includes(s));
  }, [q, actions]);

  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    const unlock = lockPage();
    requestAnimationFrame(() => inputRef.current?.focus());
    return () => { unlock(); before?.focus?.({ preventScroll: true }); };
  }, [open]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-i="${sel}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [sel]);

  const exec = (a?: Action) => { if (!a) return; onClose(); setTimeout(a.run, 10); };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(s + 1, filtered.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); exec(filtered[sel]); }
    else if (e.key === 'Escape') { e.preventDefault(); onClose(); }
    else if (e.key === 'Tab') { e.preventDefault(); }
  };

  let lastGroup = '';

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center px-4 pt-[12vh]" role="presentation" inert={!open}>
      <div className={`${open ? 'fade-in' : 'leaving'} absolute inset-0 bg-black/55 backdrop-blur-sm`} onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className={`${open ? 'palette-in' : 'leaving'} relative w-full max-w-xl panel overflow-hidden shadow-2xl`}
        onKeyDown={onKey}
      >
        <div className="flex items-center gap-3 px-4 border-b border-line">
          <Search size={16} className="text-faint shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => { setQ(e.target.value); setSel(0); }}
            placeholder="Type a command or search…"
            className="w-full bg-transparent py-4 text-base text-fg placeholder:text-faint outline-none"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={filtered[sel] ? `pa-${filtered[sel].id}` : undefined}
            aria-autocomplete="list"
          />
          <kbd>esc</kbd>
        </div>

        <ul ref={listRef} id="palette-list" role="listbox" className="max-h-[50vh] overflow-y-auto p-2 term-scroll">
          {filtered.length === 0 && (
            <li className="px-3 py-10 text-center text-small text-muted">Nothing matches “{q}”. Try a section name or “CV”.</li>
          )}
          {filtered.map((a, i) => {
            const header = a.group !== lastGroup ? a.group : null;
            lastGroup = a.group;
            return (
              <li key={a.id} role="none">
                {header && <p className="px-3 pt-3 pb-1.5 text-cap text-faint" aria-hidden="true">{header}</p>}
                <div
                  id={`pa-${a.id}`}
                  role="option"
                  aria-selected={i === sel}
                  data-i={i}
                  onMouseMove={() => setSel(i)}
                  onClick={() => exec(a)}
                  className={`flex items-center gap-3 px-3 min-h-11 rounded-[12px] cursor-pointer text-small ${i === sel ? 'bg-surface-hover text-fg' : 'text-muted'}`}
                >
                  <span className={i === sel ? 'text-hot' : 'text-faint'}>{a.icon}</span>
                  <span className="flex-1 truncate">{a.label}</span>
                  {a.hint && <span className="text-cap text-faint truncate max-w-[40%]">{a.hint}</span>}
                  {i === sel && <CornerDownLeft size={14} className="text-faint" aria-hidden="true" />}
                </div>
              </li>
            );
          })}
        </ul>

        <div className="hidden sm:flex items-center gap-4 px-4 py-2.5 border-t border-line text-cap text-faint">
          <span className="flex items-center gap-1.5"><kbd>↑</kbd><kbd>↓</kbd> navigate</span>
          <span className="flex items-center gap-1.5"><kbd>↵</kbd> select</span>
        </div>
      </div>
    </div>
  );
}

function open_(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer');
}
