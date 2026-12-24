import { useEffect, useState } from 'react';
import { Download, Mail } from 'lucide-react';
import { PROFILE } from './data';
import { goTo } from './fx/travel';

/**
 * Thumb-reach action bar for phones. Appears once the hero is out of view,
 * steps aside when the contact section (which has the same actions) is on screen.
 */
export default function MobileBar() {
  const [pastHero, setPastHero] = useState(false);
  const [atContact, setAtContact] = useState(false);

  useEffect(() => {
    const ios: IntersectionObserver[] = [];
    const watch = (id: string, set: (v: boolean) => void, options: IntersectionObserverInit) => {
      const el = document.getElementById(id);
      if (!el) return;
      const io = new IntersectionObserver(([e]) => set(e.isIntersecting), options);
      io.observe(el);
      ios.push(io);
    };
    watch('top', (v) => setPastHero(!v), {});
    watch('contact', setAtContact, { threshold: 0.05 });
    return () => ios.forEach((io) => io.disconnect());
  }, []);

  const show = pastHero && !atContact;

  return (
    <div
      className={`thumb-bar lg:hidden short:hidden fixed inset-x-0 bottom-0 z-40 px-4 pt-6 pb-safe bg-gradient-to-t from-bg via-bg/90 to-transparent transition-transform duration-500 ease-glide ${show ? 'translate-y-0' : 'translate-y-full pointer-events-none'}`}
      inert={!show}
    >
      <div className="mx-auto max-w-md flex gap-2">
        <a href={PROFILE.cv} download className="btn btn-ghost flex-1 bg-bg-elev"><Download size={17} /> CV</a>
        <a href="#contact" onClick={(e) => { e.preventDefault(); goTo('contact'); }} className="btn btn-primary flex-[1.7]"><Mail size={17} /> Get in touch</a>
      </div>
    </div>
  );
}
