import { useEffect } from 'react';
import { isStill } from './motion';
import { isCalm } from './pace';

/* Everything that moves with the page, in one loop:
     1. the page glides to where the mouse wheel or a link sent it
     2. everyone who cares reads the new layout
     3. scroll-linked pictures ease towards their new value and write their styles
   Reading before writing keeps the browser from laying the page out more than once a frame,
   and the loop sleeps as soon as everything has settled. */

type Listener = (vh: number, jumped: boolean) => void;
interface Spring { at: number; to: number; speed: number }
interface Follower extends Spring { read: (vh: number) => number; write: (v: number) => void }

const listeners = new Set<Listener>();
const followers = new Set<Follower>();
let raf = 0, last = 0, awake = false, pxPerSecond = 0, lastY = 0;

export const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
export const clamp01 = (v: number) => clamp(v, 0, 1);

/** One step of a critically damped spring: no overshoot, and the same motion at 60, 90 or 144 frames a second */
function ease(s: Spring, rate: number, dt: number) {
  const gap = s.at - s.to, push = s.speed + gap * rate, fade = Math.exp(-rate * dt);
  s.at = s.to + (gap + push * dt) * fade;
  s.speed = (s.speed - push * rate * dt) * fade;
}

/** Brings everything in line with the scroll position. True while something is still easing. */
function update(dt: number, jumped: boolean) {
  const vh = innerHeight, y = scrollY, snap = jumped || isStill();
  pxPerSecond = jumped ? 0 : pxPerSecond + (Math.abs(y - lastY) / dt - pxPerSecond) * Math.min(1, dt * 14);
  lastY = y;
  let moving = false;
  listeners.forEach((f) => f(vh, jumped));
  followers.forEach((f) => { f.to = f.read(vh); });
  followers.forEach((f) => {
    if (f.at === f.to) return;
    const there = Math.abs(f.to - f.at) < 0.0004 && Math.abs(f.speed) < 0.004;
    if (snap || there || Number.isNaN(f.at)) { f.at = f.to; f.speed = 0; } else { ease(f, 10, dt); moving = true; }
    f.write(f.at);
  });
  return moving;
}

function frame(now: number) {
  raf = 0;
  const dt = awake ? clamp((now - last) / 1000, 0.001, 0.25) : 1 / 60;
  last = now;
  const gliding = glide(dt);
  awake = update(dt, false) || gliding;
  if (awake) request();
}
const request = () => { if (!raf) raf = requestAnimationFrame(frame); };

function join() {
  if (listeners.size + followers.size === 1) {
    addEventListener('scroll', request, { passive: true });
    addEventListener('resize', request);
  }
  request();
}
function leave() {
  if (listeners.size + followers.size) return;
  removeEventListener('scroll', request);
  removeEventListener('resize', request);
  cancelAnimationFrame(raf);
  raf = 0;
  page = null;
}

/** Runs once per frame while the page moves. Only for reading the layout and setting state. */
export function onScrollFrame(f: Listener) {
  listeners.add(f);
  join();
  return () => { listeners.delete(f); leave(); };
}

/** Follows a number (0…1) that depends on the scroll position. Easing towards it turns wheel steps and flicks into one motion. */
export function follow(read: Follower['read'], write: Follower['write']) {
  const f: Follower = { read, write, at: NaN, to: 0, speed: 0 };
  followers.add(f);
  join();
  return () => { followers.delete(f); leave(); };
}

const painted = new WeakMap<HTMLElement, string>();
/**
 * Fades and moves an element, but only writes what has really changed. Every write makes the browser
 * work out that element's styles again, and a CSS variable would do so for everything inside it too.
 */
export function paint(el: HTMLElement, opacity: number, transform = '') {
  const o = clamp01(opacity).toFixed(3), next = o + transform;
  if (painted.get(el) === next) return;
  painted.set(el, next);
  el.style.opacity = o;
  if (transform) el.style.transform = transform;
}

/** Holds the page still while a menu or dialog is open. Returns the function that lets go. */
export function lockPage() {
  document.documentElement.setAttribute('data-locked', '');
  return () => document.documentElement.removeAttribute('data-locked');
}

