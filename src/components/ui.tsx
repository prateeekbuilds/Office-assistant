import React, { forwardRef, useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { Loader2, X, ChevronDown, Inbox } from 'lucide-react';
import { setConfirmHandler, toast } from '../api';
import { dueLabel, initials } from '../lib/format';

export const cx = clsx;

// ---------------- Button ----------------
type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'accent';
  size?: 'sm' | 'md';
  icon?: React.ReactNode;
  loading?: boolean;
};
export const Button = forwardRef<HTMLButtonElement, BtnProps>(function Button(
  { variant = 'secondary', size = 'md', icon, loading, className, children, disabled, ...rest }, ref,
) {
  const styles = {
    primary: 'bg-brand text-brand-ink hover:opacity-90 shadow-sm',
    accent: 'bg-accent text-white hover:opacity-90 shadow-sm',
    secondary: 'border border-line bg-surface text-ink hover:bg-sunken',
    ghost: 'text-muted hover:bg-sunken hover:text-ink',
    danger: 'border border-bad/30 bg-bad/10 text-bad hover:bg-bad/15',
  }[variant];
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cx(
        'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' ? 'h-8 px-2.5 text-xs' : 'h-9 px-3.5 text-sm', styles, className,
      )}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {children}
    </button>
  );
});

export const IconButton = forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }>(
  function IconButton({ label, className, children, ...rest }, ref) {
    return (
      <button ref={ref} title={label} aria-label={label}
        className={cx('inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-sunken hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50', className)} {...rest}>
        {children}
      </button>
    );
  });

// ---------------- Form controls ----------------
export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...p }, ref) {
  return <input ref={ref} className={cx('input', className)} {...p} />;
});
export const Select = forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(function Select({ className, children, ...p }, ref) {
  return <select ref={ref} className={cx('input', className)} {...p}>{children}</select>;
});
export const Textarea = forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, ...p }, ref) {
  return <textarea ref={ref} className={cx('input', className)} {...p} />;
});

export function Field({ label, hint, error, children, className }: { label?: string; hint?: React.ReactNode; error?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <label className={cx('block', className)}>
      {label && <span className="label">{label}</span>}
      {children}
      {error ? <span className="mt-1 block text-xs text-bad">{error}</span> : hint ? <span className="mt-1 block text-xs text-muted">{hint}</span> : null}
    </label>
  );
}

// ---------------- Badge / chips ----------------
export type Tone = 'neutral' | 'ok' | 'warn' | 'bad' | 'info' | 'accent' | 'muted';
const TONES: Record<Tone, string> = {
  neutral: 'bg-sunken text-ink/80 ring-line',
  muted: 'bg-sunken text-muted ring-line',
  ok: 'bg-ok/10 text-ok ring-ok/25',
  warn: 'bg-warn/10 text-warn ring-warn/30',
  bad: 'bg-bad/10 text-bad ring-bad/30',
  info: 'bg-info/10 text-info ring-info/25',
  accent: 'bg-accent/10 text-accent ring-accent/30',
};
export function Badge({ tone = 'neutral', children, className, dot }: { tone?: Tone; children: React.ReactNode; className?: string; dot?: boolean }) {
  return (
    <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset', TONES[tone], className)}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export function DueChip({ date, done }: { date?: string | null; done?: boolean }) {
  if (!date) return <span className="text-xs text-muted">No date</span>;
  if (done) return <Badge tone="ok">Done</Badge>;
  const d = dueLabel(date);
  return <Badge tone={d.tone === 'muted' ? 'muted' : d.tone} dot={d.tone === 'bad'}>{d.text}</Badge>;
}

const PRIORITY: Record<string, { tone: Tone; label: string }> = {
  urgent: { tone: 'bad', label: 'Urgent' }, high: { tone: 'warn', label: 'High' }, normal: { tone: 'muted', label: 'Normal' }, low: { tone: 'muted', label: 'Low' },
};
export function PriorityBadge({ priority }: { priority: string }) {
  const p = PRIORITY[priority] || PRIORITY.normal;
  if (priority === 'normal' || priority === 'low') return null;
  return <Badge tone={p.tone}>{p.label}</Badge>;
}

export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 360;
  return (
    <span className="inline-flex shrink-0 items-center justify-center rounded-xl font-semibold text-white"
      style={{ width: size, height: size, fontSize: size * 0.36, background: `hsl(${h} 38% 38%)` }}>
      {initials(name)}
    </span>
  );
}

