import { useEffect } from 'react';

/* ═══════════════════════════════════════════════════════════════
   ScrollEngine — single rAF loop, spring-interpolated scroll,
   drives all section animations via direct DOM mutation.
   Zero React re-renders. GPU-compositable transforms only.
═══════════════════════════════════════════════════════════════ */

/* ── Spring config ──────────────────────────────────────────── */
const SPRING      = 0.09;   // interpolation factor per frame
const MAX_ORB_DRIFT = 280;  // px, clamps orb parallax travel

/* ── Utilities ──────────────────────────────────────────────── */
const clamp  = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const ease   = (t: number) => t * t * (3 - 2 * t);  // smoothstep

const el = (id: string, fn: (e: HTMLElement) => void) => {
  const e = document.getElementById(id);
  if (e) fn(e);
};

const qa = (sel: string, fn: (e: HTMLElement, i: number) => void) => {
  document.querySelectorAll<HTMLElement>(sel).forEach(fn);
};

/* ── Section entry progress ─────────────────────────────────── */
function sectionP(id: string, ss: number, vh: number, window: number = 0.85): number {
  const secEl = document.getElementById(id);
  if (!secEl) return 0;
  return clamp((ss - (secEl.offsetTop - vh)) / (vh * window), 0, 1);
}

/* ════════════════════════════════════════════════════════════ */
export default function ScrollEngine() {
  useEffect(() => {
    let spring = window.scrollY;
    let raf: number;

    const tick = () => {
      /* ── Spring interpolation ──────────────────────────────── */
      spring += (window.scrollY - spring) * SPRING;
      const ss = spring;
      const vh = window.innerHeight;

      /* ══════════════════════════════════════════════════════════
         HERO — parallax dissolution as hero exits viewport
         Elements move at different speeds, creating depth
      ══════════════════════════════════════════════════════════ */
      const heroEl = document.getElementById('hero');
      const heroH  = heroEl ? heroEl.offsetHeight : vh;
      const heroP  = clamp(ss / heroH, 0, 1);
      const hE     = ease(heroP);

      /* Eyebrow — fades and drifts up fastest */
      el('hero-eyebrow', e => {
        e.style.opacity   = clamp(1 - heroP * 3.5, 0, 1).toFixed(3);
        e.style.transform = `translateY(${(hE * 48).toFixed(1)}px)`;
      });

      /* Title — drifts up slowly with subtle blur */
      el('hero-title', e => {
        const o = clamp(1 - heroP * 1.9, 0, 1);
        e.style.opacity   = o.toFixed(3);
        e.style.transform = `translateY(${(hE * 95).toFixed(1)}px)`;
        e.style.filter    = heroP > 0.08 ? `blur(${(heroP * 4).toFixed(1)}px)` : '';
      });

      /* Subtitle — mid speed */
      el('hero-subtitle', e => {
        e.style.opacity   = clamp(1 - heroP * 2.6, 0, 1).toFixed(3);
        e.style.transform = `translateY(${(hE * 70).toFixed(1)}px)`;
      });

      /* CTA buttons — fade quickest */
      el('hero-cta-group', e => {
        e.style.opacity   = clamp(1 - heroP * 4.5, 0, 1).toFixed(3);
        e.style.transform = `translateY(${(hE * 52).toFixed(1)}px)`;
      });

      /* Background image — zooms in and blurs as hero exits (depth push) */
      el('hero-bg1', e => {
        const s = 1 + hE * 0.12;
        e.style.transform = `scale(${s.toFixed(4)})`;
        e.style.filter    = heroP > 0.04 ? `blur(${(heroP * 8).toFixed(1)}px)` : '';
      });

      /* Reveal layer — peel back slightly */
      el('hero-bg2', e => {
        e.style.transform = `scale(${(1 + hE * 0.06).toFixed(4)})`;
        e.style.opacity   = clamp(1 - heroP * 1.5, 0, 1).toFixed(3);
      });

      /* Arc stats — float up in opposite direction (counter-parallax) */
      el('hero-arc', e => {
        e.style.opacity   = clamp(1 - heroP * 2.8, 0, 1).toFixed(3);
        e.style.transform = `translateY(${(hE * -75).toFixed(1)}px)`;
      });

      /* Scroll cue — disappears immediately */
      el('hero-scroll-cue', e => {
        e.style.opacity = clamp(1 - heroP * 9, 0, 1).toFixed(3);
      });

      /* ══════════════════════════════════════════════════════════
         ABOUT — split entrance: left from left, right from right
      ══════════════════════════════════════════════════════════ */
      const aP = sectionP('about', ss, vh);
      const aE = ease(aP);

      el('about-left', e => {
        const p = clamp(aP * 2.2, 0, 1);
        e.style.opacity   = ease(p).toFixed(3);
        e.style.transform = `translateX(${((1 - ease(p)) * -45).toFixed(1)}px)`;
      });
      el('about-right', e => {
        const p = clamp((aP - 0.14) * 2.5, 0, 1);
        e.style.opacity   = ease(p).toFixed(3);
        e.style.transform = `translateX(${((1 - ease(p)) * 45).toFixed(1)}px)`;
      });
      /* Section heading row */
      el('about-label', e => {
        e.style.opacity   = clamp(aP * 4, 0, 1).toFixed(3);
        e.style.transform = `translateY(${((1 - Math.min(1, aP * 4)) * 24).toFixed(1)}px)`;
      });
      void aE; // used implicitly

      /* ══════════════════════════════════════════════════════════
         EXPERIENCE — timeline items slide in from lower-left
         with stagger, as if falling into place
      ══════════════════════════════════════════════════════════ */
      const eP = sectionP('experience', ss, vh);
      el('exp-label', e => {
        const p = clamp(eP * 3, 0, 1);
        e.style.opacity   = p.toFixed(3);
        e.style.transform = `translateY(${((1 - p) * 20).toFixed(1)}px)`;
      });
      qa('[data-scroll-exp]', (item, i) => {
        const p  = ease(clamp((eP - i * 0.28) * 2, 0, 1));
        item.style.opacity   = p.toFixed(3);
        item.style.transform = `translateX(${((1 - p) * -38).toFixed(1)}px) translateY(${((1 - p) * 22).toFixed(1)}px)`;
      });

      /* ══════════════════════════════════════════════════════════
         PROJECTS — cards rise with 3D depth tilt, staggered
         perspective container set in JSX for rotateX to work
      ══════════════════════════════════════════════════════════ */
      const prP = sectionP('projects', ss, vh);
      el('proj-label', e => {
        const p = clamp(prP * 3, 0, 1);
        e.style.opacity   = p.toFixed(3);
        e.style.transform = `translateY(${((1 - p) * 20).toFixed(1)}px)`;
      });
      qa('[data-scroll-card]', (card, i) => {
        const raw  = clamp((prP - i * 0.24) * 2.8, 0, 1);
        const p    = ease(raw);
        const invP = 1 - p;
        card.style.opacity   = (p * p).toFixed(3);           // quadratic ease-in for drama
        card.style.transform = `translateY(${(invP * 58).toFixed(1)}px) rotateX(${(invP * 10).toFixed(1)}deg)`;
      });

      /* ══════════════════════════════════════════════════════════
         SKILLS — groups pop in with scale + translate, tightly
         staggered to create a cascading bloom effect
      ══════════════════════════════════════════════════════════ */
      const skP = sectionP('skills', ss, vh);
      el('skills-label', e => {
        const p = clamp(skP * 3.5, 0, 1);
        e.style.opacity   = p.toFixed(3);
        e.style.transform = `translateY(${((1 - p) * 20).toFixed(1)}px)`;
      });
      qa('[data-scroll-skill]', (group, i) => {
        const p    = ease(clamp((skP - i * 0.1) * 3.5, 0, 1));
        group.style.opacity   = p.toFixed(3);
        group.style.transform = `translateY(${((1 - p) * 30).toFixed(1)}px) scale(${(0.95 + p * 0.05).toFixed(4)})`;
      });

      /* ══════════════════════════════════════════════════════════
         CONTACT — heading and CTAs enter separately for rhythm
      ══════════════════════════════════════════════════════════ */
      const coP = sectionP('contact', ss, vh);
      el('contact-heading', e => {
        const p = ease(clamp(coP * 2, 0, 1));
        e.style.opacity   = p.toFixed(3);
        e.style.transform = `translateY(${((1 - p) * 48).toFixed(1)}px)`;
      });
      el('contact-sub', e => {
        const p = ease(clamp((coP - 0.15) * 2.5, 0, 1));
        e.style.opacity   = p.toFixed(3);
        e.style.transform = `translateY(${((1 - p) * 32).toFixed(1)}px)`;
      });
      el('contact-cta', e => {
        const p = ease(clamp((coP - 0.28) * 3, 0, 1));
        e.style.opacity   = p.toFixed(3);
        e.style.transform = `translateY(${((1 - p) * 28).toFixed(1)}px)`;
      });
      el('contact-footer', e => {
        const p = ease(clamp((coP - 0.5) * 3, 0, 1));
        e.style.opacity = p.toFixed(3);
      });

      /* ══════════════════════════════════════════════════════════
         BACKGROUND ORB PARALLAX — CSS vars drive fixed orb drift
         Orbs move at different speeds, creating layered depth
      ══════════════════════════════════════════════════════════ */
      const o1 = Math.min(ss * 0.18, MAX_ORB_DRIFT);
      const o2 = Math.min(ss * 0.30, MAX_ORB_DRIFT);
      const o3 = Math.min(ss * 0.12, MAX_ORB_DRIFT);
      const r  = document.documentElement;
      r.style.setProperty('--orb1-y', `${o1.toFixed(1)}px`);
      r.style.setProperty('--orb2-y', `${o2.toFixed(1)}px`);
      r.style.setProperty('--orb3-y', `${o3.toFixed(1)}px`);

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return null;
}
