import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { createFan, type FanLayout } from './fan';
import { createLoop } from './loop';
import { MAX_OBS } from './posterior';
import { isStill } from './motion';

export interface DataPoint { id: number; t: number; y: number }
export interface FieldHandle {
  /** what-if preview under the pointer; null lets go */
  hover(p: { t: number; y: number } | null): void;
  /** 0 = chart, 1 = inside the fan */
  flight(v: number): void;
}

interface Spring { id: number; t: number; y: number; s: number; to: number }
/** What the drawing loop exposes to React once it is running */
interface FieldApi extends FieldHandle {
  layout(l: FanLayout): void;
  points(p: DataPoint[]): void;
  dark(d: boolean): void;
}

const ease = (v: number) => 1 - Math.pow(1 - v, 3);
const OPENING = 2.1; // seconds until the fan is fully open

export default function FutureField({ ref, layout, points, dark, className = '' }: {
  ref?: Ref<FieldHandle>;
  layout: FanLayout | null;
  points: DataPoint[];
  dark: boolean;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const api = useRef<FieldApi>({ layout() {}, points() {}, dark() {}, hover() {}, flight() {} });

  useImperativeHandle(ref, () => ({
    hover: (p) => api.current.hover(p),
    flight: (v) => api.current.flight(v),
  }), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const fan = createFan(canvas, innerWidth < 700 ? 260 : 440);
    if (!fan) return;

    let box: FanLayout | null = null;
    let time = 20, intro = 0, dirty = true, isDark = true, flight = 0, held = 1;
    const springs: Spring[] = [];
    const hover: Spring & { tx: number; ty: number } = { id: -1, t: 0, y: 0, s: 0, to: 0, tx: 0, ty: 0 };

    const frame = (gone: number, drift: boolean) => {
      const dt = Math.min(0.05, gone);
      const still = isStill();
      if (still || fan.flat) intro = OPENING; else intro += Math.min(0.2, gone); // the opening takes the same time on slow devices
      if (drift) time += dt;

      // Ease data points in and out
      let moving = false;
      const k = still ? 1 : 1 - Math.exp(-dt * 7.5);
      for (const p of [...springs, hover]) {
        if (Math.abs(p.to - p.s) > 0.002) { p.s += (p.to - p.s) * k; moving = true; } else if (p.s !== p.to) { p.s = p.to; moving = true; }
      }
      if (hover.s > 0) {
        const f = still ? 1 : 1 - Math.exp(-dt * 14);
        const dx = hover.tx - hover.t, dy = hover.ty - hover.y;
        if (Math.abs(dx) + Math.abs(dy) > 0.0008) { hover.t += dx * f; hover.y += dy * f; moving = true; }
      }
      for (let i = springs.length - 1; i >= 0; i--) if (springs[i].to === 0 && springs[i].s < 0.01) springs.splice(i, 1);
      // Flying in, the data points let go and the whole range opens up
      const hold = 1 - Math.min(1, flight * 2.2);
      const obs = [...springs.slice(-MAX_OBS + 1), ...(hover.s > 0 ? [hover] : [])].map((p) => ({ t: p.t, y: p.y, s: p.s * hold }));
      if (moving || dirty || hold !== held) { fan.posterior.update(obs); fan.sync(); held = hold; }

      fan.draw({
        time,
        open: ease(Math.min(1, Math.max(0, (intro - 0.5) / 1.5))),
        flight,
        dark: isDark,
        obs,
      });
      dirty = false;
      return moving || intro < OPENING;
    };

    const loop = createLoop(canvas, {
      frame,
      resize: (share) => {
        // Cap the drawing buffer so 4K screens stay smooth
        if (box) fan.resize(box, share * Math.min(devicePixelRatio || 1, 2, Math.sqrt(5.5e6 / (box.w * box.h))));
      },
      warm: () => { if (!fan.flat) fan.draw({ time, open: 0.01, flight: 0, dark: isDark, obs: [] }); },
    });
    const redraw = () => { dirty = true; loop.wake(); };

    api.current = {
      layout: (l) => { box = l; dirty = true; loop.size(); },
      points: (ps) => {
        for (const s of springs) if (!ps.some((p) => p.id === s.id)) s.to = 0;
        for (const p of ps) {
          if (springs.some((s) => s.id === p.id)) continue;
          // A click pins the point already being previewed, so take over from the preview
          const from = hover.s > 0.5 && Math.abs(hover.t - p.t) < 0.05 ? hover.s : 0;
          if (from) { hover.s = 0; hover.to = 0; }
          springs.push({ ...p, s: from, to: 1 });
        }
        redraw();
      },
      dark: (v) => { isDark = v; redraw(); },
      hover: (p) => {
        if (!p) hover.to = 0;
        else {
          if (hover.s < 0.02) { hover.t = p.t; hover.y = p.y; }
          hover.tx = p.t; hover.ty = p.y; hover.to = 1;
        }
        loop.wake();
      },
      flight: (v) => {
        if (fan.flat) { canvas.style.opacity = String(1 - v); return; } // no camera in the plain version, it just fades
        if (v !== flight) { flight = v; loop.wake(); }
      },
    };
    return () => loop.stop();
  }, []);

  useEffect(() => { api.current.dark(dark); }, [dark]);
  useEffect(() => { if (layout) api.current.layout(layout); }, [layout]);
  useEffect(() => { api.current.points(points); }, [points]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
