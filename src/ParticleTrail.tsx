import { useEffect, useRef } from 'react';

/* ─── Config ─────────────────────────────────────────────────── */
const TRAIL_LEN  = 52;    // history points kept
const ORB_LERP   = 0.11;  // orb follows cursor at this rate (inertia)
const IDLE_DECAY = 0.955; // per-frame activity decay when mouse is idle

/* ─── Types ──────────────────────────────────────────────────── */
interface TrailPoint { x: number; y: number; }
interface Wisp {
  x: number; y: number;
  vx: number; vy: number;
  life: number; // 1→0
}

/* ════════════════════════════════════════════════════════════════
   Plasma Energy Orb — canvas particle trail
   • Multi-layer tapered trail (outer glow → core thread)
   • Organic turbulence grows toward the tail
   • Bright white-blue orb with three radial-gradient layers
   • Pre-baked wisp sprite (no per-frame gradient for wisps)
   • `lighter` (additive) blending for natural light accumulation
   • Activity system: trail fades gracefully when mouse stops
════════════════════════════════════════════════════════════════ */
export default function ParticleTrail() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx    = canvas.getContext('2d', { alpha: true })!;

    /* ── Resize ─────────────────────────────────────────────── */
    const resize = () => {
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    /* ── Pre-bake wisp glow sprite (done once, fast at draw time) ── */
    const WISP_DIM = 28;
    const wispSpr  = document.createElement('canvas');
    wispSpr.width  = WISP_DIM;
    wispSpr.height = WISP_DIM;
    {
      const ws = wispSpr.getContext('2d')!;
      const h  = WISP_DIM / 2;
      const g  = ws.createRadialGradient(h, h, 0, h, h, h);
      g.addColorStop(0.00, 'rgba(160, 210, 255, 1.0)');
      g.addColorStop(0.35, 'rgba(80,  145, 255, 0.65)');
      g.addColorStop(0.70, 'rgba(35,  80,  230, 0.25)');
      g.addColorStop(1.00, 'rgba(15,  40,  200, 0.00)');
      ws.fillStyle = g;
      ws.fillRect(0, 0, WISP_DIM, WISP_DIM);
    }

    /* ── Mouse / orb state ─────────────────────────────────── */
    const mouse  = { x: -9999, y: -9999 };
    const orb    = { x: -9999, y: -9999 }; // lagged cursor position
    let activity = 0;   // 0–1, drives opacity of everything
    let lastMove = 0;   // performance.now() of last mousemove

    const onMove = (e: MouseEvent) => {
      mouse.x  = e.clientX;
      mouse.y  = e.clientY;
      lastMove = performance.now();
      activity = 1;
    };
    window.addEventListener('mousemove', onMove);

    /* ── Collections ──────────────────────────────────────── */
    const trail: TrailPoint[] = [];
    const wisps: Wisp[]       = [];
    let frame = 0;
    let raf:   number;

    /* ── Helper: spawn one wisp particle ──────────────────── */
    function spawnWisp() {
      if (wisps.length >= 28 || activity < 0.15) return;
      const ang = Math.random() * Math.PI * 2;
      const d   = 2 + Math.random() * 11;
      wisps.push({
        x:    orb.x + Math.cos(ang) * d,
        y:    orb.y + Math.sin(ang) * d,
        vx:   Math.cos(ang) * (0.12 + Math.random() * 0.45),
        vy:   Math.sin(ang) * (0.12 + Math.random() * 0.45) - 0.22,
        life: 1,
      });
    }

    /* ══════════════════════════════════════════════════════════
       Main rAF loop
    ══════════════════════════════════════════════════════════ */
    function tick() {
      frame++;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      /* Activity decay — starts after 80 ms of no movement */
      if (performance.now() - lastMove > 80) {
        activity = Math.max(0, activity * IDLE_DECAY);
      }

      /* Initialise orb on first mouse-enter */
      if (mouse.x > -999 && orb.x < -998) {
        orb.x = mouse.x;
        orb.y = mouse.y;
      }

      /* Lerp orb toward real cursor (gives inertia / lag) */
      if (orb.x > -999) {
        orb.x += (mouse.x - orb.x) * ORB_LERP;
        orb.y += (mouse.y - orb.y) * ORB_LERP;
      }

      /* Append new trail point (one per frame at lagged position) */
      if (orb.x > -999) {
        trail.push({ x: orb.x, y: orb.y });
        if (trail.length > TRAIL_LEN) trail.shift();
      }

      /* Spawn wisps near orb */
      if (orb.x > -999 && frame % 3 === 0) spawnWisp();

      const N = trail.length;

      /* ════════════════════════════════════════════════════════
         TRAIL — four layered strokes per segment
         t = 0 (tail) … 1 (head)
         • turbulence amplitude grows toward the tail
         • lineWidth and alpha scale with t for natural taper
      ════════════════════════════════════════════════════════ */
      if (N >= 2) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter'; // additive: overlaps brighten
        ctx.lineCap  = 'round';
        ctx.lineJoin = 'round';

        const ph = frame * 0.042; // noise phase advances each frame

        for (let i = 1; i < N; i++) {
          const t  = i / (N - 1);               // normalised position [0 tail → 1 head]
          const ta = Math.pow(t, 1.7) * activity; // aggressive quadratic fade at tail

          /* Organic turbulence noise — larger displacement toward tail */
          const age = 1 - t;
          const amp = age * age * 5.2;
          const nx0 = Math.sin(ph + (i - 1) * 0.53)          * amp;
          const ny0 = Math.cos(ph + (i - 1) * 0.61 + 1.35)  * amp;
          const nx1 = Math.sin(ph + i        * 0.53)          * amp;
          const ny1 = Math.cos(ph + i        * 0.61 + 1.35)  * amp;

          const x0 = trail[i - 1].x + nx0,  y0 = trail[i - 1].y + ny0;
          const x1 = trail[i    ].x + nx1,  y1 = trail[i    ].y + ny1;

          /* ─ Layer 1: wide outer atmospheric haze ─────────── */
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.lineWidth   = 28 * t + 5;
          ctx.strokeStyle = `rgba(8, 45, 205, ${0.12 * ta})`;
          ctx.stroke();

          /* ─ Layer 2: electric blue body ──────────────────── */
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.lineWidth   = 11 * t + 1.5;
          ctx.strokeStyle = `rgba(42, 112, 255, ${0.42 * ta})`;
          ctx.stroke();

          /* ─ Layer 3: bright cyan-white core ─────────────── */
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.lineWidth   = 3.8 * t + 0.4;
          ctx.strokeStyle = `rgba(155, 215, 255, ${0.78 * ta})`;
          ctx.stroke();

          /* ─ Layer 4: hot white thread (head 40% only) ───── */
          if (t > 0.60) {
            const ht = (t - 0.60) / 0.40; // 0 → 1 in the head region
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.lineTo(x1, y1);
            ctx.lineWidth   = 1.2;
            ctx.strokeStyle = `rgba(238, 250, 255, ${0.92 * ht * activity})`;
            ctx.stroke();
          }
        }

        ctx.restore();
      }

      /* ════════════════════════════════════════════════════════
         ORB — three concentric radial-gradient circles
         (only 3 gradient objects created per frame)
      ════════════════════════════════════════════════════════ */
      if (orb.x > -999 && activity > 0.01) {
        const a  = activity;
        const ox = orb.x;
        const oy = orb.y;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        /* Outer atmospheric pulse (large, very soft) */
        const g1 = ctx.createRadialGradient(ox, oy, 0, ox, oy, 55);
        g1.addColorStop(0.00, `rgba(28,  85, 255, ${0.30 * a})`);
        g1.addColorStop(0.45, `rgba(14,  52, 220, ${0.14 * a})`);
        g1.addColorStop(1.00, 'rgba(5,   18, 180, 0)');
        ctx.fillStyle = g1;
        ctx.beginPath();
        ctx.arc(ox, oy, 55, 0, Math.PI * 2);
        ctx.fill();

        /* Electric blue ring (medium) */
        const g2 = ctx.createRadialGradient(ox, oy, 0, ox, oy, 20);
        g2.addColorStop(0.00, `rgba(130, 200, 255, ${0.90 * a})`);
        g2.addColorStop(0.40, `rgba(55,  140, 255, ${0.62 * a})`);
        g2.addColorStop(1.00, 'rgba(18,  68,  235, 0)');
        ctx.fillStyle = g2;
        ctx.beginPath();
        ctx.arc(ox, oy, 20, 0, Math.PI * 2);
        ctx.fill();

        /* White-hot core (small, intense) */
        const g3 = ctx.createRadialGradient(ox, oy, 0, ox, oy, 6.5);
        g3.addColorStop(0.00, `rgba(255, 255, 255, ${a})`);
        g3.addColorStop(0.40, `rgba(218, 240, 255, ${0.94 * a})`);
        g3.addColorStop(1.00, 'rgba(135, 200, 255, 0)');
        ctx.fillStyle = g3;
        ctx.beginPath();
        ctx.arc(ox, oy, 6.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      /* ════════════════════════════════════════════════════════
         WISPS — small particles ejected from the orb
         Use pre-baked sprite → no gradient per draw call
      ════════════════════════════════════════════════════════ */
      if (wisps.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        for (let i = wisps.length - 1; i >= 0; i--) {
          const w = wisps[i];
          w.x    += w.vx;
          w.y    += w.vy;
          w.vy   -= 0.009;          // gentle upward drift (buoyancy)
          w.vx   *= 0.988;          // air drag
          w.vy   *= 0.988;
          w.life -= 0.026;

          if (w.life <= 0) { wisps.splice(i, 1); continue; }

          /* Stamp pre-baked sprite — scales with age */
          const r = (WISP_DIM / 2) * (0.25 + w.life * 0.75);
          ctx.globalAlpha = w.life * 0.60 * activity;
          ctx.drawImage(wispSpr, w.x - r, w.y - r, r * 2, r * 2);
        }

        ctx.restore();
      }

      raf = requestAnimationFrame(tick);
    }

    raf = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none select-none"
      style={{ zIndex: 9999 }}
      aria-hidden="true"
    />
  );
}
