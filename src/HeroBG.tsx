import { useEffect, useRef } from 'react';

/* ═══════════════════════════════════════════════════════════════
   HeroBG — neural-net + comet canvas background
   - Node repulsion prevents merging
   - Comets streak across the background
   - Labels always peek, fully reveal on hover
   - Red + Cyan palette
═══════════════════════════════════════════════════════════════ */

const NODE_COUNT = 40;
const PARTICLE_COUNT = 20;
const COMET_COUNT = 5;
const CONNECTION_DIST = 210;
const LABEL_REVEAL_DIST = 180;
const MIN_NODE_DIST = 60;

const LABELS = [
  { text: 'AI', color: 'red' },
  { text: 'ML', color: 'cyan' },
  { text: 'Python', color: 'cyan' },
  { text: 'AWS', color: 'red' },
  { text: 'TensorFlow', color: 'cyan' },
  { text: 'SageMaker', color: 'red' },
  { text: 'Prophet', color: 'cyan' },
  { text: 'FastAPI', color: 'red' },
  { text: 'Deep Learning', color: 'cyan' },
  { text: 'Gen AI', color: 'red' },
  { text: 'Neural Nets', color: 'cyan' },
  { text: 'LLM', color: 'red' },
  { text: 'NLP', color: 'cyan' },
  { text: 'Computer Vision', color: 'red' },
  { text: 'Transformers', color: 'cyan' },
  { text: 'MLOps', color: 'red' },
];

interface Node {
  x: number; y: number;
  vx: number; vy: number;
  r: number;
  pulse: number; pulseSpeed: number;
  color: string;
  labelAlpha: number;
  breathe: number; breatheSpeed: number;
}

interface Particle {
  fromIdx: number; toIdx: number;
  t: number; speed: number;
  color: string;
}

interface Comet {
  x: number; y: number;        // head position
  vx: number; vy: number;      // velocity
  length: number;              // tail trail length in px
  width: number;               // head width
  color: string;
  alpha: number;               // current opacity
  life: number;                // 0..1 lifecycle
  lifeSpeed: number;
  trail: { x: number; y: number }[]; // trail history
}

function spawnComet(W: number, H: number): Comet {
  // Comets come from top-left area, fly diagonally
  const edge = Math.floor(Math.random() * 2); // 0=top, 1=left
  let x: number, y: number;
  if (edge === 0) {
    x = Math.random() * W;
    y = -20;
  } else {
    x = -20;
    y = Math.random() * H * 0.6;
  }
  const angle = (Math.PI / 4) + (Math.random() - 0.5) * 0.6; // ~45° ± variance
  const speed = 3.5 + Math.random() * 4;
  const colors = ['red', 'cyan', 'white'];
  const color = colors[Math.floor(Math.random() * colors.length)];
  return {
    x, y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    length: 80 + Math.random() * 140,
    width: 1.5 + Math.random() * 2,
    color,
    alpha: 0,
    life: 0,
    lifeSpeed: 0.004 + Math.random() * 0.004,
    trail: [],
  };
}

