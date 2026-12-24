import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import emailjs from '@emailjs/browser';
import { ArrowUpRight, Check, Copy, Download, LoaderCircle, Mail, MapPin, Send } from 'lucide-react';
import { PROFILE } from '../data';
import { useTheme } from '../useTheme';
import { GithubIcon, LinkedinIcon, Opening } from '../ui';
import Converge from '../fx/Converge';

type FieldName = 'user_name' | 'user_email' | 'message';
type Errors = Partial<Record<FieldName, string>>;

const CHECKS: Record<FieldName, (v: string) => string | undefined> = {
  user_name: (v) => (v.trim() ? undefined : 'Please enter your name.'),
  user_email: (v) => (/^\S+@\S+\.\S{2,}$/.test(v.trim()) ? undefined : 'Enter an email address I can reply to, like name@company.com.'),
  message: (v) => (v.trim().length >= 10 ? undefined : 'Please write at least a sentence.'),
};

function Field({ name, label, error, children }: { name: FieldName; label: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={name} className="block mb-2 text-small font-medium text-fg">{label}</label>
      {children}
      {error && <p id={`${name}-error`} className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}

export default function Contact({ onToast }: { onToast: (m: string) => void }) {
  const { isDark } = useTheme();
  const form = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [errors, setErrors] = useState<Errors>({});
  const [copied, setCopied] = useState(false);

  const copyEmail = () => {
    const ok = () => { setCopied(true); onToast('Email address copied'); setTimeout(() => setCopied(false), 1800); };
    const failed = () => onToast(PROFILE.email);
    if (navigator.clipboard) navigator.clipboard.writeText(PROFILE.email).then(ok, failed); else failed();
  };

  const check = (name: FieldName, value: string) => {
    const problem = CHECKS[name](value);
    setErrors((e) => ({ ...e, [name]: problem }));
    return problem;
  };
  // Validate when leaving a field, then update live while a mistake is being fixed
  const field = (name: FieldName) => ({
    id: name,
    name,
    required: true,
    className: 'field',
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? `${name}-error` : undefined,
    onBlur: (e: { target: { value: string } }) => { if (e.target.value) check(name, e.target.value); },
    onChange: (e: { target: { value: string } }) => { if (errors[name]) check(name, e.target.value); },
  });

  const send = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const el = form.current;
    if (!el || status === 'sending') return;
    const data = new FormData(el);
    const bad = (Object.keys(CHECKS) as FieldName[]).filter((n) => check(n, String(data.get(n) ?? '')));
    if (bad.length) { el.querySelector<HTMLElement>(`#${bad[0]}`)?.focus(); return; }

    const { VITE_EMAILJS_SERVICE_ID: service, VITE_EMAILJS_TEMPLATE_ID: template, VITE_EMAILJS_PUBLIC_KEY: key } = import.meta.env;
    if (!service || !template || !key) {
      console.error('EmailJS credentials are missing in the .env file.');
      setStatus('error');
      return;
    }
    setStatus('sending');
    emailjs.sendForm(service, template, el, key).then(() => setStatus('success'), () => setStatus('error'));
  };

  const channels = [
    { label: 'LinkedIn', value: PROFILE.linkedinHandle, href: PROFILE.linkedin, icon: <LinkedinIcon width={18} height={18} /> },
    { label: 'GitHub', value: PROFILE.githubHandle, href: PROFILE.github, icon: <GithubIcon width={19} height={19} /> },
    { label: 'CV', value: 'Open the PDF', href: PROFILE.cv, icon: <Download size={19} strokeWidth={1.75} /> },
  ];

  return (
    <section id="contact" data-anchor className="relative pb-24 sm:pb-32 scroll-mt-[-7rem] sm:scroll-mt-[-12rem]">
      <Converge dark={isDark} settled={status === 'success'} className="h-[17rem] sm:h-[24rem] after:absolute after:inset-x-0 after:top-0 after:h-[45%] after:bg-linear-to-b after:from-bg after:to-transparent" />
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <h2 aria-label="What should we predict next?" className="reveal-title display t-xl mt-5 sm:mt-7 text-center mx-auto max-w-[13ch] text-fg">
          <Opening text="What should we predict next?" />
        </h2>
        <p className="reveal mt-6 mx-auto max-w-[46ch] text-center text-body sm:text-xl leading-relaxed text-muted">
          I’m open to ML engineering roles, research collaborations and freelance projects.
        </p>

        <div className="mt-14 sm:mt-20 grid lg:grid-cols-[1fr_1.15fr] gap-12 lg:gap-20 items-start">
          <div className="reveal min-w-0">
            <h3 className="t-sm text-fg">Reach me directly</h3>
            <div className="mt-5 flex items-center gap-2">
              <a href={`mailto:${PROFILE.email}`} className="min-w-0 flex-1 flex items-center gap-4 min-h-14 text-body max-[359px]:text-cap sm:text-lg text-fg hover:text-accent transition-colors">
                <Mail size={20} strokeWidth={1.75} className="shrink-0 text-hot" /><span className="truncate">{PROFILE.email}</span>
              </a>
              <button type="button" onClick={copyEmail} className="btn btn-icon shrink-0" aria-label="Copy email address" title="Copy email address">
                {copied ? <Check size={18} className="text-accent" /> : <Copy size={17} />}
              </button>
            </div>
            {channels.map((c) => (
              <a key={c.label} href={c.href} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-4 min-h-14 border-t border-line text-body sm:text-lg text-fg hover:text-accent transition-colors">
                <span className="w-5 grid place-items-center shrink-0 text-muted">{c.icon}</span>
                <span className="flex-1 truncate">{c.label}<span className="ml-3 text-small text-faint">{c.value}</span></span>
                <ArrowUpRight size={18} className="shrink-0 text-faint transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            ))}
            <p className="flex items-center gap-4 min-h-14 border-t border-line text-body sm:text-lg text-fg">
              <MapPin size={19} strokeWidth={1.75} className="shrink-0 text-muted" /> {PROFILE.location}
            </p>
          </div>

          <div className="reveal min-w-0 panel p-5 sm:p-8">
            {status === 'success' ? (
              <div className="py-10 text-center" role="status">
                <span className="pop mx-auto w-14 h-14 rounded-full bg-hot text-hot-ink grid place-items-center"><Check size={26} /></span>
                <p className="mt-6 t-md text-fg">Message sent</p>
                <p className="mt-2 text-body text-muted">Thanks for getting in touch. I’ll reply by email.</p>
                <button type="button" onClick={() => setStatus('idle')} className="btn btn-ghost mt-8">Send another message</button>
              </div>
            ) : (
              <form ref={form} onSubmit={send} className="space-y-5" noValidate>
                <h3 className="t-sm text-fg">Send a message</h3>
                <div className="grid sm:grid-cols-2 gap-5">
                  <Field name="user_name" label="Name" error={errors.user_name}><input {...field('user_name')} type="text" autoComplete="name" /></Field>
                  <Field name="user_email" label="Email" error={errors.user_email}><input {...field('user_email')} type="email" inputMode="email" autoComplete="email" /></Field>
                </div>
                <Field name="message" label="Message" error={errors.message}>
                  <textarea {...field('message')} className="field resize-y min-h-36" rows={5} placeholder="The role, the project or the thing you’d like to forecast" />
                </Field>
                <button type="submit" disabled={status === 'sending'} className="btn btn-primary w-full disabled:opacity-60 disabled:cursor-not-allowed">
                  {status === 'sending' ? <><LoaderCircle size={18} className="animate-spin" /> Sending</> : <><Send size={17} /> Send message</>}
                </button>
                <p aria-live="polite" className="text-small leading-relaxed text-danger empty:hidden">
                  {status === 'error' && <>The message didn’t go through. Please email me at <a className="underline underline-offset-4" href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a> instead.</>}
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
