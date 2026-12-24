import { useCallback, useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import Nav from './Nav';
import MobileBar from './MobileBar';
import CommandPalette from './CommandPalette';
import Playground from './Playground';
import Hero from './sections/Hero';
import About from './sections/About';
import Experience from './sections/Experience';
import Projects from './sections/Projects';
import Stack from './sections/Stack';
import Contact from './sections/Contact';
import Footer from './sections/Footer';
import { SectionHeader } from './ui';
import { usePresence } from './fx/motion';
import { useReveal } from './fx/reveal';
import { useWheelGlide } from './fx/scroll';
import { startAt } from './fx/travel';

export default function App() {
  const [palette, setPalette] = useState(false);
  const [toast, setToast] = useState({ text: '', on: false }); // the text stays while it fades out
  const toastTimer = useRef<number>(0);
  const paletteThere = usePresence(palette);
  const toastThere = usePresence(toast.on);

  useReveal();
  useWheelGlide();

  const showToast = useCallback((text: string) => {
    setToast({ text, on: true });
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast({ text, on: false }), 2400);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette((p) => !p); }
      else if (e.key === '/' && !palette) {
        if ((e.target as HTMLElement).closest('input, textarea, [contenteditable="true"]')) return;
        e.preventDefault();
        setPalette(true);
      }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [palette]);

  // Honour a #hash on first load (content renders after the browser's own jump)
  useEffect(() => {
    const id = location.hash.slice(1);
    if (id) setTimeout(() => startAt(id), 60);
  }, []);

  return (
    <div className="min-h-screen bg-bg text-fg">
      <Nav onOpenPalette={() => setPalette(true)} />
      <main id="main" tabIndex={-1} className="outline-none">
        <Hero />
        <About />
        <Experience />
        <Projects />
        <section id="demo" data-anchor className="relative py-24 sm:py-36">
          <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
            <SectionHeader title="Try the models." lede="Change the inputs and watch the forecast, the budget or the risk score respond, with a plain-language takeaway each time." />
            <Playground />
          </div>
        </section>
        <Stack />
        <Contact onToast={showToast} />
      </main>
      <Footer />
      <MobileBar />

      {paletteThere && <CommandPalette open={palette} onClose={() => setPalette(false)} onToast={showToast} />}

      <div aria-live="polite" className="fixed bottom-24 lg:bottom-6 inset-x-4 z-[110] flex justify-center pointer-events-none">
        {toastThere && (
          <div className={`${toast.on ? 'palette-in' : 'leaving'} flex items-center gap-2.5 rounded-[14px] bg-fg px-4 py-3 text-small font-medium text-bg shadow-2xl`}>
            <Check size={17} /> {toast.text}
          </div>
        )}
      </div>
    </div>
  );
}