export default function HeroBG() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouse = useRef({ x: -9999, y: -9999 });
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const onMouseMove = (e: MouseEvent) => {
      if ((e.target as HTMLElement)?.closest('nav')) {
        mouse.current = { x: -9999, y: -9999 };
        return;
      }
      mouse.current = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener('mousemove', onMouseMove);

    /* ── Spawn nodes — grid-jittered ── */
    const cols = Math.ceil(Math.sqrt(NODE_COUNT * (canvas.width / canvas.height)));
    const rows = Math.ceil(NODE_COUNT / cols);
    const cellW = canvas.width / cols;
    const cellH = canvas.height / rows;

    const nodes: Node[] = Array.from({ length: NODE_COUNT }, (_, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const labelEntry = LABELS[i];
      const roll = Math.random();
      const color = labelEntry
        ? labelEntry.color
        : roll < 0.55 ? 'red' : roll < 0.80 ? 'cyan' : 'white';
      return {
        x: cellW * col + cellW * 0.15 + Math.random() * cellW * 0.7,
        y: cellH * row + cellH * 0.15 + Math.random() * cellH * 0.7,
        vx: (Math.random() - 0.5) * 0.22,
        vy: (Math.random() - 0.5) * 0.22,
        r: labelEntry ? 5 : 3 + Math.random() * 3,
        pulse: Math.random() * Math.PI * 2,
        pulseSpeed: 0.012 + Math.random() * 0.018,
        color,
        labelAlpha: 0,
        breathe: Math.random() * Math.PI * 2,
        breatheSpeed: 0.018 + Math.random() * 0.012,
      };
    });

    /* ── Particles ── */
    const particles: Particle[] = Array.from({ length: PARTICLE_COUNT }, () => ({
      fromIdx: Math.floor(Math.random() * NODE_COUNT),
      toIdx: Math.floor(Math.random() * NODE_COUNT),
      t: Math.random(),
      speed: 0.0025 + Math.random() * 0.004,
      color: Math.random() < 0.6 ? 'red' : 'cyan',
    }));

    /* ── Comets — staggered initial spawn ── */
    const comets: Comet[] = Array.from({ length: COMET_COUNT }, (_, i) => {
      const c = spawnComet(canvas.width, canvas.height);
      c.life = (i / COMET_COUNT); // stagger so they don't all start together
      return c;
    });

    const rc = (key: string, alpha: number) => {
      if (key === 'red') return `rgba(220,38,38,${alpha})`;
      if (key === 'cyan') return `rgba(6,182,212,${alpha})`;
      return `rgba(255,255,255,${alpha})`;
    };

    let clock = 0;

    const tick = () => {
      clock += 0.018;
      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);

      /* ── Base ── */
      const base = ctx.createLinearGradient(0, 0, W * 0.6, H);
      base.addColorStop(0, '#05050d');
      base.addColorStop(0.45, '#07070f');
      base.addColorStop(1, '#060610');
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, W, H);

      /* ── Ambient blobs ── */
      const b1 = ctx.createRadialGradient(W * 0.12, H * 0.28, 0, W * 0.12, H * 0.28, W * 0.42);
      b1.addColorStop(0, 'rgba(150,0,35,0.14)'); b1.addColorStop(1, 'transparent');
      ctx.fillStyle = b1; ctx.fillRect(0, 0, W, H);

      const b2 = ctx.createRadialGradient(W * 0.82, H * 0.6, 0, W * 0.82, H * 0.6, W * 0.34);
      b2.addColorStop(0, 'rgba(6,182,212,0.09)'); b2.addColorStop(1, 'transparent');
      ctx.fillStyle = b2; ctx.fillRect(0, 0, W, H);

      const b3 = ctx.createRadialGradient(W * 0.5, H * 0.88, 0, W * 0.5, H * 0.88, W * 0.28);
      b3.addColorStop(0, 'rgba(90,0,160,0.07)'); b3.addColorStop(1, 'transparent');
      ctx.fillStyle = b3; ctx.fillRect(0, 0, W, H);

      /* ══════════════════════════════════════════════════════════
         COMETS
      ══════════════════════════════════════════════════════════ */
      for (let ci = 0; ci < comets.length; ci++) {
        const c = comets[ci];
        c.life += c.lifeSpeed;

        // Fade in for first 15%, cruise, fade out for last 20%
        if (c.life < 0.15) c.alpha = c.life / 0.15;
        else if (c.life > 0.80) c.alpha = 1 - (c.life - 0.80) / 0.20;
        else c.alpha = 1;

        c.x += c.vx;
        c.y += c.vy;

        // Record trail
        c.trail.push({ x: c.x, y: c.y });
        const maxTrailPts = Math.ceil(c.length / Math.sqrt(c.vx * c.vx + c.vy * c.vy));
        if (c.trail.length > maxTrailPts) c.trail.shift();

        // Draw tail — gradient line from oldest to head
        if (c.trail.length > 1) {
          const tailAlpha = c.alpha * 0.85;
          for (let ti = 1; ti < c.trail.length; ti++) {
            const t0 = c.trail[ti - 1];
            const t1 = c.trail[ti];
            const frac = ti / c.trail.length; // 0=old/transparent, 1=head/bright
            ctx.beginPath();
            ctx.moveTo(t0.x, t0.y);
            ctx.lineTo(t1.x, t1.y);
            ctx.strokeStyle = rc(c.color, frac * frac * tailAlpha * 0.9);
            ctx.lineWidth = c.width * frac;
            ctx.lineCap = 'round';
            ctx.stroke();
          }
        }

        // Draw head — bright glowing dot
        if (c.alpha > 0.01) {
          const headR = c.width * 2.2;
          const hg = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, headR * 3.5);
          hg.addColorStop(0, rc(c.color, c.alpha));
          hg.addColorStop(0.3, rc(c.color, c.alpha * 0.6));
          hg.addColorStop(0.7, rc(c.color, c.alpha * 0.15));
          hg.addColorStop(1, rc(c.color, 0));
          ctx.beginPath();
          ctx.arc(c.x, c.y, headR * 3.5, 0, Math.PI * 2);
          ctx.fillStyle = hg;
          ctx.fill();

          // Bright core
          ctx.beginPath();
          ctx.arc(c.x, c.y, headR, 0, Math.PI * 2);
          ctx.fillStyle = rc('white', c.alpha * 0.9);
          ctx.fill();
        }

        // Respawn when dead or out of bounds
        if (c.life >= 1 || c.x > W + 100 || c.y > H + 100) {
          const fresh = spawnComet(W, H);
          comets[ci] = fresh;
        }
      }

      /* ── Cursor halo ── */
      const mx = mouse.current.x;
      const my = mouse.current.y;
      if (mx > -100) {
        const haloPulse = 1 + Math.sin(clock * 2.2) * 0.18;
        const haloR = 90 * haloPulse;
        const halo = ctx.createRadialGradient(mx, my, 0, mx, my, haloR);
        halo.addColorStop(0, 'rgba(220,38,38,0.12)');
        halo.addColorStop(0.4, 'rgba(6,182,212,0.06)');
        halo.addColorStop(1, 'transparent');
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, W, H);
      }

      /* ── Move nodes: drift + attraction + repulsion ── */
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const mdx = mx - n.x, mdy = my - n.y;
        const mdist = Math.sqrt(mdx * mdx + mdy * mdy);

        if (mdist < 200 && mdist > 0) {
          n.vx += (mdx / mdist) * 0.022;
          n.vy += (mdy / mdist) * 0.022;
        }

        // Repulsion from other nodes
        for (let j = 0; j < nodes.length; j++) {
          if (i === j) continue;
          const o = nodes[j];
          const rdx = n.x - o.x, rdy = n.y - o.y;
          const rd = Math.sqrt(rdx * rdx + rdy * rdy);
          if (rd < MIN_NODE_DIST && rd > 0) {
            const force = (MIN_NODE_DIST - rd) / MIN_NODE_DIST * 0.06;
            n.vx += (rdx / rd) * force;
            n.vy += (rdy / rd) * force;
          }
        }

        n.vx *= 0.984; n.vy *= 0.984;
        n.x += n.vx; n.y += n.vy;
        n.pulse += n.pulseSpeed;
        n.breathe += n.breatheSpeed;

        if (n.x < 0) { n.x = 0; n.vx *= -1; }
        if (n.x > W) { n.x = W; n.vx *= -1; }
        if (n.y < 0) { n.y = 0; n.vy *= -1; }
        if (n.y > H) { n.y = H; n.vy *= -1; }

        if (LABELS[i]) {
          const proximity = mdist < LABEL_REVEAL_DIST
            ? Math.max(0, 1 - mdist / LABEL_REVEAL_DIST) : 0;
          const target = 0.15 + proximity * 0.85;
          n.labelAlpha += (target - n.labelAlpha) * 0.07;
        }
      }

      /* ── Edges ── */
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i], b = nodes[j];
          const dx = b.x - a.x, dy = b.y - a.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > CONNECTION_DIST) continue;
          const alpha = (1 - dist / CONNECTION_DIST) * 0.22;
          let edgeColor: string;
          if (a.color === 'red' && b.color === 'red') edgeColor = rc('red', alpha);
          else if (a.color === 'cyan' && b.color === 'cyan') edgeColor = rc('cyan', alpha);
          else edgeColor = `rgba(180,180,220,${alpha * 0.65})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = edgeColor; ctx.lineWidth = 1.1; ctx.stroke();
        }
      }

      /* ── Nodes ── */
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const isLabel = !!LABELS[i];
        const pulseVal = (Math.sin(n.pulse) + 1) / 2;
        const breatheScale = isLabel ? 1 + Math.sin(n.breathe) * 0.22 : 1;
        const r = n.r * breatheScale;

        // Outer pulse ring
        const ringR = r + 5 + pulseVal * 7;
        const ringAlpha = (1 - pulseVal) * (isLabel ? 0.35 : 0.22);
        const rg = ctx.createRadialGradient(n.x, n.y, r, n.x, n.y, ringR + 3);
        rg.addColorStop(0, rc(n.color, ringAlpha));
        rg.addColorStop(1, rc(n.color, 0));
        ctx.beginPath(); ctx.arc(n.x, n.y, ringR, 0, Math.PI * 2);
        ctx.fillStyle = rg; ctx.fill();

        // Extra glow for label nodes
        if (isLabel) {
          const glowAlpha = 0.08 + ((Math.sin(n.breathe * 0.7) + 1) / 2) * 0.1;
          const gg = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, r * 5);
          gg.addColorStop(0, rc(n.color, glowAlpha)); gg.addColorStop(1, rc(n.color, 0));
          ctx.beginPath(); ctx.arc(n.x, n.y, r * 5, 0, Math.PI * 2);
          ctx.fillStyle = gg; ctx.fill();
        }

        // Core halo
        const cg = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, r * 2.5);
        cg.addColorStop(0, rc(n.color, 0.92));
        cg.addColorStop(0.5, rc(n.color, 0.35));
        cg.addColorStop(1, rc(n.color, 0));
        ctx.beginPath(); ctx.arc(n.x, n.y, r * 2.5, 0, Math.PI * 2);
        ctx.fillStyle = cg; ctx.fill();

        // Solid dot
        ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
        ctx.fillStyle = rc(n.color, 0.95); ctx.fill();
      }

      /* ── Keyword labels ── */
      for (let i = 0; i < LABELS.length; i++) {
        const n = nodes[i];
        const label = LABELS[i];
        const a = n.labelAlpha;
        if (a < 0.01) continue;

        const isShort = label.text.length <= 3;
        const fontSize = isShort ? 15 : 12;
        const r = n.r * (1 + Math.sin(n.breathe) * 0.22);

        ctx.font = `600 ${fontSize}px 'Space Grotesk', sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';

        const textX = n.x + r + 10;
        const textY = n.y;
        const metrics = ctx.measureText(label.text);
        const pw = metrics.width + 16;
        const ph = fontSize + 12;
        const px = textX - 8;
        const py = textY - ph / 2;

        // Pill bg
        ctx.beginPath();
        ctx.roundRect(px, py, pw, ph, 6);
        ctx.fillStyle = label.color === 'red'
          ? `rgba(220,38,38,${a * 0.20})`
          : `rgba(6,182,212,${a * 0.20})`;
        ctx.fill();

        // Pill border
        ctx.beginPath();
        ctx.roundRect(px, py, pw, ph, 6);
        ctx.strokeStyle = label.color === 'red'
          ? `rgba(220,38,38,${a * 0.70})`
          : `rgba(6,182,212,${a * 0.70})`;
        ctx.lineWidth = 1.0; ctx.stroke();

        // Text
        ctx.fillStyle = label.color === 'red'
          ? `rgba(252,165,165,${a})`
          : `rgba(103,232,249,${a})`;
        ctx.fillText(label.text, textX, textY);

        // Connector
        ctx.beginPath();
        ctx.moveTo(n.x + r, n.y); ctx.lineTo(textX - 2, n.y);
        ctx.strokeStyle = label.color === 'red'
          ? `rgba(220,38,38,${a * 0.5})`
          : `rgba(6,182,212,${a * 0.5})`;
        ctx.lineWidth = 0.8; ctx.stroke();
      }

      /* ── Particles ── */
      for (const p of particles) {
        const from = nodes[p.fromIdx], to = nodes[p.toIdx];
        const dx = to.x - from.x, dy = to.y - from.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > CONNECTION_DIST * 1.1) {
          p.toIdx = Math.floor(Math.random() * NODE_COUNT); p.t = 0; continue;
        }
        p.t += p.speed;
        if (p.t >= 1) {
          p.fromIdx = p.toIdx; p.toIdx = Math.floor(Math.random() * NODE_COUNT); p.t = 0;
        }
        const px = from.x + dx * p.t, py = from.y + dy * p.t;
        const pg = ctx.createRadialGradient(px, py, 0, px, py, 5.5);
        pg.addColorStop(0, rc(p.color, 0.9)); pg.addColorStop(1, rc(p.color, 0));
        ctx.beginPath(); ctx.arc(px, py, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = pg; ctx.fill();
      }

      /* ── Vignette ── */
      const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.18, W / 2, H / 2, H * 0.85);
      vig.addColorStop(0, 'transparent');
      vig.addColorStop(1, 'rgba(0,0,0,0.60)');
      ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      id="hero-bg1"
      className="absolute inset-0"
      style={{ zIndex: 10, transformOrigin: 'center top' }}
      aria-hidden="true"
    />
  );
}
