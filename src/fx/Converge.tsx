import { useEffect, useRef, useState } from 'react';
import FutureField, { type DataPoint } from './FutureField';
import type { FanLayout } from './fan';

const NONE: DataPoint[] = [];
/** Four points on the average line: the range closes up almost completely */
const SETTLED: DataPoint[] = [0.22, 0.46, 0.72, 1].map((t, i) => ({ id: i + 1, t, y: 0 }));

/** The hero's fan turned on end: every possible future runs down into one point. */
export default function Converge({ dark, settled, className = '' }: { dark: boolean; settled: boolean; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number; layout: FanLayout } | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const w = Math.round(e.contentRect.width), h = Math.round(e.contentRect.height);
      if (!w || !h) return;
      // Laid out sideways, then rotated a quarter turn
      setSize({ w, h, layout: { w: h, h: w, nowX: 10, nowY: w / 2, len: h * 1.02, rise: 0, amp: Math.min(Math.max(w * 0.2, 128), 330), drop: 0 } });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={box} className={`relative overflow-hidden pointer-events-none ${className}`} aria-hidden="true">
      <div
        className="absolute"
        style={size ? { width: size.h, height: size.w, left: (size.w - size.h) / 2, top: (size.h - size.w) / 2, transform: 'rotate(-90deg)' } : undefined}
      >
        <FutureField layout={size?.layout ?? null} points={settled ? SETTLED : NONE} dark={dark} className="block w-full h-full" />
      </div>
    </div>
  );
}
