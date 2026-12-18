import { useCallback, useState, type ReactNode } from 'react';
import { ViewContext, type View } from './view';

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

export function ViewProvider({ children }: { children: ReactNode }) {
  const [view, setViewState] = useState<View>(initial);
  const setView = useCallback((v: View) => {
    setViewState(v);
    try { localStorage.setItem(KEY, v); } catch { /* ignore */ }
  }, []);
  return <ViewContext.Provider value={{ view, setView }}>{children}</ViewContext.Provider>;
}
