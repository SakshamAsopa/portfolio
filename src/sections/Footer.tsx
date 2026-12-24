import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { PROFILE } from '../data';
import { goTo } from '../fx/travel';
import { Logo } from '../ui';

const clock = () => new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: PROFILE.timezone }).format(new Date());

function LocalTime() {
  const [t, setT] = useState(clock);
  useEffect(() => { const id = setInterval(() => setT(clock()), 15000); return () => clearInterval(id); }, []);
  return <>{t}</>;
}

export default function Footer() {
  return (
    <footer id="footer" className="border-t border-line">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8 pt-10 pb-28 short:pb-12 lg:pb-12 grid gap-6 sm:grid-cols-[1fr_auto] items-end text-small leading-relaxed text-muted">
        <div>
          <p className="flex items-center gap-3 text-fg"><Logo className="w-5 h-5 text-hot" /> © {new Date().getFullYear()} {PROFILE.name}</p>
          <p className="mt-3 max-w-[60ch] text-faint">
            The colours are viridis, matplotlib’s default scale: the stronger the colour, the more likely. The lines are Brownian-motion samples drawn live in WebGL.
          </p>
        </div>
        <div className="flex items-center justify-between sm:justify-end gap-6">
          <p>It is <LocalTime /> in Kolkata</p>
          <button type="button" onClick={() => goTo('top')} className="btn btn-ghost h-11 px-4 text-sm">Back to top <ArrowUp size={16} /></button>
        </div>
      </div>
    </footer>
  );
}
