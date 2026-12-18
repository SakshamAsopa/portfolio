import { useEffect, useState } from 'react';
import { Cookie } from 'lucide-react';

/* Compact, non-blocking consent toast. Same storage keys as before. */

const STORAGE_KEY = 'saksham-cookie-consent';

export default function CookieConsent() {
  const [visible, setVisible] = useState(false);
  const [prefs, setPrefs] = useState(false);
  const [analytics, setAnalytics] = useState(true);

  useEffect(() => {
    try { if (localStorage.getItem(STORAGE_KEY)) return; } catch { return; }
    const t = setTimeout(() => setVisible(true), 2500);
    return () => clearTimeout(t);
  }, []);

  const save = (consent: 'accepted' | 'declined', analyticsOn = consent === 'accepted') => {
    try {
      localStorage.setItem(STORAGE_KEY, consent);
      if (!analyticsOn) localStorage.setItem(`${STORAGE_KEY}-analytics`, 'false');
    } catch { /* storage unavailable */ }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div role="region" aria-label="Cookie consent" className="palette-in fixed z-[90] bottom-4 left-4 right-4 sm:right-auto sm:max-w-sm card p-4 shadow-2xl">
      <div className="flex gap-3">
        <span className="w-8 h-8 shrink-0 rounded-lg border border-line bg-surface grid place-items-center text-accent"><Cookie size={15} /></span>
        <div className="text-sm">
          <p className="font-medium text-fg">Privacy-friendly by default</p>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">
            Local storage remembers your theme. Optional analytics only run if you allow them.
          </p>
        </div>
      </div>

      {prefs && (
        <div className="mt-4 rounded-lg border border-line divide-y divide-line text-[13px]">
          <div className="flex items-center justify-between p-3">
            <span className="text-fg">Essential</span>
            <span className="font-mono text-xs text-faint">always on</span>
          </div>
          <div className="flex items-center justify-between p-3">
            <label htmlFor="consent-analytics" className="text-fg">Analytics</label>
            <button
              id="consent-analytics"
              type="button"
              role="switch"
              aria-checked={analytics}
              onClick={() => setAnalytics((a) => !a)}
              className={`relative w-9 h-5 rounded-full transition-colors ${analytics ? 'bg-accent' : 'bg-line-strong'}`}
            >
              <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${analytics ? 'translate-x-4' : ''}`} />
            </button>
          </div>
        </div>
      )}

      <div className="mt-4 flex items-center gap-2">
        {prefs ? (
          <button type="button" onClick={() => save(analytics ? 'accepted' : 'declined', analytics)} className="btn btn-primary h-9 text-[13px] flex-1">Save</button>
        ) : (
          <>
            <button type="button" onClick={() => save('accepted')} className="btn btn-primary h-9 text-[13px] flex-1">Accept</button>
            <button type="button" onClick={() => save('declined')} className="btn btn-ghost h-9 text-[13px] flex-1">Decline</button>
          </>
        )}
        <button type="button" onClick={() => setPrefs((p) => !p)} className="h-9 px-2 text-[13px] text-muted hover:text-fg underline-offset-4 hover:underline">
          {prefs ? 'Back' : 'Settings'}
        </button>
      </div>
    </div>
  );
}
