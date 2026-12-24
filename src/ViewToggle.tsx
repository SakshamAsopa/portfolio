import type { KeyboardEvent } from 'react';
import { useView, type View } from './view';

const OPTIONS: { id: View; label: string; hint: string }[] = [
  { id: 'business', label: 'Business', hint: 'Plain-language summary of impact' },
  { id: 'tech', label: 'Technical', hint: 'Methods, metrics and stack' },
];

export default function ViewToggle({ className = '' }: { className?: string }) {
  const { view, setView } = useView();
  // Radio-group keyboard behaviour: one tab stop, arrows move the choice
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    const next = view === 'business' ? 'tech' : 'business';
    const group = e.currentTarget;
    setView(next);
    setTimeout(() => group.querySelector<HTMLElement>(`[data-view="${next}"]`)?.focus(), 60);
  };
  return (
    <div role="radiogroup" aria-label="How much detail to show" className={`seg ${className}`} onKeyDown={onKey}>
      {OPTIONS.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          data-view={o.id}
          aria-checked={view === o.id}
          tabIndex={view === o.id ? 0 : -1}
          title={o.hint}
          onClick={() => { if (view !== o.id) setView(o.id); }}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
