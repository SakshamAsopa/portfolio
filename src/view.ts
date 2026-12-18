import { createContext, useContext } from 'react';

export type View = 'business' | 'tech';

export const ViewContext = createContext<{ view: View; setView: (v: View) => void } | undefined>(undefined);

export function useView() {
  const ctx = useContext(ViewContext);
  if (!ctx) throw new Error('useView must be used within ViewProvider');
  return ctx;
}
