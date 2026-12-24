import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { prefersReducedMotion } from '../lib';

/* One switch for all ambient motion. The hero has a pause button wired to this,
   and it is also in the command palette. OS-level reduced motion always wins. */

const KEY = 'saksham-portfolio-motion';
const subs = new Set<() => void>();
let paused = (() => { try { return localStorage.getItem(KEY) === 'off'; } catch { return false; } })();

const apply = () => document.documentElement.toggleAttribute('data-still', paused);
if (typeof document !== 'undefined') apply();

export const isStill = () => paused || prefersReducedMotion();

export function setPaused(v: boolean) {
  paused = v;
  try { localStorage.setItem(KEY, v ? 'off' : 'on'); } catch { /* storage unavailable */ }
  apply();
  subs.forEach((f) => f());
}

export function onMotionChange(f: () => void) {
  subs.add(f);
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', f);
  return () => { subs.delete(f); mq.removeEventListener('change', f); };
}

export const useStill = () => useSyncExternalStore(onMotionChange, isStill, () => false);

/** Keeps something on the page for a moment after it closes, so it can leave as smoothly as it came (`.leaving` in index.css) */
export function usePresence(open: boolean, ms = 180) {
  const [there, setThere] = useState(open);
  useEffect(() => {
    const t = setTimeout(() => setThere(open), open || isStill() ? 0 : ms);
    return () => clearTimeout(t);
  }, [open, ms]);
  return open || there;
}

export function useMedia(query: string) {
  const subscribe = useCallback((f: () => void) => {
    const mq = matchMedia(query);
    mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, [query]);
  return useSyncExternalStore(subscribe, () => matchMedia(query).matches, () => false);
}