// ---------------- Card / layout ----------------
export function Card({ title, action, children, className, pad = true }: { title?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={cx('card', className)}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          <h2 className="text-sm font-semibold">{title}</h2>
          {action}
        </header>
      )}
      <div className={pad ? 'p-4' : ''}>{children}</div>
    </section>
  );
}

export function PageHeader({ title, subtitle, actions, back }: { title: React.ReactNode; subtitle?: React.ReactNode; actions?: React.ReactNode; back?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        {back}
        <h1 className="font-serif text-2xl font-semibold tracking-tight sm:text-[28px]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Stat({ label, value, hint, icon, tone = 'neutral' }: { label: string; value: React.ReactNode; hint?: React.ReactNode; icon?: React.ReactNode; tone?: Tone }) {
  const toneBg: Record<string, string> = { neutral: 'bg-sunken text-ink/70', bad: 'bg-bad/10 text-bad', warn: 'bg-warn/10 text-warn', ok: 'bg-ok/10 text-ok', info: 'bg-info/10 text-info', accent: 'bg-accent/10 text-accent', muted: 'bg-sunken text-muted' };
  return (
    <div className="card flex items-start gap-3 p-4">
      {icon && <span className={cx('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', toneBg[tone])}>{icon}</span>}
      <div className="min-w-0">
        <div className="text-xs font-medium text-muted">{label}</div>
        <div className="mt-0.5 font-serif text-2xl font-semibold leading-tight tracking-tight">{value}</div>
        {hint && <div className="mt-0.5 text-xs text-muted">{hint}</div>}
      </div>
    </div>
  );
}

export function Empty({ icon, title, hint, action }: { icon?: React.ReactNode; title: string; hint?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sunken text-muted">{icon || <Inbox className="h-6 w-6" />}</span>
      <div className="font-medium">{title}</div>
      {hint && <div className="max-w-sm text-sm text-muted">{hint}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 p-10 text-sm text-muted">
      <Loader2 className="h-4 w-4 animate-spin" /> {label || 'Loading…'}
    </div>
  );
}

export function ErrorNote({ message }: { message: string }) {
  return <div className="rounded-lg border border-bad/30 bg-bad/10 px-3 py-2 text-sm text-bad">{message}</div>;
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { key: T; label: string; count?: number }[]; value: T; onChange: (k: T) => void }) {
  return (
    <div className="no-print mb-4 flex gap-1 overflow-x-auto border-b border-line" role="tablist">
      {tabs.map((t) => (
        <button key={t.key} role="tab" aria-selected={value === t.key} onClick={() => onChange(t.key)}
          className={cx('-mb-px flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition',
            value === t.key ? 'border-accent text-ink' : 'border-transparent text-muted hover:text-ink')}>
          {t.label}
          {t.count !== undefined && <span className="rounded-full bg-sunken px-1.5 text-[11px] text-muted">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Segmented<T extends string>({ options, value, onChange }: { options: { key: T; label: React.ReactNode }[]; value: T; onChange: (k: T) => void }) {
  return (
    <div className="inline-flex rounded-lg border border-line bg-sunken p-0.5">
      {options.map((o) => (
        <button key={o.key} onClick={() => onChange(o.key)}
          className={cx('rounded-md px-3 py-1 text-xs font-medium transition', value === o.key ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink')}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

// ---------------- Modal / Drawer ----------------
function useEscape(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, [open, onClose]);
}

export function Modal({ open, onClose, title, subtitle, children, footer, size = 'md' }: {
  open: boolean; onClose: () => void; title: React.ReactNode; subtitle?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode; size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  useEscape(open, onClose);
  if (!open) return null;
  const w = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' }[size];
  return (
    <div className="no-print fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true">
      <div className="anim-fade absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className={cx('anim-pop relative flex max-h-[92vh] w-full flex-col rounded-t-2xl border border-line bg-surface shadow-pop sm:rounded-2xl', w)}>
        <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <h2 className="font-serif text-lg font-semibold">{title}</h2>
            {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
          </div>
          <IconButton label="Close" onClick={onClose}><X className="h-4 w-4" /></IconButton>
        </header>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <footer className="flex items-center justify-end gap-2 border-t border-line bg-sunken/50 px-5 py-3 sm:rounded-b-2xl">{footer}</footer>}
      </div>
    </div>
  );
}

export function Drawer({ open, onClose, title, children, width = 'max-w-2xl' }: { open: boolean; onClose: () => void; title: React.ReactNode; children: React.ReactNode; width?: string }) {
  useEscape(open, onClose);
  if (!open) return null;
  return (
    <div className="no-print fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      <div className="anim-fade absolute inset-0 bg-black/40" onClick={onClose} />
      <aside className={cx('anim-slide relative flex h-full w-full flex-col border-l border-line bg-surface shadow-pop', width)}>
        <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <h2 className="min-w-0 truncate font-serif text-lg font-semibold">{title}</h2>
          <IconButton label="Close" onClick={onClose}><X className="h-4 w-4" /></IconButton>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </aside>
    </div>
  );
}

// ---------------- Dropdown menu ----------------
export function Menu({ trigger, children, align = 'right' }: { trigger: React.ReactNode; children: (close: () => void) => React.ReactNode; align?: 'left' | 'right' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', h);
    document.addEventListener('keydown', k);
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', k); };
  }, [open]);
  return (
    <div className="relative" ref={ref}>
      <div onClick={() => setOpen((o) => !o)}>{trigger}</div>
      {open && (
        <div className={cx('anim-pop absolute z-40 mt-1.5 min-w-[200px] overflow-hidden rounded-xl border border-line bg-surface py-1 shadow-pop', align === 'right' ? 'right-0' : 'left-0')}>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

export function MenuItem({ icon, children, onClick, danger }: { icon?: React.ReactNode; children: React.ReactNode; onClick?: () => void; danger?: boolean }) {
  return (
    <button onClick={onClick} className={cx('flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm transition hover:bg-sunken', danger && 'text-bad')}>
      {icon && <span className="text-muted">{icon}</span>}
      {children}
    </button>
  );
}

export function SelectChip({ value, onChange, options, className }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; className?: string }) {
  return (
    <div className={cx('relative inline-flex', className)}>
      <select value={value} onChange={(e) => onChange(e.target.value)}
        className="h-9 appearance-none rounded-lg border border-line bg-surface pl-3 pr-8 text-sm outline-none transition hover:bg-sunken focus:border-accent focus:ring-2 focus:ring-accent/25">
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
    </div>
  );
}

// ---------------- Toasts & confirm host ----------------
export function Toaster() {
  const [items, setItems] = useState<{ id: number; tone: string; text: string }[]>([]);
  useEffect(() => toast.subscribe((t) => {
    setItems((x) => [...x, t]);
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== t.id)), t.tone === 'bad' ? 6000 : 3500);
  }), []);
  return (
    <div className="no-print pointer-events-none fixed bottom-4 right-4 z-[70] flex w-[min(92vw,380px)] flex-col gap-2">
      {items.map((t) => (
        <div key={t.id} role="status" className={cx('anim-pop pointer-events-auto rounded-xl border px-4 py-3 text-sm shadow-pop',
          t.tone === 'bad' ? 'border-bad/40 bg-surface text-bad' : t.tone === 'ok' ? 'border-ok/40 bg-surface text-ink' : 'border-line bg-surface text-ink')}>
          <span className={cx('mr-2 inline-block h-2 w-2 rounded-full', t.tone === 'bad' ? 'bg-bad' : t.tone === 'ok' ? 'bg-ok' : 'bg-info')} />
          {t.text}
        </div>
      ))}
    </div>
  );
}

export function ConfirmHost() {
  const [req, setReq] = useState<null | { message: string; detail?: string; confirmLabel?: string; danger?: boolean; resolve: (v: boolean) => void }>(null);
  useEffect(() => { setConfirmHandler(setReq); return () => setConfirmHandler(null); }, []);
  const done = (v: boolean) => { req?.resolve(v); setReq(null); };
  return (
    <Modal open={!!req} onClose={() => done(false)} title={req?.message || ''} size="sm"
      footer={<>
        <Button onClick={() => done(false)}>Cancel</Button>
        <Button variant={req?.danger ? 'danger' : 'primary'} onClick={() => done(true)} autoFocus>{req?.confirmLabel || 'Confirm'}</Button>
      </>}>
      <p className="text-sm text-muted">{req?.detail || 'Please confirm to continue.'}</p>
    </Modal>
  );
}

export function ProgressBar({ value, max, tone = 'ok' }: { value: number; max: number; tone?: 'ok' | 'accent' | 'warn' }) {
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-sunken">
      <div className={cx('h-full rounded-full transition-all', tone === 'ok' ? 'bg-ok' : tone === 'warn' ? 'bg-warn' : 'bg-accent')} style={{ width: `${pct}%` }} />
    </div>
  );
}
