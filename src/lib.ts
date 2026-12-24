import { flushSync } from 'react-dom';

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let transitions = 0;

/**
 * Animate a state change with the View Transitions API where it exists; otherwise just apply it.
 * `around` can wrap the update, e.g. to correct the scroll position before the new frame is captured.
 */
export function withTransition(
  kind: 'theme' | 'view' | 'travel',
  update: () => void,
  origin?: { x: number; y: number },
  around: (run: () => void) => void = (run) => run(),
) {
  const root = document.documentElement;
  const apply = () => { root.toggleAttribute('data-vt-new', true); around(() => flushSync(update)); };
  if (typeof document.startViewTransition !== 'function' || prefersReducedMotion() || root.hasAttribute('data-still')) {
    around(() => flushSync(update));
    return;
  }
  const mine = ++transitions; // a newer one may take over before this one ends
  root.dataset.vt = kind;
  root.removeAttribute('data-vt-new');
  root.style.setProperty('--vx', origin ? `${origin.x}px` : '50%');
  root.style.setProperty('--vy', origin ? `${origin.y}px` : '0px');
  const t = document.startViewTransition(apply);
  const done = () => { if (mine === transitions) { delete root.dataset.vt; root.removeAttribute('data-vt-new'); } };
  t.ready.catch(() => {}); // skipped, e.g. by the next one
  t.finished.then(done, done);
}

export const centreOf = (el: Element) => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};
