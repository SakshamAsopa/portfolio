import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { ViewContext, type View } from './view';
import { withTransition } from './lib';
import { showVisible } from './fx/reveal';
import { jumpTo } from './fx/scroll';

const KEY = 'saksham-portfolio-view';

function initial(): View {
  try {
    const q = new URLSearchParams(location.search).get('view');
    if (q === 'tech' || q === 'technical') return 'tech';
    if (q === 'business') return 'business';
    const saved = localStorage.getItem(KEY);
    if (saved === 'tech' || saved === 'business') return saved;
  } catch { /* ignore */ }
  return 'business';
}

/** The two views differ in length, so hold on to whatever the reader is looking at */
function keepPlace(update: () => void) {
  const mid = innerHeight * 0.4;
  const anchor = [...document.querySelectorAll<HTMLElement>('[data-anchor]')]
    .filter((el) => { const r = el.getBoundingClientRect(); return r.top <= mid && r.bottom > 0; })
    .pop();
  const before = anchor?.getBoundingClientRect().top;
  update();
  if (anchor?.isConnected && before !== undefined) {
    jumpTo(scrollY + anchor.getBoundingClientRect().top - before);
  }
  showVisible();
}

export function ViewProvider({ children }: { children: ReactNode }) {
  const [view, setState] = useState<View>(initial);

  const setView = useCallback((next: View) => {
    try { localStorage.setItem(KEY, next); } catch { /* ignore */ }
    withTransition('view', () => setState(next), undefined, keepPlace);
  }, []);

  const value = useMemo(() => ({ view, setView }), [view, setView]);
  return <ViewContext.Provider value={value}>{children}</ViewContext.Provider>;
}
