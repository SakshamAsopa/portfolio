import { useEffect, useRef, useState, useCallback } from 'react';
import { Menu, X } from 'lucide-react';
import ParticleTrail from './ParticleTrail';
import ScrollEngine from './ScrollEngine';
import emailjs from '@emailjs/browser';
import { AnimatedChar, AnimatedWord, HighlightedKeyword } from './TextAnimations';
import FloatingNav from './FloatingNav';

/* ═══════════════════════════════════════════════════════════════
   CONSTANTS & DATA
═══════════════════════════════════════════════════════════════ */

const BG_IMAGE_1 =
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260609_125121_afb71ce9-9c64-4c54-90b5-c89c0764c052.png&w=1920&q=85';
const BG_IMAGE_2 =
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260609_135737_0da59642-725b-451a-997b-b0283d95a42a.png&w=1280&q=85';

const NAV_LINKS = [
  { label: 'About', href: '#about' },
  { label: 'Experience', href: '#experience' },
  { label: 'Projects', href: '#projects' },
  { label: 'Skills', href: '#skills' },
  { label: 'Contact', href: '#contact' },
];

// ── Arc stats (hero) ──────────────────────────────────────────
const ARC_CX = -110;
const ARC_CY = 300;

interface ArcStat {
  r: number; startDeg: number; endDeg: number; dotDeg: number;
  value: string; suffix: string; label: string;
}
const ARC_STATS: ArcStat[] = [
  { r: 330, startDeg: -92, endDeg: 16, dotDeg: -46, value: '8.67', suffix: '', label: 'CGPA / 10' },
  { r: 395, startDeg: -56, endDeg: 60, dotDeg: 2, value: '2', suffix: '+', label: 'YRS CODING' },
  { r: 460, startDeg: -14, endDeg: 72, dotDeg: 44, value: '1x', suffix: '', label: 'AWS Certified' },
];

// ── Experience ────────────────────────────────────────────────
const EXPERIENCE = [
  {
    role: 'Machine Learning Engineer',
    company: 'Moresco Software Services Pvt Ltd',
    period: 'Apr 2026 — Present',
    type: 'Full-time',
    bullets: [
      'Developed end-to-end ML pipelines and forecasting models for industrial commodity price prediction using historical economic datasets.',
      'Implemented scalable ML workflows on AWS SageMaker for model development, experimentation, and deployment.',
      'Applied RMSE & MAPE regression metrics to evaluate forecasting models and improve prediction reliability.',
      'Designed interactive dashboards in Amazon QuickSight to communicate forecast trends for business stakeholders.',
      'Collaborated with cross-functional teams to deliver AI-driven forecasting solutions aligned with business goals.',
    ],
    tags: ['AWS SageMaker', 'Python', 'Prophet', 'QuickSight', 'RMSE/MAPE'],
    accent: 'red',
  },
  {
    role: 'Research Intern',
    company: 'Indian Statistical Institute (ISI), Kolkata',
    period: 'May 2025 — Jul 2025',
    type: 'Research',
    bullets: [
      'Developed and implemented an Artificial Neural Network (ANN) model to predict crop yields using multi-year, multi-crop datasets.',
      'Automated data preprocessing and feature engineering to improve model accuracy and robustness.',
      'Analyzed the influence of rainfall, temperature, and seasonality on agricultural yield prediction.',
      'Achieved RMSE of 0.10 and R² ≈ 0.70, demonstrating robust regression performance.',
    ],
    tags: ['ANN', 'Scikit-learn', 'Pandas', 'NumPy', 'Feature Engineering'],
    accent: 'cyan',
  },
];

// ── Projects ─────────────────────────────────────────────────
const PROJECTS = [
  {
    title: 'Commodity Price Forecasting System',
    description:
      'A time-series forecasting solution using Prophet to predict commodity prices from historical market trends. Includes exploratory data analysis, feature engineering, and interactive QuickSight dashboards to visualize historical and forecasted price trends.',
    tags: ['Python', 'Prophet', 'Pandas', 'NumPy', 'Amazon QuickSight'],
    metrics: [{ label: 'Metric', value: 'RMSE & MAPE' }, { label: 'Type', value: 'Time Series' }],
    accent: 'red',
    github: null,
  },
  {
    title: 'Customer Churn Prediction System',
    description:
      'Built and tuned an ANN classifier on 10,000+ customer records for churn prediction. Performed feature engineering, label encoding, and hyperparameter tuning. Deployed with dual interfaces: Flask REST API and Streamlit dashboard.',
    tags: ['TensorFlow', 'Keras', 'Scikit-learn', 'Flask', 'Streamlit'],
    metrics: [{ label: 'F1-Score', value: '92%' }, { label: 'Records', value: '10,000+' }],
    accent: 'cyan',
    github: 'https://github.com/SakshamAsopa',
  },
];

// ── Skills ────────────────────────────────────────────────────
const SKILLS = [
  {
    category: 'Languages',
    icon: '< />',
    items: ['Python', 'Java', 'SQL'],
  },
  {
    category: 'AI / ML',
    icon: '⬡',
    items: ['TensorFlow', 'Keras', 'Scikit-learn', 'Prophet', 'ANN', 'Time Series Forecasting', 'Regression', 'Feature Engineering', 'Model Evaluation'],
  },
  {
    category: 'Data',
    icon: '◈',
    items: ['Pandas', 'NumPy', 'Matplotlib'],
  },
  {
    category: 'Backend',
    icon: '⬢',
    items: ['FastAPI', 'Flask', 'REST APIs', 'Streamlit'],
  },
  {
    category: 'Cloud (AWS)',
    icon: '☁',
    items: ['SageMaker', 'S3', 'EC2', 'IAM', 'Bedrock', 'Boto3', 'QuickSight'],
  },
  {
    category: 'Database & Tools',
    icon: '◇',
    items: ['MySQL', 'PostgreSQL', 'Git', 'GitHub', 'Jupyter Notebook', 'VS Code'],
  },
];

