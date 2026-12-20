import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Search, Plus, Phone, Mail, MessageCircle, Copy, Pencil, Archive, ArchiveRestore, Briefcase, UploadCloud, ChevronLeft, MapPin, Trash2, KeyRound, ReceiptIndianRupee } from 'lucide-react';
import { api, attempt, confirmDialog, toast, useData, qs } from '../api';
import type { Client, Doc, Expense, Filing, Invoice, Matter, Task } from '../types';
import { Avatar, Badge, Button, Card, DueChip, Empty, ErrorNote, PageHeader, PriorityBadge, Segmented, Spinner, Tabs, cx } from '../components/ui';
import { useQuick } from '../components/quick';
import { DocumentsView } from '../components/DocumentsView';
import { ComplianceTable, buildRows } from './Compliance';
import { InvoiceTable } from './Billing';
import { GST_STATES, MATTER_STATUSES } from '../../shared/rules.js';
import { fmtDate, inr, inrShort, waLink } from '../lib/format';

const STATUS_LABEL: Record<string, string> = Object.fromEntries(MATTER_STATUSES.map((s: any) => [s.key, s.label]));

export function Clients() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'active' | 'archived' | 'all'>('active');
  const { data, error, loading } = useData<Client[]>(`/api/clients${qs({ status, q })}`);
  const quick = useQuick();
  const nav = useNavigate();

  return (
    <>
      <PageHeader title="Clients" subtitle="Every client folder — registrations, matters, documents and dues in one place."
        actions={<Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => quick.client()}>New client</Button>} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input className="input !pl-9" placeholder="Search name, PAN, GSTIN, phone…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Segmented value={status} onChange={setStatus} options={[{ key: 'active', label: 'Active' }, { key: 'archived', label: 'Archived' }, { key: 'all', label: 'All' }]} />
      </div>
      {error && <ErrorNote message={error} />}
      {loading && !data ? <Spinner /> : !data?.length ? (
        <div className="card"><Empty title={q ? 'No client matches your search' : 'No clients yet'} hint="Add your first client to start tracking their matters and documents."
          action={!q && <Button variant="primary" onClick={() => quick.client()}>Add a client</Button>} /></div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-line bg-sunken/50"><tr>
              <th className="th">Client</th><th className="th hidden md:table-cell">Registrations</th><th className="th text-center">Open matters</th>
              <th className="th hidden sm:table-cell">Next deadline</th><th className="th hidden text-right sm:table-cell">Outstanding</th>
            </tr></thead>
            <tbody className="divide-y divide-line">
              {data.map((c) => (
                <tr key={c.id} className="cursor-pointer transition hover:bg-sunken/50" onClick={() => nav(`/clients/${c.id}`)}>
                  <td className="td"><div className="flex items-center gap-3"><Avatar name={c.name} />
                    <div className="min-w-0"><div className="truncate font-medium">{c.name}</div><div className="truncate text-xs text-muted">{c.contact_person || c.trade_name || '—'}{c.phone ? ` · ${c.phone}` : ''}</div></div></div></td>
                  <td className="td hidden md:table-cell">
                    <div className="font-mono text-xs">{c.gstin || c.pan || '—'}</div>
                    <div className="mt-1 flex flex-wrap gap-1">{c.gst_scheme !== 'Not registered' && <Badge tone="info">{c.gst_scheme.split(' ')[0]}</Badge>}{c.itr_category !== 'None' && <Badge tone="muted">IT return</Badge>}</div></td>
                  <td className="td text-center"><span className={cx('inline-flex h-7 min-w-7 items-center justify-center rounded-full px-2 text-xs font-semibold', c.open_matters ? 'bg-accent/15 text-ink' : 'bg-sunken text-muted')}>{c.open_matters}</span></td>
                  <td className="td hidden sm:table-cell">{c.next_due ? <DueChip date={c.next_due} /> : <span className="text-xs text-muted">—</span>}</td>
                  <td className="td hidden text-right tabular-nums sm:table-cell">{(c.outstanding || 0) > 0 ? <span className="font-medium text-warn">{inr(c.outstanding)}</span> : <span className="text-muted">—</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function copy(text: string) { navigator.clipboard?.writeText(text).then(() => toast.ok('Copied')); }

type Tab = 'overview' | 'matters' | 'documents' | 'compliance' | 'billing';

export function ClientDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const quick = useQuick();
  const [tab, setTab] = useState<Tab>('overview');
  const { data: c, error } = useData<Client>(`/api/clients/${id}`);
  const { data: matters } = useData<Matter[]>(`/api/matters${qs({ client_id: id })}`);
  const { data: tasks } = useData<Task[]>(`/api/tasks${qs({ client_id: id, open: '1' })}`);
  const { data: invoices } = useData<Invoice[]>(`/api/invoices${qs({ client_id: id })}`);
  const { data: expenses } = useData<Expense[]>(`/api/expenses${qs({ client_id: id })}`);
  const { data: filings } = useData<Filing[]>(`/api/filings${qs({ client_id: id })}`);

  const rows = useMemo(() => {
    if (!c) return [];
    const now = new Date();
    return [0, 1, 2, 3].flatMap((o) => { const d = new Date(now.getFullYear(), now.getMonth() + o, 1); return buildRows([c], filings || [], d.getFullYear(), d.getMonth() + 1); });
  }, [c, filings]);

  if (error) return <ErrorNote message={error} />;
  if (!c) return <Spinner />;
  const open = (matters || []).filter((m) => m.status !== 'closed');
  const closed = (matters || []).filter((m) => m.status === 'closed');
  const state = c.state_code ? GST_STATES[c.state_code as keyof typeof GST_STATES]?.name : null;

  const archive = () => attempt(() => api.put(`/api/clients/${c.id}`, { status: c.status === 'active' ? 'archived' : 'active' }), c.status === 'active' ? 'Client archived' : 'Client restored');
  const remove = async () => {
    if (!(await confirmDialog(`Delete ${c.name}?`, { detail: 'This permanently removes the client together with all matters, documents, invoices and hearings. Archive instead if unsure.', danger: true, confirmLabel: 'Delete everything' }))) return;
    if (await attempt(() => api.del(`/api/clients/${c.id}?force=1`), 'Client deleted')) nav('/clients');
  };

  return (
    <>
      <Link to="/clients" className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-ink"><ChevronLeft className="h-4 w-4" />Clients</Link>
      <div className="card mb-5 p-5">
        <div className="flex flex-wrap items-start gap-4">
          <Avatar name={c.name} size={56} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2"><h1 className="font-serif text-2xl font-semibold">{c.name}</h1>{c.status === 'archived' && <Badge tone="muted">Archived</Badge>}</div>
            <div className="mt-0.5 text-sm text-muted">{[c.trade_name, c.entity_type, state].filter(Boolean).join(' · ')}</div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {c.pan && <button onClick={() => copy(c.pan!)} className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-sunken/60 px-2.5 py-1 font-mono text-xs hover:border-accent/60" title="Copy PAN">PAN {c.pan}<Copy className="h-3 w-3 text-muted" /></button>}
              {c.gstin && <button onClick={() => copy(c.gstin!)} className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-sunken/60 px-2.5 py-1 font-mono text-xs hover:border-accent/60" title="Copy GSTIN">GSTIN {c.gstin}<Copy className="h-3 w-3 text-muted" /></button>}
              {c.gst_scheme !== 'Not registered' && <Badge tone="info">{c.gst_scheme}</Badge>}
              {c.itr_category !== 'None' && <Badge tone="muted">{c.itr_category}</Badge>}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {c.phone && <a className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-sm hover:bg-sunken" href={`tel:${c.phone}`}><Phone className="h-4 w-4" />Call</a>}
            {c.phone && <a className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-sm hover:bg-sunken" target="_blank" rel="noreferrer" href={waLink(c.phone, `Dear ${c.contact_person || c.name},\n\n`)}><MessageCircle className="h-4 w-4 text-ok" />WhatsApp</a>}
            {c.email && <a className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-sm hover:bg-sunken" href={`mailto:${c.email}`}><Mail className="h-4 w-4" />Email</a>}
            <Button icon={<Pencil className="h-4 w-4" />} onClick={() => quick.client(c)}>Edit</Button>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4 sm:grid-cols-4">
          <Mini label="Open matters" value={c.open_matters ?? 0} />
          <Mini label="Documents" value={c.doc_count ?? 0} />
          <Mini label="Outstanding fees" value={(c.outstanding || 0) > 0 ? inrShort(c.outstanding) : '—'} tone={(c.outstanding || 0) > 0 ? 'warn' : undefined} />
          <Mini label="Next deadline" value={c.next_due ? fmtDate(c.next_due, false) : '—'} />
        </div>
      </div>

      <Tabs<Tab> value={tab} onChange={setTab} tabs={[
        { key: 'overview', label: 'Overview' }, { key: 'matters', label: 'Matters', count: matters?.length },
        { key: 'documents', label: 'Documents', count: c.doc_count }, { key: 'compliance', label: 'Compliance' }, { key: 'billing', label: 'Billing', count: invoices?.length },
      ]} />

      {tab === 'overview' && (
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="space-y-5 lg:col-span-2">
            <Card pad={false} title="Open matters" action={<Button size="sm" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => quick.matter({ clientId: c.id })}>New matter</Button>}>
              {open.length === 0 ? <Empty icon={<Briefcase className="h-6 w-6" />} title="No open matters" hint="Open a matter when a notice or assignment comes in." /> : <MatterList matters={open} />}
            </Card>
            {tasks && tasks.length > 0 && (
              <Card pad={false} title="Open tasks">
                <ul className="divide-y divide-line">{tasks.slice(0, 6).map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3 px-4 py-2.5"><div className="min-w-0"><div className="truncate text-sm">{t.title}</div><div className="text-xs text-muted">{t.ref_no}</div></div><DueChip date={t.due_date} /></li>
                ))}</ul>
              </Card>
            )}
            {c.notes && <Card title="Notes"><p className="whitespace-pre-wrap text-sm leading-relaxed">{c.notes}</p></Card>}
          </div>
          <div className="space-y-5">
            <Card title="Contact">
              <dl className="space-y-3 text-sm">
                <Row label="Contact person" value={c.contact_person} />
                <Row label="Phone" value={c.phone} /><Row label="Email" value={c.email} />
                <Row label="Address" value={c.address} icon={<MapPin className="h-3.5 w-3.5" />} />
                <Row label="Portal user ID" value={c.portal_user} icon={<KeyRound className="h-3.5 w-3.5" />} mono />
                {c.retainer ? <Row label="Monthly retainer" value={inr(c.retainer)} /> : null}
              </dl>
            </Card>
            <Card title="Quick actions">
              <div className="grid gap-2">
                <Button icon={<UploadCloud className="h-4 w-4" />} onClick={() => quick.upload({ clientId: c.id })}>Upload documents</Button>
                <Button icon={<ReceiptIndianRupee className="h-4 w-4" />} onClick={() => quick.invoice({ clientId: c.id })}>Raise invoice</Button>
                <Button icon={c.status === 'active' ? <Archive className="h-4 w-4" /> : <ArchiveRestore className="h-4 w-4" />} onClick={archive}>{c.status === 'active' ? 'Archive client' : 'Restore client'}</Button>
                <Button variant="danger" icon={<Trash2 className="h-4 w-4" />} onClick={remove}>Delete client…</Button>
              </div>
            </Card>
          </div>
        </div>
      )}

      {tab === 'matters' && (
        <Card pad={false} title={`${matters?.length ?? 0} matters`} action={<Button size="sm" variant="primary" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => quick.matter({ clientId: c.id })}>New matter</Button>}>
          {!matters?.length ? <Empty title="No matters yet" /> : <MatterList matters={[...open, ...closed]} />}
        </Card>
      )}
      {tab === 'documents' && <DocumentsView clientId={c.id} />}
      {tab === 'compliance' && (
        <Card pad={false} title="Statutory calendar — next 4 months">
          {rows.length === 0 ? <Empty title="No periodic returns configured" hint="Set the GST registration type and income-tax return type on the client to generate due dates." action={<Button size="sm" onClick={() => quick.client(c)}>Edit client</Button>} /> : <ComplianceTable rows={rows} showClient={false} />}
        </Card>
      )}
      {tab === 'billing' && (
        <div className="space-y-5">
          <Card pad={false} title="Invoices" action={<Button size="sm" variant="primary" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => quick.invoice({ clientId: c.id })}>New invoice</Button>}>
            {!invoices?.length ? <Empty title="No invoices yet" /> : <InvoiceTable invoices={invoices} showClient={false} />}
          </Card>
          {expenses && expenses.length > 0 && (
            <Card pad={false} title="Expenses & disbursements">
              <ul className="divide-y divide-line">{expenses.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"><div className="min-w-0"><div className="truncate">{e.kind}{e.description ? ` — ${e.description}` : ''}</div><div className="text-xs text-muted">{fmtDate(e.expense_date)}{e.ref_no ? ` · ${e.ref_no}` : ''}{e.billable ? '' : ' · not billable'}</div></div><b className="tabular-nums">{inr(e.amount)}</b></li>
              ))}</ul>
            </Card>
          )}
        </div>
      )}
    </>
  );
}

function Mini({ label, value, tone }: { label: string; value: React.ReactNode; tone?: 'warn' }) {
  return <div><div className="text-xs text-muted">{label}</div><div className={cx('font-serif text-xl font-semibold', tone === 'warn' && 'text-warn')}>{value}</div></div>;
}
function Row({ label, value, icon, mono }: { label: string; value?: string | null; icon?: React.ReactNode; mono?: boolean }) {
  return <div><dt className="text-xs text-muted">{label}</dt><dd className={cx('mt-0.5 flex items-start gap-1.5', mono && 'font-mono text-xs', !value && 'text-muted')}>{value ? <>{icon && <span className="mt-0.5 text-muted">{icon}</span>}{value}</> : '—'}</dd></div>;
}

export function MatterList({ matters, showClient }: { matters: Matter[]; showClient?: boolean }) {
  return (
    <ul className="divide-y divide-line">
      {matters.map((m) => (
        <li key={m.id}>
          <Link to={`/matters/${m.id}`} className="flex items-center gap-4 px-4 py-3 transition hover:bg-sunken/60">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2"><span className="font-mono text-[11px] text-muted">{m.ref_no}</span><PriorityBadge priority={m.priority} /></div>
              <div className="mt-0.5 truncate text-sm font-medium">{m.title}</div>
              <div className="mt-0.5 truncate text-xs text-muted">{showClient && m.client_name ? `${m.client_name} · ` : ''}{m.forum || m.category}{m.period ? ` · ${m.period}` : ''}</div>
            </div>
            <Badge tone={m.status === 'closed' ? 'muted' : 'info'}>{STATUS_LABEL[m.status]}</Badge>
            <div className="hidden w-24 shrink-0 text-right sm:block">{m.status === 'closed' ? <span className="text-xs text-muted">Closed</span> : <DueChip date={m.due_date} />}</div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export type { Doc };
