import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import ThemeToggle from './ThemeToggle';

export default function NotFound() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = '404 · Page not found | Saksham Asopa';
    return () => { document.title = 'Saksham Asopa | AI/ML Engineer Portfolio — AWS Certified ML Specialist'; };
  }, []);

  return (
    <main className="relative min-h-dvh bg-bg text-fg flex items-center justify-center px-5 overflow-hidden">
      <div className="absolute inset-0 bg-grid mask-fade-b pointer-events-none" aria-hidden="true" />
      <div className="absolute inset-0 hero-glow pointer-events-none" aria-hidden="true" />
      <div className="absolute top-4 right-4"><ThemeToggle /></div>

      <div className="relative w-full max-w-lg">
        <p className="font-mono text-sm text-accent">HTTP 404</p>
        <h1 className="mt-3 text-4xl sm:text-5xl font-semibold tracking-[-0.04em]">This page doesn't exist.</h1>

        <div className="card mt-8 overflow-hidden font-mono text-[13px]">
          <div className="flex items-center gap-2 px-4 h-9 border-b border-line bg-surface">
            <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#febc2e]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#28c840]" />
          </div>
          <div className="p-5 space-y-1.5 text-muted break-all">
            <p><span className="text-accent">saksham</span><span className="text-faint">:~$</span> <span className="text-fg">cd {pathname}</span></p>
            <p className="text-danger">cd: no such file or directory: {pathname}</p>
            <p><span className="text-accent">saksham</span><span className="text-faint">:~$</span> <span className="caret inline-block w-[7px] h-[15px] bg-accent align-[-2px]" /></p>
          </div>
        </div>

        <Link to="/" className="btn btn-primary mt-8">
          <ArrowLeft size={16} /> Back to home
        </Link>
      </div>
    </main>
  );
}
