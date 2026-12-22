import { useEffect, useState } from 'react';
import { Download, Mail } from 'lucide-react';
import { PROFILE } from './data';
import { goTo } from './lib';

/**
 * Thumb-reach action bar for phones. Appears once the hero is out of view,
 * steps aside when the contact section (which has the same actions) is on screen.
 */
export default function MobileBar() {
  const [pastHero, setPastHero] = useState(false);
  const [atContact, setAtContact] = useState(false);

  useEffect(() => {
    const hero = document.getElementById('top');
    const contact = document.getElementById('contact');
    const ios: IntersectionObserver[] = [];
    if (hero) {
      const io = new IntersectionObserver(([e]) => setPastHero(!e.isIntersecting), { rootMargin: '-35% 0px 0px 0px' });
      io.observe(hero); ios.push(io);
    }
    if (contact) {
      const io = new IntersectionObserver(([e]) => setAtContact(e.isIntersecting), { threshold: 0.05 });
      io.observe(contact); ios.push(io);
    }
    return () => ios.forEach((io) => io.disconnect());
  }, []);

  const show = pastHero && !atContact;

  return (
    <div
      className={`lg:hidden fixed inset-x-0 bottom-0 z-40 px-4 pt-3 pb-safe bg-gradient-to-t from-bg via-bg/95 to-transparent transition-transform duration-300 ${show ? 'translate-y-0' : 'translate-y-full pointer-events-none'}`}
      aria-hidden={!show}
    >
      <div className="flex gap-2 rounded-2xl border border-line-strong bg-bg-elev/90 backdrop-blur-xl p-1.5 shadow-2xl">
        <a href={PROFILE.cv} download tabIndex={show ? 0 : -1} className="btn btn-ghost h-12 flex-1 border-transparent bg-transparent">
          <Download size={16} /> CV
        </a>
        <a
          href="#contact"
          tabIndex={show ? 0 : -1}
          onClick={(e) => { e.preventDefault(); goTo('contact'); }}
          className="btn btn-primary h-12 flex-[1.6]"
        >
          <Mail size={16} /> Get in touch
        </a>
      </div>
    </div>
  );
}
