import { useEffect, useState } from 'react';
import { Download, Database, Trash2, KeyRound, Building2, ReceiptText, Sparkles } from 'lucide-react';
import { api, attempt, confirmDialog, useData } from '../api';
import type { Client, Office } from '../types';
import { Button, Card, ErrorNote, Field, Input, PageHeader, Select, Textarea } from '../components/ui';

export function Settings({ onLogout }: { onLogout: () => void }) {
  const { data } = useData<Office>('/api/settings');
  const { data: clients } = useData<Client[]>('/api/clients?status=all');
  const [f, setF] = useState<Office | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (data) setF(data); }, [data]);
  const [pw, setPw] = useState({ current: '', next: '' });
  const [pwErr, setPwErr] = useState('');
  const [wipe, setWipe] = useState('');
  if (!f) return null;
  const set = <K extends keyof Office>(k: K) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.type === 'number' ? Number(e.target.value) : e.target.value });

  const save = async () => { setSaving(true); await attempt(() => api.put('/api/settings', f), 'Settings saved'); setSaving(false); };
  const changePw = async (e: React.FormEvent) => {
    e.preventDefault(); setPwErr('');
    try { await api.post('/api/auth/password', pw); setPw({ current: '', next: '' }); attempt(async () => true, 'Password changed'); } catch (err) { setPwErr((err as Error).message); }
  };

  return (
    <>
      <PageHeader title="Settings" subtitle="Your office details appear on invoices and letters." actions={<Button variant="primary" loading={saving} onClick={save}>Save changes</Button>} />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title={<span className="flex items-center gap-2"><Building2 className="h-4 w-4 text-muted" />Office profile</span>}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Office / firm name" className="sm:col-span-2"><Input value={f.officeName} onChange={set('officeName')} /></Field>
            <Field label="Advocate name"><Input value={f.advocateName} onChange={set('advocateName')} /></Field>
            <Field label="Enrolment no."><Input value={f.enrolmentNo} onChange={set('enrolmentNo')} /></Field>
            <Field label="Address" className="sm:col-span-2"><Input value={f.address} onChange={set('address')} /></Field>
            <Field label="Phone"><Input value={f.phone} onChange={set('phone')} /></Field>
            <Field label="Email"><Input type="email" value={f.email} onChange={set('email')} /></Field>
            <Field label="Firm GSTIN (if registered)" className="sm:col-span-2"><Input className="font-mono uppercase" value={f.gstin} onChange={set('gstin')} /></Field>
          </div>
        </Card>
        <Card title={<span className="flex items-center gap-2"><ReceiptText className="h-4 w-4 text-muted" />Invoicing</span>}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Invoice prefix" hint="Numbers look like INV/2026-27/001"><Input value={f.invoicePrefix} onChange={set('invoicePrefix')} /></Field>
            <Field label="Default GST on fees"><Select value={String(f.defaultTaxRate)} onChange={set('defaultTaxRate')}>{['0', '5', '12', '18'].map((r) => <option key={r} value={r}>{r}%</option>)}</Select></Field>
            <Field label="UPI ID" className="sm:col-span-2"><Input value={f.upiId} onChange={set('upiId')} placeholder="name@bank" /></Field>
            <Field label="Bank details" className="sm:col-span-2"><Textarea value={f.bankDetails} onChange={set('bankDetails')} placeholder="A/c name, number, IFSC" /></Field>
            <Field label="Footer note on invoices" className="sm:col-span-2"><Textarea value={f.invoiceNote} onChange={set('invoiceNote')} /></Field>
          </div>
        </Card>

        <Card title={<span className="flex items-center gap-2"><KeyRound className="h-4 w-4 text-muted" />Password</span>}>
          <form onSubmit={changePw} className="space-y-4">
            {pwErr && <ErrorNote message={pwErr} />}
            <Field label="Current password"><Input type="password" autoComplete="current-password" required value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></Field>
            <Field label="New password" hint="At least 8 characters."><Input type="password" autoComplete="new-password" minLength={8} required value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></Field>
            <div className="flex gap-2"><Button type="submit">Change password</Button><Button type="button" variant="ghost" onClick={onLogout}>Sign out</Button></div>
          </form>
        </Card>

        <Card title={<span className="flex items-center gap-2"><Database className="h-4 w-4 text-muted" />Your data</span>}>
          <div className="space-y-4 text-sm">
            <p className="text-muted">Everything is stored in the <code className="rounded bg-sunken px-1">data/</code> folder next to the app: one database file and your uploaded documents. Copy that folder (or run <code className="rounded bg-sunken px-1">npm run backup</code>) to back it up.</p>
            <a href="/api/backup/export" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 text-sm font-medium hover:bg-sunken"><Download className="h-4 w-4" />Download data export (JSON)</a>
            {clients && clients.length === 0 && <div><Button icon={<Sparkles className="h-4 w-4" />} onClick={() => attempt(() => api.post('/api/demo/load'), 'Sample data loaded')}>Load sample data</Button></div>}
            <div className="rounded-xl border border-bad/30 bg-bad/5 p-3">
              <div className="font-medium text-bad">Remove all clients and files</div>
              <p className="mt-1 text-xs text-muted">Use this to clear the sample data before you start. It deletes every client, matter, document, invoice and hearing. Your login and office settings are kept.</p>
              <div className="mt-3 flex gap-2"><Input className="!w-44" placeholder="Type DELETE" value={wipe} onChange={(e) => setWipe(e.target.value)} />
                <Button variant="danger" icon={<Trash2 className="h-4 w-4" />} disabled={wipe !== 'DELETE'} onClick={async () => { if (await confirmDialog('Delete all data?', { detail: 'This cannot be undone.', danger: true, confirmLabel: 'Delete everything' })) { await attempt(() => api.post('/api/demo/wipe', { confirm: 'DELETE' }), 'Workspace cleared'); setWipe(''); } }}>Delete all</Button></div>
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}