/* ═══════════════════════════════════════════════════════════════
   HELPERS
═══════════════════════════════════════════════════════════════ */

function toRad(deg: number) { return (deg * Math.PI) / 180; }

function polarPoint(cx: number, cy: number, r: number, deg: number) {
  return { x: cx + r * Math.cos(toRad(deg)), y: cy + r * Math.sin(toRad(deg)) };
}

function arcPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
  const s = polarPoint(cx, cy, r, startDeg);
  const e = polarPoint(cx, cy, r, endDeg);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return { d: `M ${s.x} ${s.y} A ${r} ${r} 0 ${largeArc} 1 ${e.x} ${e.y}`, sx: s.x, sy: s.y, ex: e.x, ey: e.y };
}

function arcLen(r: number, startDeg: number, endDeg: number) {
  return r * Math.abs(toRad(endDeg) - toRad(startDeg));
}

/* (useReveal replaced by ScrollEngine — direct DOM mutation, zero re-renders) */

/* ═══════════════════════════════════════════════════════════════
   ARC STATS (hero)
═══════════════════════════════════════════════════════════════ */

function ArcStats() {
  return (
    <div id="hero-arc" className="absolute inset-y-0 right-0 pointer-events-none hidden sm:block" style={{ zIndex: 50 }}>
      <svg viewBox="0 0 380 700" preserveAspectRatio="xMaxYMid meet" className="h-full w-auto" aria-hidden="true">
        <defs>
          {ARC_STATS.map((stat, i) => {
            const { sx, sy, ex, ey } = arcPath(ARC_CX, ARC_CY, stat.r, stat.startDeg, stat.endDeg);
            return (
              <linearGradient key={i} id={`arcGrad${i}`} gradientUnits="userSpaceOnUse" x1={sx} y1={sy} x2={ex} y2={ey}>
                <stop offset="0%" stopColor="white" stopOpacity="0" />
                <stop offset="22%" stopColor="white" stopOpacity="0.5" />
                <stop offset="55%" stopColor="white" stopOpacity="0.5" />
                <stop offset="85%" stopColor="white" stopOpacity="0.1" />
                <stop offset="100%" stopColor="white" stopOpacity="0" />
              </linearGradient>
            );
          })}
        </defs>

        {ARC_STATS.map((stat, i) => {
          const len = arcLen(stat.r, stat.startDeg, stat.endDeg);
          const { d } = arcPath(ARC_CX, ARC_CY, stat.r, stat.startDeg, stat.endDeg);
          const dot = polarPoint(ARC_CX, ARC_CY, stat.r, stat.dotDeg);
          const lineDelay = 0.4 + i * 0.22;
          const markDelay = lineDelay + 0.9;

          return (
            <g key={i}>
              <path
                d={d} fill="none" stroke={`url(#arcGrad${i})`} strokeWidth="1.1"
                className="arc-line"
                style={{ '--len': `${len}px`, animationDelay: `${lineDelay}s` } as React.CSSProperties}
              />
              <circle cx={dot.x} cy={dot.y} r={7} fill="none" stroke="white" strokeWidth="1" strokeOpacity="0.35"
                className="arc-ring" style={{ animationDelay: `${markDelay + 0.3}s` }} />
              <circle cx={dot.x} cy={dot.y} r={3.4} fill="white"
                className="arc-dot" style={{ animationDelay: `${markDelay}s` }} />
              <text x={dot.x + 16} y={dot.y + 4} fill="white" fontSize="30" letterSpacing="-1" fontWeight="700"
                className="arc-text" style={{ animationDelay: `${markDelay + 0.15}s` }}>
                {stat.value}
                <tspan fontSize="17" dy="-9" dx="1">{stat.suffix}</tspan>
              </text>
              <text x={dot.x + 18} y={dot.y + 22} fill="white" fillOpacity="0.8" fontSize="8.5"
                fontWeight="600" letterSpacing="2" className="arc-text"
                style={{ animationDelay: `${markDelay + 0.3}s` }}>
                {stat.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   NAVBAR
═══════════════════════════════════════════════════════════════ */

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('');

  // Track active section via scroll
  useEffect(() => {
    const ids = NAV_LINKS.map(l => l.href.replace('#', ''));
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(e => { if (e.isIntersecting) setActiveSection(e.target.id); });
      },
      { threshold: 0.3 }
    );
    ids.forEach(id => { const el = document.getElementById(id); if (el) observer.observe(el); });
    return () => observer.disconnect();
  }, []);

  const handleNav = (href: string) => {
    setMenuOpen(false);
    document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between md:justify-center p-4 sm:p-5" aria-label="Main navigation">
        {/* Desktop pill */}
        <div className="nav-drop hidden md:flex bg-black/60 backdrop-blur-md rounded-full pl-3 pr-2 py-2 items-center gap-1">
          <svg width="22" height="22" viewBox="0 0 256 256" fill="white" aria-label="Logo" className="flex-shrink-0 mr-1">
            <path d="M 256 64 L 256 128 L 192.5 128 L 160 95 L 128 64 L 96 95 L 63.5 128 L 64 128 L 128 192 L 128 256 L 64.5 256 L 32 223 L 0 192 L 0 64 L 64 0 L 192 0 Z M 256 192 L 256 256 L 192.5 256 L 160 223 L 128 192 L 128 128 L 192 128 Z" />
          </svg>
          {NAV_LINKS.map((link, i) => (
            <button key={link.label} id={`nav-link-${i}`}
              onClick={() => handleNav(link.href)}
              className={`text-sm font-medium px-3 py-1.5 rounded-full transition-colors hover:bg-white/10 hover:text-white ${activeSection === link.href.replace('#', '') ? 'text-white bg-white/10' : 'text-gray-300'
                }`}>
              {link.label}
            </button>
          ))}
          <button id="nav-cta-desktop"
            onClick={() => handleNav('#contact')}
            className="bg-white text-gray-900 text-sm font-semibold px-5 py-1.5 rounded-full hover:bg-gray-100 transition-colors ml-1">
            Connect
          </button>
        </div>

        {/* Mobile: logo + hamburger */}
        <div className="nav-drop flex md:hidden bg-black/60 backdrop-blur-md rounded-full p-2">
          <svg width="22" height="22" viewBox="0 0 256 256" fill="white" aria-label="Logo">
            <path d="M 256 64 L 256 128 L 192.5 128 L 160 95 L 128 64 L 96 95 L 63.5 128 L 64 128 L 128 192 L 128 256 L 64.5 256 L 32 223 L 0 192 L 0 64 L 64 0 L 192 0 Z M 256 192 L 256 256 L 192.5 256 L 160 223 L 128 192 L 128 128 L 192 128 Z" />
          </svg>
        </div>
        <button id="nav-hamburger" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen}
          aria-label="Toggle menu"
          className="nav-drop flex md:hidden bg-black/60 backdrop-blur-md rounded-full p-2 text-white">
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>

      {/* Mobile dropdown */}
      {menuOpen && (
        <div className="fixed top-0 left-0 right-0 z-40 bg-[#080810] border-b border-white/10 pt-16 pb-6 px-5 shadow-lg md:hidden">
          <nav aria-label="Mobile navigation">
            {NAV_LINKS.map((link, i) => (
              <button key={link.label} id={`mobile-link-${i}`}
                className="block w-full text-left text-gray-300 py-3 border-b border-white/10 text-sm font-medium hover:text-white transition-colors"
                onClick={() => handleNav(link.href)}>
                {link.label}
              </button>
            ))}
            <button id="nav-cta-mobile"
              className="mt-5 w-full bg-red-600 text-white text-sm font-semibold px-5 py-3 rounded-full hover:bg-red-500 transition-colors"
              onClick={() => handleNav('#contact')}>
              Connect
            </button>
          </nav>
        </div>
      )}
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════
   HERO
═══════════════════════════════════════════════════════════════ */

function Hero() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const revealDivRef = useRef<HTMLDivElement>(null);
  const patternRef = useRef<SVGPatternElement>(null);
  const rafRef = useRef<number>(0);

  const smoothCursor = useRef({ x: -999, y: -999 });
  const targetCursor = useRef({ x: -999, y: -999 });
  const gridOffset = useRef({ x: 0, y: 0 });
  const targetGrid = useRef({ x: 0, y: 0 });

  const onMouseMove = useCallback((e: MouseEvent) => {
    targetCursor.current = { x: e.clientX, y: e.clientY };
    const nx = e.clientX / window.innerWidth;
    const ny = e.clientY / window.innerHeight;
    targetGrid.current = { x: (nx - 0.5) * 16, y: (ny - 0.5) * 16 };
  }, []);

  useEffect(() => {
    window.addEventListener('mousemove', onMouseMove);
    const tick = () => {
      smoothCursor.current.x += (targetCursor.current.x - smoothCursor.current.x) * 0.1;
      smoothCursor.current.y += (targetCursor.current.y - smoothCursor.current.y) * 0.1;
      gridOffset.current.x += (targetGrid.current.x - gridOffset.current.x) * 0.06;
      gridOffset.current.y += (targetGrid.current.y - gridOffset.current.y) * 0.06;

      if (patternRef.current) {
        patternRef.current.setAttribute('x', String(gridOffset.current.x));
        patternRef.current.setAttribute('y', String(gridOffset.current.y));
      }

      const canvas = canvasRef.current;
      const revealDiv = revealDivRef.current;
      if (canvas && revealDiv) {
        const w = window.innerWidth;
        const h = window.innerHeight;
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, w, h);
          const cx = smoothCursor.current.x;
          const cy = smoothCursor.current.y;
          if (cx > -500) {
            const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 260);
            grad.addColorStop(0, 'rgba(0,0,0,1)');
            grad.addColorStop(0.4, 'rgba(0,0,0,1)');
            grad.addColorStop(0.6, 'rgba(0,0,0,0.75)');
            grad.addColorStop(0.75, 'rgba(0,0,0,0.4)');
            grad.addColorStop(0.88, 'rgba(0,0,0,0.12)');
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, w, h);
          }
          const url = canvas.toDataURL();
          revealDiv.style.maskImage = `url("${url}")`;
          (revealDiv.style as unknown as Record<string, string>)['-webkit-mask-image'] = `url("${url}")`;
          revealDiv.style.maskSize = '100% 100%';
          (revealDiv.style as unknown as Record<string, string>)['-webkit-mask-size'] = '100% 100%';
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => { window.removeEventListener('mousemove', onMouseMove); cancelAnimationFrame(rafRef.current); };
  }, [onMouseMove]);

  return (
    <section id="hero" className="relative overflow-hidden scanlines" style={{ height: '100dvh' }} aria-label="Hero section">
      {/* Grid */}
      <div className="absolute inset-0" style={{ zIndex: 0, opacity: 0.1 }} aria-hidden="true">
        <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern ref={patternRef} id="grid" x="0" y="0" width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#64748b" strokeWidth="0.6" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
        </svg>
      </div>

      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

      {/* Base image — scroll-driven scale+blur by ScrollEngine */}
      <div id="hero-bg1"
        className="absolute inset-0 bg-center bg-cover"
        style={{ zIndex: 10, backgroundImage: `url("${BG_IMAGE_1}")`, transformOrigin: 'center center' }}
        aria-hidden="true" />

      {/* Reveal image */}
      <div id="hero-bg2" ref={revealDivRef} className="absolute inset-0 bg-center bg-cover"
        style={{ zIndex: 30, backgroundImage: `url("${BG_IMAGE_2}")`, maskImage: 'none', WebkitMaskImage: 'none', transformOrigin: 'center center' }}
        aria-hidden="true" />

      {/* Arc stats */}
      <ArcStats />

      {/* Hero text — IDs for ScrollEngine-driven dissolution on scroll */}
      <div className="absolute bottom-12 sm:bottom-16 md:bottom-24 left-5 sm:left-8 md:left-12 max-w-[300px] sm:max-w-md" style={{ zIndex: 50 }}>
        <p id="hero-eyebrow" className="text-[11px] sm:text-xs font-semibold tracking-[0.12em] text-white/90 mb-3 font-space">
          <AnimatedWord text="AI/ML Engineer · AWS Certified MLA-C01" delay={0.1} />
        </p>
        <h1 id="hero-title" className="text-4xl sm:text-5xl md:text-6xl leading-[1.05] tracking-[-0.04em] text-white mb-4 font-sora font-extrabold">
          <AnimatedChar text="Saksham Asopa" delay={0.2} stagger={0.03} />
        </h1>
        <p id="hero-subtitle" className="text-sm sm:text-base text-white/80 leading-relaxed mb-7 font-space">
          <AnimatedWord text="Building intelligent systems at the edge of data, cloud, and human decision-making. Python · TensorFlow · AWS SageMaker." delay={0.6} stagger={0.02} />
        </p>
        <div id="hero-cta-group" className="flex gap-3 flex-wrap">
          <button id="hero-cta"
            onClick={() => document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' })}
            className="group relative overflow-hidden bg-white text-gray-900 font-semibold px-7 sm:px-8 py-3 sm:py-3.5 rounded-full shadow-lg shadow-black/20 transition-transform duration-200 hover:scale-[1.04] active:scale-95">
            <span className="relative z-10">View Projects</span>
            <span className="absolute inset-0 -translate-x-full group-hover:translate-x-full bg-gradient-to-r from-transparent via-white/60 to-transparent pointer-events-none"
              style={{ transition: 'transform 700ms ease' }} aria-hidden="true" />
          </button>
          <button id="hero-contact"
            onClick={() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })}
            className="border border-white/30 text-white font-medium px-7 sm:px-8 py-3 sm:py-3.5 rounded-full hover:bg-white/10 transition-all duration-200 hover:scale-[1.04] active:scale-95">
            Get in Touch
          </button>
        </div>
      </div>

      {/* Scroll cue */}
      <div id="hero-scroll-cue" className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 opacity-50" style={{ zIndex: 50 }}>
        <span className="text-white text-[10px] tracking-[0.2em]">SCROLL</span>
        <div className="w-px h-8 bg-gradient-to-b from-white to-transparent" />
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   ABOUT
═══════════════════════════════════════════════════════════════ */

function About() {
  const contacts = [
    { label: 'Email', value: 'asopasaksham518@gmail.com', href: 'mailto:asopasaksham518@gmail.com' },
    { label: 'LinkedIn', value: 'linkedin.com/in/saksham-asopa', href: 'https://linkedin.com/in/saksham-asopa' },
    { label: 'GitHub', value: 'github.com/SakshamAsopa', href: 'https://github.com/SakshamAsopa' },
    { label: 'Location', value: 'Kolkata, India', href: null },
    { label: 'Phone', value: '+91-8910261906', href: 'tel:+918910261906' },
  ];

  return (
    <section id="about" className="bg-[#080810] py-24 sm:py-32 px-5 sm:px-8 md:px-16 lg:px-24">
      <div className="max-w-6xl mx-auto">
        <div className="grid md:grid-cols-2 gap-16 items-start">
          {/* Left — slides from left */}
          <div id="about-left">
            <p id="about-label" className="section-label mb-4">// ABOUT</p>
            <h2 className="text-3xl sm:text-4xl md:text-5xl text-white tracking-[-0.02em] leading-tight mb-8 font-sora font-bold">
              <AnimatedWord text="Building AI that matters." />
            </h2>
            <div className="space-y-5 text-gray-400 text-sm sm:text-base leading-relaxed font-space">
              <p>
                I'm <HighlightedKeyword text="Saksham Asopa" glow="rgba(120, 100, 255, 0.5)" className="font-semibold" /> — an <HighlightedKeyword text="AI/ML Engineer" glow="rgba(100, 200, 255, 0.5)" />
                based in Kolkata, India, with hands-on experience developing machine learning solutions
                using Python, TensorFlow, Scikit-learn, FastAPI, and AWS.
              </p>
              <p>
                I specialize in <span className="text-red-400">predictive analytics</span>, time-series
                forecasting, feature engineering, model evaluation, and cloud-based AI applications.
                As an <HighlightedKeyword text="AWS Certified Machine Learning Engineer – Associate (MLA-C01)" glow="rgba(255, 100, 100, 0.4)" />,
                I bridge the gap between raw data and actionable business intelligence.
              </p>
              <p>
                Currently pursuing my B.Tech in Information Technology at GCECT Kolkata (CGPA 8.67/10),
                graduating 2026. I thrive at the intersection of research and production — from
                ISI research internships to deploying real-world forecasting systems on AWS SageMaker.
              </p>
            </div>
          </div>

          {/* Right — slides from right */}
          <div id="about-right" className="space-y-4">
            {/* Contact links */}
            <div className="glass-card rounded-2xl p-6">
              <p className="section-label mb-5">// CONTACT</p>
              <div className="space-y-4">
                {contacts.map((c) => (
                  <div key={c.label} className="flex items-start gap-3">
                    <span className="text-red-500 text-xs font-semibold tracking-widest mt-0.5 w-16 flex-shrink-0">{c.label}</span>
                    {c.href ? (
                      <a href={c.href} target={c.href.startsWith('http') ? '_blank' : undefined}
                        rel="noopener noreferrer"
                        className="text-gray-300 text-sm hover:text-white transition-colors break-all">
                        {c.value}
                      </a>
                    ) : (
                      <span className="text-gray-300 text-sm">{c.value}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Education card */}
            <div className="glass-card-cyan glass-card rounded-2xl p-6">
              <p className="section-label mb-4" style={{ color: '#06b6d4' }}>// EDUCATION</p>
              <h3 className="text-white font-semibold text-base mb-1">B.Tech — Information Technology</h3>
              <p className="text-gray-400 text-sm mb-3">Government College of Engineering and Ceramic Technology, Kolkata</p>
              <div className="flex items-center gap-4 flex-wrap">
                <span className="text-xs text-gray-500">2022 – 2026</span>
                <span className="text-cyan-400 font-bold text-lg">8.67 <span className="text-xs font-normal text-gray-400">/ 10 CGPA</span></span>
              </div>
            </div>

            {/* AWS cert badge */}
            <div className="glass-card rounded-2xl p-6 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#232F3E] flex items-center justify-center flex-shrink-0">
                {/* Official AWS logo */}
                <svg viewBox="0 0 80 48" xmlns="http://www.w3.org/2000/svg" className="w-9 h-auto">
                  <path d="M22.192 20.338c0 .814.088 1.472.242 1.956.176.484.418.99.748 1.54.11.176.154.352.154.506 0 .22-.132.44-.418.66l-1.386.924c-.198.132-.396.198-.572.198-.22 0-.44-.11-.66-.308a6.896 6.896 0 01-.792-1.034 17.44 17.44 0 01-.682-1.298c-1.716 2.024-3.872 3.036-6.468 3.036-1.848 0-3.322-.528-4.4-1.584-1.078-1.056-1.628-2.464-1.628-4.224 0-1.87.66-3.388 1.98-4.532 1.32-1.144 3.08-1.716 5.324-1.716.748 0 1.518.066 2.332.176.814.11 1.65.286 2.53.484v-1.606c0-1.672-.352-2.838-1.034-3.52-.704-.682-1.892-1.012-3.586-1.012-.77 0-1.562.088-2.376.286-.814.198-1.606.462-2.376.814-.352.154-.616.242-.77.286-.154.044-.264.066-.352.066-.308 0-.462-.22-.462-.682v-1.078c0-.352.044-.616.154-.77.11-.154.308-.308.616-.462.77-.396 1.694-.726 2.772-.99 1.078-.286 2.222-.418 3.432-.418 2.618 0 4.532.594 5.764 1.782 1.21 1.188 1.826 2.992 1.826 5.412v7.128zm-8.954 3.344c.726 0 1.474-.132 2.266-.396.792-.264 1.496-.748 2.09-1.43.352-.418.616-.88.748-1.408.132-.528.22-1.166.22-1.914v-.924a18.397 18.397 0 00-2.024-.374 16.486 16.486 0 00-2.068-.132c-1.474 0-2.552.286-3.278.88-.726.594-1.078 1.43-1.078 2.53 0 1.034.264 1.804.814 2.332.528.55 1.298.836 2.31.836zm17.644 2.376c-.396 0-.66-.066-.836-.22-.176-.132-.33-.44-.462-.858L26.53 9.748c-.132-.44-.198-.726-.198-.88 0-.352.176-.55.528-.55h2.156c.418 0 .704.066.858.22.176.132.308.44.44.858l3.41 13.442 3.168-13.442c.11-.44.242-.726.418-.858.176-.132.484-.22.88-.22h1.76c.418 0 .704.066.88.22.176.132.33.44.418.858l3.212 13.618 3.52-13.618c.132-.44.286-.726.44-.858.176-.132.462-.22.858-.22h2.046c.352 0 .55.176.55.55 0 .11-.022.22-.044.352-.022.132-.066.308-.154.572L45.694 25.18c-.132.44-.286.726-.462.858-.176.132-.462.22-.836.22h-1.892c-.418 0-.704-.066-.88-.22-.176-.154-.33-.44-.418-.88l-3.146-13.09-3.124 13.068c-.11.44-.242.726-.418.88-.176.154-.484.22-.88.22h-1.892zm25.19.572c-1.144 0-2.288-.132-3.388-.418-1.1-.286-1.958-.594-2.53-.968-.352-.22-.594-.462-.682-.682a1.72 1.72 0 01-.132-.66v-1.122c0-.462.176-.682.506-.682.132 0 .264.022.396.066.132.044.33.132.55.22.748.33 1.562.594 2.42.77.88.176 1.738.264 2.618.264 1.386 0 2.464-.242 3.212-.726.748-.484 1.144-1.188 1.144-2.09 0-.616-.198-1.122-.594-1.54-.396-.418-1.144-.792-2.222-1.144l-3.19-1.012c-1.606-.506-2.794-1.254-3.52-2.244-.726-.968-1.1-2.046-1.1-3.19 0-.924.198-1.738.594-2.442.396-.704.946-1.32 1.628-1.804.682-.506 1.452-.88 2.354-1.144.902-.264 1.848-.374 2.838-.374.506 0 1.034.022 1.54.11.528.066 1.012.176 1.496.286.462.132.902.264 1.32.418.418.154.748.308.99.462.33.198.572.396.704.616.132.198.198.462.198.792v1.034c0 .462-.176.704-.506.704-.176 0-.462-.088-.836-.264-.748-.33-1.782-.638-3.08-.638-1.254 0-2.244.198-2.948.616-.704.418-1.056 1.056-1.056 1.958 0 .616.22 1.144.66 1.562.44.418 1.254.814 2.42 1.188l3.124.99c1.584.506 2.728 1.21 3.41 2.112.682.902 1.012 1.936 1.012 3.08 0 .946-.198 1.804-.572 2.552-.396.748-.946 1.408-1.65 1.936-.704.55-1.54.946-2.508 1.232-.99.308-2.046.462-3.168.462z" fill="#FF9900" />
                  <path d="M63.388 33.304c-7.612 5.632-18.678 8.624-28.18 8.624-13.332 0-25.344-4.93-34.43-13.134-.714-.644-.076-1.518.782-1.02 9.81 5.698 21.934 9.13 34.474 9.13 8.448 0 17.732-1.75 26.28-5.39 1.29-.55 2.37.846 1.074 1.79zm3.036-3.454c-.968-1.24-6.402-.588-8.844-.296-.74.09-.856-.552-.188-1.018 4.332-3.044 11.44-2.166 12.26-1.146.82 1.032-.216 8.148-4.28 11.556-.626.522-1.22.244-.944-.44.912-2.28 2.964-7.41 1.996-8.656z" fill="#FF9900" />
                </svg>
              </div>
              <div>
                <p className="text-white font-semibold text-sm">AWS Certified ML Engineer – Associate</p>
                <p className="text-gray-500 text-xs mt-0.5">MLA-C01 · Amazon Web Services · <a href="https://www.credly.com/badges/e5d146c6-eb02-46b2-906a-d97bc8098603/public_url" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors duration-200 underline">
                  Verified on Credly
                </a></p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   EXPERIENCE
═══════════════════════════════════════════════════════════════ */

function Experience() {
  return (
    <section id="experience" className="bg-[#060609] py-24 sm:py-32 px-5 sm:px-8 md:px-16 lg:px-24">
      <div className="max-w-4xl mx-auto">
        <p id="exp-label" className="section-label mb-4">// EXPERIENCE</p>
        <h2 className="text-3xl sm:text-4xl md:text-5xl text-white tracking-[-0.02em] leading-tight mb-16 font-sora font-bold">
          <AnimatedWord text="Where I've worked." />
        </h2>

        <div className="relative">
          {/* Timeline vertical line */}
          <div className="absolute left-4 top-0 bottom-0 w-px timeline-line hidden sm:block" />

          <div className="space-y-10">
            {EXPERIENCE.map((job, i) => (
              <div key={i} data-scroll-exp className="relative sm:pl-14">
                {/* Timeline dot */}
                <div className={`hidden sm:flex absolute left-0 top-1.5 w-8 h-8 rounded-full border-2 items-center justify-center
                  ${job.accent === 'red' ? 'border-red-500 bg-red-500/10' : 'border-cyan-500 bg-cyan-500/10'}`}>
                  <div className={`w-2.5 h-2.5 rounded-full ${job.accent === 'red' ? 'bg-red-500' : 'bg-cyan-400'}`} />
                </div>

                <div className="glass-card rounded-2xl p-6 sm:p-8">
                  {/* Header */}
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-5">
                    <div>
                      <h3 className="text-white font-sora font-semibold text-lg sm:text-xl">{job.role}</h3>
                      <p className={`text-sm font-medium mt-0.5 ${job.accent === 'red' ? 'text-red-400' : 'text-cyan-400'}`}>
                        {job.company}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-gray-400 text-xs tracking-wider">{job.period}</p>
                      <span className={`mt-1 inline-block text-[10px] px-2 py-0.5 rounded-full tracking-wider
                        ${job.accent === 'red' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'}`}>
                        {job.type}
                      </span>
                    </div>
                  </div>

                  {/* Bullets */}
                  <ul className="space-y-2.5 mb-5">
                    {job.bullets.map((b, j) => (
                      <li key={j} className="flex items-start gap-3 text-gray-400 text-sm leading-relaxed">
                        <span className={`mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0 ${job.accent === 'red' ? 'bg-red-500' : 'bg-cyan-400'}`} />
                        {b}
                      </li>
                    ))}
                  </ul>

                  {/* Tags */}
                  <div className="flex flex-wrap gap-2">
                    {job.tags.map((t) => (
                      <span key={t} className="skill-tag text-xs px-2.5 py-1 rounded-full text-gray-400">{t}</span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   PROJECTS
═══════════════════════════════════════════════════════════════ */

function Projects() {
  return (
    <section id="projects" className="bg-[#080810] py-24 sm:py-32 px-5 sm:px-8 md:px-16 lg:px-24">
      <div className="max-w-6xl mx-auto">
        <p id="proj-label" className="section-label mb-4">// PROJECTS</p>
        <h2 className="text-3xl sm:text-4xl md:text-5xl text-white tracking-[-0.02em] leading-tight mb-4 font-sora font-bold">
          <AnimatedWord text="What I've built." />
        </h2>
        <p className="text-gray-500 text-sm mb-16 max-w-lg">
          End-to-end machine learning systems — from data pipelines to deployed interfaces.
        </p>

        {/* perspective-cards enables rotateX 3D depth effect on scroll-in */}
        <div className="perspective-cards grid md:grid-cols-2 gap-6">
          {PROJECTS.map((project, i) => (
            <div key={i} data-scroll-card
              className={`glass-card ${project.accent === 'cyan' ? 'glass-card-cyan' : ''} rounded-2xl p-6 sm:p-8 flex flex-col`}>
              {/* Top accent bar */}
              <div className={`h-0.5 w-12 mb-6 rounded-full ${project.accent === 'red' ? 'bg-red-500' : 'bg-cyan-400'}`} />

              <h3 className="text-white font-sora font-semibold text-lg sm:text-xl mb-3 leading-snug">{project.title}</h3>
              <p className="text-gray-400 text-sm leading-relaxed mb-6 flex-1">{project.description}</p>

              {/* Metrics */}
              <div className="flex gap-6 mb-6">
                {project.metrics.map((m) => (
                  <div key={m.label}>
                    <p className="text-[10px] text-gray-600 tracking-widest uppercase mb-0.5">{m.label}</p>
                    <p className={`font-bold text-base ${project.accent === 'red' ? 'text-red-400' : 'text-cyan-400'}`}>{m.value}</p>
                  </div>
                ))}
              </div>

              {/* Tech tags */}
              <div className="flex flex-wrap gap-2 mb-6">
                {project.tags.map((t) => (
                  <span key={t} className="skill-tag text-xs px-2.5 py-1 rounded-full text-gray-400">{t}</span>
                ))}
              </div>

              {/* Link */}
              {project.github && (
                <a href={project.github} target="_blank" rel="noopener noreferrer"
                  id={`project-link-${i}`}
                  className={`inline-flex items-center gap-2 text-xs font-semibold tracking-wider
                    ${project.accent === 'red' ? 'text-red-400 hover:text-red-300' : 'text-cyan-400 hover:text-cyan-300'}
                    transition-colors`}>
                  VIEW ON GITHUB →
                </a>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   SKILLS
═══════════════════════════════════════════════════════════════ */

function Skills() {
  return (
    <section id="skills" className="bg-[#060609] py-24 sm:py-32 px-5 sm:px-8 md:px-16 lg:px-24">
      <div className="max-w-6xl mx-auto">
        <p id="skills-label" className="section-label mb-4">// SKILLS</p>
        <h2 className="text-3xl sm:text-4xl md:text-5xl text-white tracking-[-0.02em] leading-tight mb-16 font-sora font-bold">
          <AnimatedWord text="My tech stack." />
        </h2>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {SKILLS.map((group, i) => (
            <div key={i} data-scroll-skill className="glass-card rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-5">
                <span className="text-red-500 text-lg font-mono" aria-hidden="true">{group.icon}</span>
                <p className="text-white font-semibold text-sm tracking-wide">{group.category}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {group.items.map((item) => (
                  <span key={item} className="skill-tag text-xs px-2.5 py-1 rounded-full text-gray-400 cursor-default">
                    {item}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   CONTACT / FOOTER
═══════════════════════════════════════════════════════════════ */

function Contact() {
  const formRef = useRef<HTMLFormElement>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');

  const sendEmail = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!formRef.current) return;

    setIsSubmitting(true);
    setStatus('idle');

    // Fetch credentials from Vite environment variables (.env file)
    const SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID || '';
    const TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID || '';
    const PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY || '';

    if (!SERVICE_ID || !TEMPLATE_ID || !PUBLIC_KEY) {
      console.error("EmailJS credentials are missing in the .env file.");
      setStatus('error');
      setIsSubmitting(false);
      setTimeout(() => setStatus('idle'), 5000);
      return;
    }

    emailjs.sendForm(SERVICE_ID, TEMPLATE_ID, formRef.current, PUBLIC_KEY)
      .then(() => {
        setStatus('success');
        formRef.current?.reset();
      }, () => {
        setStatus('error');
      })
      .finally(() => {
        setIsSubmitting(false);
        setTimeout(() => setStatus('idle'), 5000);
      });
  };

  return (
    <section id="contact" className="bg-[#080810] pt-24 sm:pt-32 px-5 sm:px-8 md:px-16 lg:px-24">
      <div className="max-w-6xl mx-auto">
        <p className="section-label mb-4">// CONTACT</p>

        <div className="grid lg:grid-cols-2 gap-16 lg:gap-24 items-start">
          {/* Left Column - Text and Details */}
          <div>
            <h2 id="contact-heading" className="text-3xl sm:text-4xl md:text-6xl text-white tracking-[-0.04em] leading-tight mb-6 font-sora font-extrabold">
              <AnimatedWord text="Let's build" />
              <br />
              <span className="text-red-500"><AnimatedWord text="something together." delay={0.2} /></span>
            </h2>
            <p id="contact-sub" className="text-gray-400 text-sm sm:text-base leading-relaxed mb-12 max-w-lg">
              Open to full-time roles, research collaborations, and freelance ML projects.
              Drop me a message and I'll get back to you promptly.
            </p>

            <div id="contact-cta" className="flex flex-col sm:flex-row gap-4 mb-20 lg:mb-0">
              <a href="https://linkedin.com/in/saksham-asopa" target="_blank" rel="noopener noreferrer" id="contact-linkedin"
                className="inline-flex items-center justify-center border border-white/20 text-white font-medium px-8 py-4 rounded-full hover:bg-white/10 hover:border-white/40 transition-all duration-200 hover:scale-[1.04] active:scale-95">
                LinkedIn Profile
              </a>
              <a href="https://github.com/SakshamAsopa" target="_blank" rel="noopener noreferrer" id="contact-github"
                className="inline-flex items-center justify-center border border-white/20 text-white font-medium px-8 py-4 rounded-full hover:bg-white/10 hover:border-white/40 transition-all duration-200 hover:scale-[1.04] active:scale-95">
                GitHub
              </a>
            </div>
          </div>

          {/* Right Column - Contact Form */}
          <div className="glass-card rounded-3xl p-8 sm:p-10 relative overflow-hidden">
            <h3 className="text-xl text-white font-semibold mb-8">Send a message</h3>
            <form ref={formRef} onSubmit={sendEmail} className="space-y-6 relative z-10">
              <div>
                <label htmlFor="user_name" className="block text-xs font-medium tracking-widest text-gray-400 uppercase mb-2">Name</label>
                <input type="text" name="user_name" id="user_name" required
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-red-500/50 focus:ring-1 focus:ring-red-500/50 transition-all"
                  placeholder="John Doe" />
              </div>
              <div>
                <label htmlFor="user_email" className="block text-xs font-medium tracking-widest text-gray-400 uppercase mb-2">Email</label>
                <input type="email" name="user_email" id="user_email" required
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-red-500/50 focus:ring-1 focus:ring-red-500/50 transition-all"
                  placeholder="john@example.com" />
              </div>
              <div>
                <label htmlFor="message" className="block text-xs font-medium tracking-widest text-gray-400 uppercase mb-2">Message</label>
                <textarea name="message" id="message" rows={4} required
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-red-500/50 focus:ring-1 focus:ring-red-500/50 transition-all resize-none"
                  placeholder="How can we collaborate?"></textarea>
              </div>
              <button type="submit" disabled={isSubmitting}
                className="w-full bg-red-600 hover:bg-red-500 disabled:bg-red-600/50 disabled:cursor-not-allowed text-white font-semibold py-4 rounded-xl transition-all duration-200 hover:scale-[1.02] active:scale-95 shadow-lg shadow-red-900/20">
                {isSubmitting ? 'Sending...' : 'Send Message →'}
              </button>

              {status === 'success' && (
                <p className="text-green-400 text-sm text-center mt-4">Message sent successfully! I'll get back to you soon.</p>
              )}
              {status === 'error' && (
                <p className="text-red-400 text-sm text-center mt-4">Failed to send message. Please try again later or email directly.</p>
              )}
            </form>
          </div>
        </div>

        {/* Footer */}
        <div id="contact-footer" className="mt-24 border-t border-white/10 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <svg width="18" height="18" viewBox="0 0 256 256" fill="white" opacity="0.4" aria-hidden="true">
              <path d="M 256 64 L 256 128 L 192.5 128 L 160 95 L 128 64 L 96 95 L 63.5 128 L 64 128 L 128 192 L 128 256 L 64.5 256 L 32 223 L 0 192 L 0 64 L 64 0 L 192 0 Z M 256 192 L 256 256 L 192.5 256 L 160 223 L 128 192 L 128 128 L 192 128 Z" />
            </svg>
            <span className="text-gray-600 text-xs tracking-widest">SAKSHAM ASOPA · {new Date().getFullYear()}</span>
          </div>
          <span className="text-gray-700 text-xs">AI/ML Engineer · Kolkata, India</span>
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   APP
═══════════════════════════════════════════════════════════════ */

export default function App() {
  return (
    <div
      className="min-h-screen bg-[#080810] tracking-[-0.02em]"
      style={{ fontFamily: "'JetBrains Mono', monospace" }}
    >
      {/* Background depth orbs — fixed, parallax via CSS vars set by ScrollEngine */}
      <div className="bg-orb bg-orb-1" aria-hidden="true" />
      <div className="bg-orb bg-orb-2" aria-hidden="true" />
      <div className="bg-orb bg-orb-3" aria-hidden="true" />

      {/* Effects */}
      <ParticleTrail />
      <ScrollEngine />

      <Hero />
      <About />
      <Experience />
      <Projects />
      <Skills />
      <Contact />
      <FloatingNav />
    </div>
  );
}