/** How fast the page is moving, in pixels per second */
export const scrollSpeed = () => (performance.now() - last < 150 ? pxPerSecond : 0);

/* ─── The page's own motion ─────────────────────────────────── */

let page: { next: (dt: number) => number; to: number; seen: number } | null = null;

function glide(dt: number) {
  if (!page) return false;
  // A key, the scroll bar or the browser moved the page in the meantime: they win
  if (Math.abs(scrollY - page.seen) > 1) { page = null; return false; }
  const y = page.next(dt);
  scrollTo({ top: y, behavior: 'instant' });
  page.seen = scrollY;
  if (y === page.to) page = null;
  return true;
}

/** Carries the page to a position with a soft start and a soft landing. Longer ways take a little longer. */
export function glideTo(to: number) {
  const from = scrollY, ms = clamp(480 + Math.abs(to - from) * 0.42, 480, 1250);
  let t = 0;
  const next = (dt: number) => {
    const k = Math.min(1, (t += dt * 1000) / ms);
    return k < 1 ? from + (to - from) * k * k * (3 - 2 * k) : to;
  };
  page = { next, to, seen: from };
  request();
}

/** Puts the page somewhere at once, with everything that follows the scroll already in place */
export function jumpTo(to: number) {
  page = null;
  scrollTo({ top: to, behavior: 'instant' });
  update(1 / 60, true);
}

const wheel: Spring = { at: 0, to: 0, speed: 0 };
const roll = (dt: number) => {
  ease(wheel, 13, dt);
  if (Math.abs(wheel.to - wheel.at) < 0.5 && Math.abs(wheel.speed) < 30) wheel.at = wheel.to;
  return wheel.at;
};

/** Is there something under the pointer that scrolls by itself and still can, like the terminal? */
function scrollsInside(from: Element | null, dy: number) {
  for (let el = from; el && el !== document.body; el = el.parentElement) {
    if (el.scrollHeight <= el.clientHeight + 1 || !/auto|scroll/.test(getComputedStyle(el).overflowY)) continue;
    if (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
  }
  return false;
}

/**
 * Turns the steps of a mouse wheel into one continuous movement over the same distance.
 * Trackpads, touch screens, keys and the scroll bar already move smoothly and stay with the browser.
 * So does everything when motion is off or the device is too slow to do this well.
 */
export function useWheelGlide() {
  useEffect(() => {
    if (/Mac|iPhone|iPad/.test(navigator.platform)) return; // these shape wheel movement themselves
    let inside = -1000;
    const onWheel = (e: WheelEvent) => {
      // A notched wheel reports multiples of 120, a trackpad three times the pixels it moves
      const { wheelDeltaY: notch = 0 } = e as WheelEvent & { wheelDeltaY?: number };
      if (!notch || notch % 120 || notch === -3 * e.deltaY || e.deltaX || e.deltaMode) return;
      if (!e.cancelable || e.defaultPrevented || e.ctrlKey || e.shiftKey || isStill() || isCalm()) return;
      if (document.documentElement.hasAttribute('data-locked')) return;
      if (e.timeStamp - inside < 400 || scrollsInside(e.target as Element, e.deltaY)) { inside = e.timeStamp; return; }

      const rolling = page?.next === roll;
      if (!rolling) Object.assign(wheel, { at: scrollY, to: scrollY, speed: 0 });
      else if ((wheel.to - wheel.at) * e.deltaY < 0) wheel.to = wheel.at; // turned around: answer at once
      const to = clamp(wheel.to + e.deltaY, 0, document.documentElement.scrollHeight - innerHeight);
      if (!rolling && to === wheel.to) return; // already at the end
      e.preventDefault();
      wheel.to = to;
      page = { next: roll, to, seen: scrollY };
      request();
    };
    const stop = () => { page = null; };
    addEventListener('wheel', onWheel, { passive: false });
    addEventListener('pointerdown', stop);
    addEventListener('keydown', stop);
    return () => {
      removeEventListener('wheel', onWheel);
      removeEventListener('pointerdown', stop);
      removeEventListener('keydown', stop);
    };
  }, []);
}
