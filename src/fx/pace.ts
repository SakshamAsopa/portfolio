/* How much drawing this device can keep up with. Learnt from real frames and shared by every canvas.
     0  everything
     1  fewer pixels
     2  calm: half the pixels while something moves, a sharp still picture when nothing does,
        and the mouse wheel goes back to the browser */
let level = 0;
let software = false; // no graphics card: calm for good
let since = 0; // when the level last changed
let patience = 1000; // how long things have to go well before trying more again; grows with every setback

const PIXELS = [1, 0.7, 0.5];

function setLevel(to: number) {
  if (to > level) patience *= 3;
  level = to;
  since = performance.now();
}
/** Milliseconds until it is worth trying more again */
export const nextTry = () => (software ? Infinity : Math.max(0, since + patience - performance.now()));

export function isCalm() {
  if (level === 2 && !nextTry()) setLevel(1);
  return level === 2;
}
/** Share of the full resolution to draw at while the picture is moving */
export const pixels = () => PIXELS[level];

let ms = 0, frames = 0, late = 0, veryLate = 0; // of the stretch being judged

/** Report the time between two drawn frames. More than half a second of mostly late ones lowers the level; one hiccup does not. */
export function noteFrame(gap: number) {
  if (level === 2 || gap > 250) return; // nothing left to save, or the tab was in the background
  ms += gap;
  frames++;
  if (gap > (level ? 30 : 22)) late++; // below 45 frames a second, or 33 once pixels have been saved
  if (gap > 40) veryLate++;
  if (ms < 600) return;
  if (veryLate > frames * 0.6) setLevel(2);
  else if (late > frames * 0.6) setLevel(level + 1);
  else if (level && !nextTry()) setLevel(level - 1);
  ms = frames = late = veryLate = 0;
}

/** A WebGL2 context. Without a usable graphics card the browser draws on the processor, so start calm. */
export function openGl(canvas: HTMLCanvasElement, antialias: boolean) {
  const options: WebGLContextAttributes = { alpha: true, antialias, premultipliedAlpha: true, powerPreference: 'low-power' };
  const gl = canvas.getContext('webgl2', { ...options, failIfMajorPerformanceCaveat: true });
  if (gl) return gl;
  software = true;
  setLevel(2);
  return canvas.getContext('webgl2', options);
}
