import { isStill, onMotionChange } from './motion';
import { isCalm, nextTry, noteFrame, pixels } from './pace';

interface Parts {
  /** Draws one frame, `dt` seconds after the last. `drift` is false when idle motion is off. Returns true while something moves. */
  frame: (dt: number, drift: boolean) => boolean;
  /** Sets the drawing buffer to this share of the full resolution */
  resize: (share: number) => void;
  /** Draws anything at all; runs once while nobody is looking, so the first real frame does not wait for the graphics driver */
  warm: () => void;
  /** Start this much before the canvas scrolls into view */
  margin?: string;
}

/**
 * Runs a canvas only while it is worth it: on screen, in a visible tab and with something moving.
 * Slow devices draw fewer pixels while things move, and one sharp picture when they rest.
 */
export function createLoop(canvas: HTMLCanvasElement, { frame, resize, warm, margin }: Parts) {
  let raf = 0, last = 0, age = 0, share = 1, timer = 0;
  let visible = false, ready = false, lost = false, sharp = false, drawn = false;

  const tick = (now: number) => {
    raf = 0;
    if (last) { age += now - last; if (age > 500) noteFrame(now - last); } // the first half second is start-up work
    const drift = !isStill() && !isCalm();
    const want = sharp ? 1 : pixels();
    sharp = false;
    if (want !== share) resize(share = want);
    const more = frame(last ? Math.min(0.25, (now - last) / 1000) : 0.016, drift) || drift;
    last = more ? now : 0;
    drawn = true;
    if (more) wake();
    else if (share < 1) timer = window.setTimeout(() => { sharp = true; wake(); }, 180);
    else if (!isStill() && nextTry() < 1e6) timer = window.setTimeout(wake, nextTry() + 20); // see if it goes better now
  };
  const wake = () => {
    if (raf || !visible || !ready || lost || document.hidden) return;
    clearTimeout(timer);
    raf = requestAnimationFrame(tick);
  };

  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    last = 0;
    if (visible) wake(); else { cancelAnimationFrame(raf); raf = 0; }
  }, { rootMargin: margin });
  io.observe(canvas);
  const onTab = () => { last = 0; wake(); };
  document.addEventListener('visibilitychange', onTab);
  const offMotion = onMotionChange(wake);
  const onLost = (e: Event) => { e.preventDefault(); lost = true; };
  canvas.addEventListener('webglcontextlost', onLost);
  const warmUp = window.setTimeout(() => { if (ready && !visible && !drawn && !lost) warm(); }, 2600);

  return {
    wake,
    /** Call when the full size is known or has changed */
    size() { ready = true; resize(share); wake(); },
    stop() {
      ready = false;
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      clearTimeout(warmUp);
      io.disconnect();
      offMotion();
      document.removeEventListener('visibilitychange', onTab);
      canvas.removeEventListener('webglcontextlost', onLost);
    },
  };
}
