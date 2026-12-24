import { useEffect, useRef, useState } from 'react';
import { Download, Menu, Search, X } from 'lucide-react';
import { NAV, PROFILE } from './data';
import ThemeToggle from './ThemeToggle';
import ViewToggle from './ViewToggle';
import { GithubIcon, LinkedinIcon, Logo } from './ui';
import { clamp, clamp01, follow, lockPage, onScrollFrame } from './fx/scroll';
import { usePresence } from './fx/motion';
import { goTo } from './fx/travel';

export default function Nav({ onOpenPalette }: { onOpenPalette: () => void }) {
  const [active, setActive] = useState('');
  const [open, setOpen] = useState(false);
  const menuThere = usePresence(open);
  const [hidden, setHidden] = useState(false);
  const [past, setPast] = useState(false); // past the hero, where the name is already on screen
  const barRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const markRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const small = matchMedia('(max-width: 1023px)');
    const hero = document.getElementById('top');
    const end = (vh: number) => Math.max(1, document.documentElement.scrollHeight - vh);
    let was = scrollY, turn = was; // `turn` is where the page last changed direction
    const offHeader = onScrollFrame((vh, jumped) => {
      const y = clamp(scrollY, 0, end(vh)); // leaves out the rubber band at either end
      if (jumped) turn = y;
      else if ((y - was) * (was - turn) < 0) turn = was;
      was = y;
      // On phones and tablets, tuck the header away while reading; scrolling up a little brings it back
      if (!small.matches || y < 80 || y < turn - 12) setHidden(false);
      else if (y > turn + 24) setHidden(true);
      setPast(!!hero && hero.getBoundingClientRect().bottom < vh * 0.9);
    });
    const offBar = follow(
      (vh) => clamp01(scrollY / end(vh)),
      (p) => { if (barRef.current) barRef.current.style.clipPath = `inset(0 ${(100 - p * 100).toFixed(2)}% 0 0)`; },
    );
    return () => { offHeader(); offBar(); };
  }, []);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) setActive(e.target.id === 'top' ? '' : e.target.id); }),
      { rootMargin: '-45% 0px -50% 0px' },
    );
    ['top', ...NAV.map((n) => n.id)].forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, []);

  // Slide the marker under the active link
  useEffect(() => {
    const mark = markRef.current;
    const list = listRef.current;
    if (!mark || !list) return;
    const place = () => {
      const a = list.querySelector<HTMLElement>('[aria-current]');
      mark.style.opacity = a ? '1' : '0';
      if (a) mark.style.transform = `translateX(${a.offsetLeft + 12}px) scaleX(${(a.offsetWidth - 24) / 100})`;
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(list);
    return () => ro.disconnect();
  }, [active]);

  // While the menu is open: lock scroll, close on Escape, keep focus out of the page behind
  useEffect(() => {
    if (!open) return;
    const behind = ['main', 'footer'].map((id) => document.getElementById(id));
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    const wide = matchMedia('(min-width: 1024px)');
    const onWide = () => { if (wide.matches) setOpen(false); };
    behind.forEach((el) => { if (el) el.inert = true; });
    const unlock = lockPage();
    addEventListener('keydown', onKey);
    wide.addEventListener('change', onWide);
    return () => {
      behind.forEach((el) => { if (el) el.inert = false; });
      unlock();
      removeEventListener('keydown', onKey);
      wide.removeEventListener('change', onWide);
    };
  }, [open]);

  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
  const go = (id: string) => goTo(id, () => setOpen(false));

  return (
    <header
      data-menu={open || undefined}
      className={`site-header fixed top-0 inset-x-0 z-50 pt-[env(safe-area-inset-top)] transition-transform duration-500 ease-glide ${hidden && !open ? '-translate-y-full' : ''}`}
    >
      <div className={`absolute inset-0 -z-10 transition-opacity duration-500 ${open ? 'bg-bg' : 'bg-bg/85 backdrop-blur-md'} ${past || open ? '' : 'opacity-0'}`} aria-hidden="true" />
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 btn btn-primary z-10">Skip to content</a>

      <div className="site-bar mx-auto max-w-[1240px] px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
        <a href="#top" onClick={(e) => { e.preventDefault(); go('top'); }} className="group flex items-center gap-3 min-h-11 text-fg" aria-label={`${PROFILE.name}, back to top`}>
          <Logo className="w-6 h-6 text-hot transition-transform duration-500 ease-out-expo group-hover:rotate-90" />
          <span className={`display text-small pt-0.5 max-[359px]:hidden transition duration-500 ease-out-expo ${past || open ? '' : 'opacity-0 -translate-x-2'}`}>{PROFILE.name}</span>
        </a>

        <nav aria-label="Primary" className="hidden lg:block">
          <ul ref={listRef} className="relative flex items-center text-small">
            {NAV.map((n) => (
              <li key={n.id}>
                <a
                  href={`#${n.id}`}
                  onClick={(e) => { e.preventDefault(); go(n.id); }}
                  aria-current={active === n.id ? 'true' : undefined}
                  className={`flex items-center h-11 px-3 transition-colors ${active === n.id ? 'text-fg' : 'text-muted hover:text-fg'}`}
                >
                  {n.label}
                </a>
              </li>
            ))}
            <li aria-hidden="true" className="absolute left-0 bottom-1.5 pointer-events-none">
              <span ref={markRef} className="block w-[100px] h-0.5 rounded-full bg-hot origin-left opacity-0 transition duration-500 ease-out-expo" />
            </li>
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <ViewToggle className="hidden xl:inline-flex" />
          <button type="button" onClick={onOpenPalette} className="hidden sm:inline-flex btn btn-icon" aria-label="Search and commands" title={`Search and commands (${isMac ? '⌘' : 'Ctrl'} K)`}>
            <Search size={17} strokeWidth={1.75} />
          </button>
          <ThemeToggle />
          <a href={PROFILE.cv} download className="hidden sm:inline-flex btn btn-ghost h-11 px-4 text-sm" aria-label="Download CV (PDF)">
            <Download size={16} strokeWidth={1.75} /> CV
          </a>
          <button
            type="button"
            className="lg:hidden btn btn-icon"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
          >
            {open ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </div>

      {/* How far through the page you are, on the same scale as everything else */}
      <div ref={barRef} className="absolute inset-x-0 bottom-0 h-0.5" style={{ background: 'var(--scale)', clipPath: 'inset(0 100% 0 0)' }} aria-hidden="true" />

      {menuThere && (
        <div id="mobile-menu" inert={!open} className={`lg:hidden ${open ? 'fade-in' : 'leaving'} h-[calc(100dvh-4rem-env(safe-area-inset-top))] overflow-y-auto overscroll-contain bg-bg`}>
          <nav aria-label="Mobile" className="min-h-full flex flex-col px-5 sm:px-8 pt-3 pb-safe">
            <ul>
              {NAV.map((n, i) => (
                <li key={n.id} className="border-b border-line">
                  <a
                    href={`#${n.id}`}
                    onClick={(e) => { e.preventDefault(); go(n.id); }}
                    style={{ animationDelay: `${i * 40}ms` }}
                    className={`rise display flex items-center h-[4.1rem] text-[2rem] ${active === n.id ? 'text-hot' : 'text-fg'}`}
                  >
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex items-center justify-between gap-3">
              <span className="text-small text-muted">Level of detail</span>
              <ViewToggle />
            </div>
            <div className="mt-auto pt-6 pb-2 grid grid-cols-[1fr_auto_auto_auto] gap-2">
              <a href={PROFILE.cv} download className="btn btn-primary"><Download size={17} /> Download CV</a>
              <button type="button" onClick={() => { setOpen(false); onOpenPalette(); }} className="btn btn-icon w-12 h-12" aria-label="Search and commands"><Search size={18} /></button>
              <a href={PROFILE.github} target="_blank" rel="noopener noreferrer" className="btn btn-icon w-12 h-12" aria-label="GitHub profile"><GithubIcon width={19} height={19} /></a>
              <a href={PROFILE.linkedin} target="_blank" rel="noopener noreferrer" className="btn btn-icon w-12 h-12" aria-label="LinkedIn profile"><LinkedinIcon width={18} height={18} /></a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
