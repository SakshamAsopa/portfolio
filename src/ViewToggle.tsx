import { Briefcase, CodeXml } from 'lucide-react';
import { useView } from './view';

export default function ViewToggle({ className = '' }: { className?: string }) {
  const { view, setView } = useView();
  const opts = [
    { id: 'business' as const, label: 'Business', icon: Briefcase, hint: 'Plain-language summary of impact' },
    { id: 'tech' as const, label: 'Technical', icon: CodeXml, hint: 'Methods, metrics and stack' },
  ];
  return (
    <div role="radiogroup" aria-label="Choose how much detail to show" className={`inline-flex p-1 rounded-[10px] border border-line bg-surface ${className}`}>
      {opts.map((o) => {
        const on = view === o.id;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={on}
            title={o.hint}
            onClick={() => setView(o.id)}
            className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-[13px] transition-colors ${on ? 'bg-bg-elev text-fg shadow-sm border border-line-strong' : 'text-muted hover:text-fg border border-transparent'}`}
          >
            <o.icon size={14} strokeWidth={1.75} className={on ? 'text-accent' : ''} />
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
