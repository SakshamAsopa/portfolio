import { useCallback, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { ThemeContext, type Theme } from './ThemeContextInstance';
import { withTransition } from './lib';

/* Only a choice the visitor made is stored. Without one the site opens in dark,
   which is the look it is designed around. Keep the key in sync with index.html. */
const THEME_STORAGE_KEY = 'saksham-portfolio-theme-choice';

const readChoice = (): Theme => {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
};

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.toggle('light', theme === 'light');
  root.classList.toggle('dark', theme === 'dark');
  root.setAttribute('data-theme', theme);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#f6f5f9' : '#0a0810');
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setState] = useState<Theme>(readChoice);

  useLayoutEffect(() => { applyTheme(theme); }, [theme]);

  const change = useCallback((next: Theme, origin?: { x: number; y: number }) => {
    try { localStorage.setItem(THEME_STORAGE_KEY, next); } catch { /* storage unavailable */ }
    withTransition('theme', () => { applyTheme(next); setState(next); }, origin);
  }, []);

  const value = useMemo(() => ({
    theme,
    isDark: theme === 'dark',
    toggleTheme: (origin?: { x: number; y: number }) => change(theme === 'dark' ? 'light' : 'dark', origin),
    setTheme: (next: Theme) => change(next),
  }), [theme, change]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
