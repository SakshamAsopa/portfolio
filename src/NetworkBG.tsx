import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from './lib';

/**
 * Lightweight drifting node graph. Pauses when off-screen or the tab is hidden,
 * draws a single static frame under prefers-reduced-motion.
 */
export default function NetworkBG({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0, h = 0, raf = 0, visible = true;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const mouse = { x: -1e4, y: -1e4 };
    type P = { x: number; y: number; vx: number; vy: number; r: number };
    let pts: P[] = [];

    const color = () => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#3ee6a0';
    let accent = color();
    const mo = new MutationObserver(() => { accent = color(); if (prefersReducedMotion()) draw(); });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      w = r.width; h = r.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(70, Math.max(24, (w * h) / 16000)));
      pts = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25,
        r: Math.random() * 1.4 + 0.6,
      }));
    };

    const hexA = (a: number) => {
      // accent is a hex colour; build rgba
      const m = accent.replace('#', '');
      const v = m.length === 3 ? m.split('').map((c) => c + c).join('') : m;
      const n = parseInt(v, 16);
      return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
    };

    const LINK = 130;
    function draw() {
      ctx!.clearRect(0, 0, w, h);
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        for (let j = i + 1; j < pts.length; j++) {
          const b = pts[j];
          const dx = a.x - b.x, dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < LINK * LINK) {
            const t = 1 - Math.sqrt(d2) / LINK;
            ctx!.strokeStyle = hexA(t * 0.22);
            ctx!.lineWidth = 0.6;
            ctx!.beginPath(); ctx!.moveTo(a.x, a.y); ctx!.lineTo(b.x, b.y); ctx!.stroke();
          }
        }
        const md = Math.hypot(a.x - mouse.x, a.y - mouse.y);
        const near = md < 160 ? 1 - md / 160 : 0;
        if (near > 0) {
          ctx!.strokeStyle = hexA(near * 0.35);
          ctx!.beginPath(); ctx!.moveTo(a.x, a.y); ctx!.lineTo(mouse.x, mouse.y); ctx!.stroke();
        }
        ctx!.fillStyle = hexA(0.35 + near * 0.5);
        ctx!.beginPath(); ctx!.arc(a.x, a.y, a.r + near * 1.2, 0, Math.PI * 2); ctx!.fill();
      }
    }

    const step = () => {
      for (const p of pts) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < -10) p.x = w + 10; else if (p.x > w + 10) p.x = -10;
        if (p.y < -10) p.y = h + 10; else if (p.y > h + 10) p.y = -10;
      }
      draw();
      raf = requestAnimationFrame(step);
    };

    const start = () => { if (!raf && visible && !document.hidden && !prefersReducedMotion()) raf = requestAnimationFrame(step); };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    };
    const onLeave = () => { mouse.x = mouse.y = -1e4; };
    const onVis = () => (document.hidden ? stop() : start());

    resize();
    draw();
    start();

    const ro = new ResizeObserver(() => { resize(); draw(); });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); else stop(); });
    io.observe(canvas);
    addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    document.addEventListener('visibilitychange', onVis);

    return () => {
      stop(); ro.disconnect(); io.disconnect(); mo.disconnect();
      removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
