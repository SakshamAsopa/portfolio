import { useEffect, useRef, useState } from 'react';
import { Download, Menu, Search, X } from 'lucide-react';
import { NAV, PROFILE } from './data';
import ThemeToggle from './ThemeToggle';
import ViewToggle from './ViewToggle';
import { goTo } from './lib';

export default function Nav({ onOpenPalette }: { onOpenPalette: () => void }) {
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<string>('');
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);

  // Scroll progress + "scrolled" border, rAF-throttled
  useEffect(() => {
    let raf = 0;
    let lastY = scrollY;
    const small = matchMedia('(max-width: 1023px)');
    const update = () => {
      raf = 0;
      // On phones and tablets, tuck the header away while reading and bring it back on any upward scroll
      const y = scrollY;
      if (small.matches) {
        if (y < 80 || y < lastY - 6) setHidden(false);
        else if (y > lastY + 6) setHidden(true);
      } else setHidden(false);
      lastY = y;
      const max = document.documentElement.scrollHeight - innerHeight;
      const p = max > 0 ? scrollY / max : 0;
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
      setScrolled(scrollY > 8);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    return () => { removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); cancelAnimationFrame(raf); };
  }, []);

  // Active section
  useEffect(() => {
    const els = NAV.map((n) => document.getElementById(n.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => { if (e.isIntersecting) setActive(e.target.id); });
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    els.forEach((el) => io.observe(el));
    const hero = document.getElementById('top');
    const heroIo = new IntersectionObserver(([e]) => { if (e.isIntersecting) setActive(''); }, { rootMargin: '-45% 0px -50% 0px' });
    if (hero) heroIo.observe(hero);
    return () => { io.disconnect(); heroIo.disconnect(); };
  }, []);

  // Lock scroll & close on Escape while the mobile sheet is open
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.body.style.overflow = 'hidden';
    addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = ''; removeEventListener('keydown', onKey); };
  }, [open]);

  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

  const nav = (id: string) => { setOpen(false); goTo(id); };

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-[background-color,border-color,transform] duration-300 ${scrolled || open ? 'bg-bg/80 backdrop-blur-xl border-b border-line' : 'border-b border-transparent'} ${hidden && !open ? '-translate-y-full' : ''}`}
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 btn btn-primary z-10">Skip to content</a>

      <div className="mx-auto max-w-6xl px-5 sm:px-8 h-16 flex items-center justify-between gap-4 pt-[env(safe-area-inset-top)] box-content">
        <a href="#top" onClick={(e) => { e.preventDefault(); nav('top'); }} className="group flex items-center gap-2 font-mono text-sm text-fg" aria-label={`${PROFILE.name}, back to top`}>
          <span className="text-accent">~/</span>
          <span>saksham</span>
          <span className="caret inline-block w-2 h-4 bg-accent translate-y-[1px]" aria-hidden="true" />
        </a>

        <nav aria-label="Primary" className="hidden lg:block">
          <ul className="flex items-center gap-1 font-mono text-[13px]">
            {NAV.map((n, i) => (
              <li key={n.id}>
                <a
                  href={`#${n.id}`}
                  onClick={(e) => { e.preventDefault(); nav(n.id); }}
                  aria-current={active === n.id ? 'true' : undefined}
                  className={`relative px-3 py-2 rounded-md transition-colors ${active === n.id ? 'text-fg' : 'text-muted hover:text-fg'}`}
                >
                  <span className={active === n.id ? 'text-accent' : 'text-faint'}>0{i + 1}.</span>
                  {n.label}
                  {active === n.id && <span className="absolute left-3 right-3 -bottom-[13px] h-px bg-accent" aria-hidden="true" />}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenPalette}
            className="hidden sm:inline-flex btn btn-ghost h-10 px-3 text-muted hover:text-fg gap-3 font-normal"
            aria-label="Open command palette"
          >
            <Search size={15} strokeWidth={1.75} />
            <span className="text-[13px]">Search</span>
            <span className="flex gap-1"><kbd>{isMac ? '⌘' : 'Ctrl'}</kbd><kbd>K</kbd></span>
          </button>
          <a href={PROFILE.cv} download className="hidden sm:inline-flex btn btn-ghost h-10 px-3 text-[13px]" aria-label="Download CV (PDF)">
            <Download size={15} strokeWidth={1.75} /> CV
          </a>
          <ThemeToggle />
          <button
            type="button"
            className="lg:hidden btn btn-icon"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* progress */}
      <div ref={barRef} className="absolute left-0 right-0 bottom-[-1px] h-px origin-left bg-accent" style={{ transform: 'scaleX(0)' }} aria-hidden="true" />

      {open && (
        <div id="mobile-menu" className="lg:hidden fade-in border-t border-line bg-bg h-[calc(100dvh-4rem-env(safe-area-inset-top))] overflow-y-auto overscroll-contain">
          <nav aria-label="Mobile" className="px-5 pt-4 pb-10">
            <ul className="space-y-1">
              {NAV.map((n, i) => (
                <li key={n.id}>
                  <a
                    href={`#${n.id}`}
                    onClick={(e) => { e.preventDefault(); nav(n.id); }}
                    style={{ animationDelay: `${i * 35}ms` }}
                    className={`rise flex items-center gap-4 py-4 border-b border-line text-[1.7rem] font-medium tracking-tight ${active === n.id ? 'text-accent' : 'text-fg'}`}
                  >
                    <span className="font-mono text-sm text-faint w-6">0{i + 1}</span>
                    <span className="flex-1">{n.label}</span>
                    <span className="text-faint text-base" aria-hidden="true">→</span>
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex items-center justify-between gap-3">
              <span className="text-sm text-muted">Detail level</span>
              <ViewToggle />
            </div>
            <a href={PROFILE.cv} download className="btn btn-primary w-full h-12 mt-6"><Download size={16} /> Download CV</a>
            <button type="button" onClick={() => { setOpen(false); onOpenPalette(); }} className="btn btn-ghost w-full h-12 mt-3">
              <Search size={16} /> Search & commands
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
