import React, { useEffect, useRef, useState } from 'react';

/**
 * Custom hook to detect when an element scrolls into view.
 * Triggers only once.
 */
function useReveal(threshold = 0.1, rootMargin = '0px 0px -50px 0px') {
  const ref = useRef<HTMLSpanElement>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Check if user prefers reduced motion; if so, immediately reveal
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setRevealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold, rootMargin]);

  return { ref, revealed };
}

/**
 * Splits a string into words and staggers their entry animation.
 * Ideal for section headings and short paragraphs.
 */
export function AnimatedWord({ 
  text, 
  className = '', 
  stagger = 0.05, 
  delay = 0 
}: { 
  text: string; 
  className?: string; 
  stagger?: number; 
  delay?: number;
}) {
  const { ref, revealed } = useReveal();
  const words = text.split(' ');

  return (
    <span ref={ref} className={`inline-block ${className} ${revealed ? 'revealed' : ''}`}>
      {words.map((word, i) => (
        <React.Fragment key={i}>
          <span className="word-wrapper">
            <span 
              className="word-inner"
              style={{ transitionDelay: `${delay + (i * stagger)}s` }}
            >
              {word}
            </span>
          </span>
          {i !== words.length - 1 && <span className="inline-block">&nbsp;</span>}
        </React.Fragment>
      ))}
    </span>
  );
}

/**
 * Splits a string into individual characters and staggers their entry.
 * Ideal for high-impact Hero text.
 */
export function AnimatedChar({ 
  text, 
  className = '', 
  stagger = 0.02, 
  delay = 0 
}: { 
  text: string; 
  className?: string; 
  stagger?: number; 
  delay?: number;
}) {
  const { ref, revealed } = useReveal(0.1, '0px 0px 0px 0px'); // Hero triggers faster
  const chars = text.split('');

  return (
    <span ref={ref} className={`inline-block ${className} ${revealed ? 'revealed' : ''}`}>
      {chars.map((char, i) => {
        if (char === ' ') {
          return <span key={i} className="inline-block w-[0.25em]">&nbsp;</span>;
        }
        return (
          <span key={i} className="char-wrapper">
            <span 
              className="char-inner"
              style={{ transitionDelay: `${delay + (i * stagger)}s` }}
            >
              {char}
            </span>
          </span>
        );
      })}
    </span>
  );
}

/**
 * Wraps a keyword and applies a subtle glowing entrance animation.
 */
export function HighlightedKeyword({ 
  text, 
  className = '', 
  glow = 'rgba(120, 100, 255, 0.4)' 
}: { 
  text: string; 
  className?: string; 
  glow?: string;
}) {
  const { ref, revealed } = useReveal(0.5);
  
  return (
    <span 
      ref={ref} 
      className={`highlight-glow ${className} ${revealed ? 'revealed' : ''}`}
      style={{ '--glow-color': glow } as React.CSSProperties}
    >
      {text}
    </span>
  );
}
