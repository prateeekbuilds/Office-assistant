import { useState } from 'react';
import { Scale, FolderTree, CalendarClock, ShieldCheck, ReceiptIndianRupee } from 'lucide-react';
import { api } from '../api';
import { Button, Field, Input, ErrorNote } from '../components/ui';

export function Login({ needsSetup, onDone }: { needsSetup: boolean; onDone: () => void }) {
  const [f, setF] = useState({ name: '', officeName: '', enrolmentNo: '', username: '', password: '', demo: true });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      if (needsSetup) await api.post('/api/auth/setup', f);
      else await api.post('/api/auth/login', { username: f.username, password: f.password });
      onDone();
    } catch (err) { setError((err as Error).message); }
    setBusy(false);
  };

  const points = [
    [FolderTree, 'Every file in its place', 'Upload once — it is sorted by client, year and type.'],
    [CalendarClock, 'Never miss a date', 'Hearings, replies and statutory limitation in one diary.'],
    [ShieldCheck, 'Compliance on autopilot', 'GST and income-tax due dates for every client.'],
    [ReceiptIndianRupee, 'Fees without the chase', 'Invoices, part-payments and outstanding at a glance.'],
  ] as const;

  return (
    <div className="grid min-h-full lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-side p-12 text-white lg:flex">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-accent/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-10 h-96 w-96 rounded-full bg-info/10 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent/15 text-accent ring-1 ring-accent/40"><Scale className="h-6 w-6" /></span>
          <span className="font-serif text-2xl font-semibold">NyayDesk</span>
        </div>
        <div className="relative max-w-md">
          <h1 className="font-serif text-4xl font-semibold leading-tight">The practice manager built for GST &amp; income-tax advocates.</h1>
          <p className="mt-4 text-white/60">Stop hunting through folders and WhatsApp chats. Keep clients, notices, hearings, documents and fees in one calm, searchable place.</p>
          <ul className="mt-10 space-y-5">
            {points.map(([Icon, t, d]) => (
              <li key={t} className="flex gap-3"><span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-accent"><Icon className="h-4 w-4" /></span>
                <div><div className="text-sm font-semibold">{t}</div><div className="text-sm text-white/55">{d}</div></div></li>
            ))}
          </ul>
        </div>
        <div className="relative text-xs text-white/40">Your data stays on this computer — no cloud account needed.</div>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-12">
        <form onSubmit={submit} className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2 lg:hidden"><Scale className="h-6 w-6 text-accent" /><span className="font-serif text-xl font-semibold">NyayDesk</span></div>
          <h2 className="font-serif text-2xl font-semibold">{needsSetup ? 'Set up your practice' : 'Welcome back'}</h2>
          <p className="mt-1 text-sm text-muted">{needsSetup ? 'Create the first account. You can change everything later in Settings.' : 'Sign in to open your chambers.'}</p>
          <div className="mt-6 space-y-4">
            {error && <ErrorNote message={error} />}
            {needsSetup && (<>
              <Field label="Your name"><Input autoFocus required value={f.name} onChange={set('name')} placeholder="Adv. Rajesh Kumar" /></Field>
              <Field label="Office / firm name"><Input value={f.officeName} onChange={set('officeName')} placeholder="Kumar & Associates" /></Field>
              <Field label="Enrolment no. (optional)"><Input value={f.enrolmentNo} onChange={set('enrolmentNo')} placeholder="D/1234/2010" /></Field>
            </>)}
            <Field label="Username"><Input autoFocus={!needsSetup} required autoComplete="username" value={f.username} onChange={set('username')} /></Field>
            <Field label="Password" hint={needsSetup ? 'At least 8 characters.' : undefined}>
              <Input required type="password" autoComplete={needsSetup ? 'new-password' : 'current-password'} minLength={needsSetup ? 8 : undefined} value={f.password} onChange={set('password')} />
            </Field>
            {needsSetup && (
              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-line bg-sunken/60 p-3 text-sm">
                <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[rgb(var(--accent))]" checked={f.demo} onChange={set('demo')} />
                <span><b>Start with sample data</b><span className="block text-xs text-muted">Eight fictional clients with matters, hearings and files so you can explore. Remove it any time from Settings.</span></span>
              </label>
            )}
            <Button type="submit" variant="primary" className="w-full" loading={busy}>{needsSetup ? 'Create account & start' : 'Sign in'}</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
