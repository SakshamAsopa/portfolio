import { useEffect, useRef, type PointerEvent } from 'react';
import { createPoints, SCENES } from './points';
import { createLoop } from './loop';
import { isStill } from './motion';
import type { Scene } from '../data';

export default function PointScene({ scene, dark, onUnavailable, className = '' }: {
  scene: Scene; dark: boolean; onUnavailable: () => void; className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const live = useRef({ target: 0, dark: true, px: 0, py: 0, on: 0, onTo: 0, wake: () => {} });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const points = createPoints(canvas);
    if (!points) { onUnavailable(); return; }
    const s = live.current;
    const weights: [number, number, number] = [0, 0, 0];
    weights[s.target] = 1;
    const pointer = { x: 0, y: 0, on: 0 };
    const size = { w: 0, h: 0 };
    let time = 0;

    const frame = (gone: number, drift: boolean) => {
      const dt = Math.min(0.05, gone);
      const still = isStill();
      if (drift) time += dt;
      let moving = false;
      const k = still ? 1 : 1 - Math.exp(-dt * 3.4);
      for (let i = 0; i < 3; i++) {
        const to = i === s.target ? 1 : 0;
        if (Math.abs(to - weights[i]) > 0.001) { weights[i] += (to - weights[i]) * k; moving = true; } else weights[i] = to;
      }
      const f = still ? 1 : 1 - Math.exp(-dt * 8);
      if (Math.abs(s.onTo - pointer.on) > 0.004) { pointer.on += (s.onTo - pointer.on) * f; moving = true; } else pointer.on = s.onTo;
      if (Math.abs(s.px - pointer.x) + Math.abs(s.py - pointer.y) > 0.002) {
        pointer.x += (s.px - pointer.x) * f;
        pointer.y += (s.py - pointer.y) * f;
        moving = true;
      }
      points.draw({ time, weights, pointer, dark: s.dark });
      return moving;
    };
    const loop = createLoop(canvas, {
      frame,
      resize: (share) => points.resize(size.w, size.h, share * Math.min(devicePixelRatio || 1, 2)),
      warm: () => points.draw({ time, weights, pointer, dark: s.dark }),
      margin: '10% 0px',
    });
    s.wake = loop.wake;

    const ro = new ResizeObserver(([e]) => {
      size.w = e.contentRect.width;
      size.h = e.contentRect.height;
      if (size.w && size.h) loop.size();
    });
    ro.observe(canvas);
    return () => {
      ro.disconnect();
      loop.stop();
      s.wake = () => {};
    };
  }, [onUnavailable]);

  useEffect(() => {
    live.current.target = SCENES.indexOf(scene);
    live.current.dark = dark;
    live.current.wake();
  }, [scene, dark]);

  const onMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const s = live.current;
    s.px = ((e.clientX - r.left) / r.width) * 2 - 1;
    s.py = 1 - ((e.clientY - r.top) / r.height) * 2;
    s.onTo = 1;
    s.wake();
  };
  const onLeave = () => { live.current.onTo = 0; live.current.wake(); };

  return (
    <canvas
      ref={canvasRef}
      className={`touch-pan-y ${className}`}
      onPointerMove={onMove}
      onPointerDown={onMove}
      onPointerLeave={onLeave}
      onPointerUp={(e) => { if (e.pointerType !== 'mouse') onLeave(); }}
      onPointerCancel={onLeave}
      aria-hidden="true"
    />
  );
}
