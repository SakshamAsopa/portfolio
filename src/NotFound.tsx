import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import FutureField from './fx/FutureField';
import type { FanLayout } from './fx/fan';
import { useTheme } from './useTheme';
import { Opening } from './ui';

export default function NotFound() {
  const { pathname } = useLocation();
  const { isDark } = useTheme();
  const box = useRef<HTMLElement>(null);
  const [layout, setLayout] = useState<FanLayout | null>(null);

  useEffect(() => {
    const title = document.title;
    window.scrollTo(0, 0);
    document.title = 'Page not found | Saksham Asopa';
    return () => { document.title = title; };
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth, h = el.clientHeight;
      setLayout({ w, h, nowX: -w * 0.02, nowY: h * 0.98, len: w * 1.06, rise: h * 0.5, amp: h * 0.2, drop: 0 });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <main ref={box} className="relative min-h-dvh bg-bg text-fg flex items-center px-5 sm:px-8 overflow-hidden">
      <FutureField layout={layout} points={[]} dark={isDark} className="absolute inset-0 w-full h-full opacity-60" />
      <div className="absolute top-3 right-5"><ThemeToggle /></div>
      <div className="relative isolate mx-auto w-full max-w-[1176px]">
        {/* keeps the words readable where the fan runs behind them */}
        <div className="absolute -z-10 -inset-x-6 -inset-y-8 max-w-[44rem] bg-bg/75 blur-2xl" aria-hidden="true" />
        <p className="text-body text-muted">Error 404</p>
        <h1 aria-label="Outside the forecast range." className="display t-xl mt-4 max-w-[12ch]"><Opening text="Outside the forecast range." onLoad /></h1>
        <p className="mt-6 max-w-[44ch] text-lg leading-relaxed text-muted">
          There is no page at <span className="font-mono text-[0.92em] text-fg break-all">{pathname}</span>. It may have moved, or the link may have a typo.
        </p>
        <Link to="/" className="btn btn-primary mt-9"><ArrowLeft size={17} /> Back to the home page</Link>
      </div>
    </main>
  );
}
