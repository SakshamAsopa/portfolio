import { useEffect } from 'react';
import { prefersReducedMotion } from '../lib';
import { clamp01, onScrollFrame, scrollSpeed } from './scroll';

const PENDING = '.reveal:not(.is-in), .reveal-title:not(.is-in)';
const pending = () => document.querySelectorAll<HTMLElement>(PENDING);

function show(el: HTMLElement, time: number) {
  if (el.classList.contains('is-in')) return;
  el.style.setProperty('--time', time.toFixed(2));
  el.classList.add('is-in');
}

/** For page changes that bring their own motion: what is on screen is simply there. Headlines may still open. */
export function showVisible(headlines = 0) {
  const seen = [...pending()].filter((el) => el.getBoundingClientRect().top < innerHeight);
  seen.forEach((el) => show(el, el.classList.contains('reveal-title') ? headlines : 0));
}

/**
 * Adds .is-in to .reveal elements as they come into view. At reading speed they play their full motion.
 * The faster the page moves, the shorter it gets (`--time` scales it) and the further below the screen
 * it starts, so even a quick flick arrives at text instead of at empty space. What a jump has gone past
 * is there at once, so scrolling back up finds everything in place.
 */
export function useReveal() {
  useEffect(() => {
    const reduce = prefersReducedMotion();
    const near = new Set<HTMLElement>(); // still hidden, at most one screen away

    const check = (vh: number) => {
      const speed = scrollSpeed(), time = clamp01(1.1 - speed / 2700);
      const edge = vh * 0.95 + Math.max(0, speed - 200) * 0.2;
      const due = [...near].map((el) => ({ el, top: el.getBoundingClientRect().top })).filter(({ top }) => top < edge);
      if (due.length) queueMicrotask(() => due.forEach(({ el, top }) => { // once everyone has read the layout
        near.delete(el);
        io.unobserve(el);
        show(el, top < 0 ? 0 : time);
      }));
    };
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => near[e.isIntersecting ? 'add' : 'delete'](e.target as HTMLElement));
      check(innerHeight);
    }, { rootMargin: '100% 0px' });

    const scan = () => pending().forEach((el) => { if (reduce) show(el, 0); else io.observe(el); });
    scan();
    const leave = onScrollFrame((vh, jumped) => { if (!jumped) check(vh); });
    // Content swapped in by the Business/Technical switch also needs revealing
    let raf = 0;
    const mo = new MutationObserver(() => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; scan(); }); });
    mo.observe(document.getElementById('root') ?? document.body, { childList: true, subtree: true });
    return () => { leave(); io.disconnect(); mo.disconnect(); cancelAnimationFrame(raf); };
  }, []);
}
