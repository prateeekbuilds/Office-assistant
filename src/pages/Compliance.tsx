import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, CheckCircle2, Clock, ShieldCheck, Search } from 'lucide-react';
import { api, attempt, qs, useData } from '../api';
import type { Client, Filing } from '../types';
import { Badge, Button, Card, DueChip, Empty, Input, PageHeader, SelectChip, Spinner, Stat, cx } from '../components/ui';
import { dueInMonth, FILING_STATUSES, filingKey } from '../../shared/compliance.js';
import { daysUntil } from '../../shared/rules.js';
import { fmtDate } from '../lib/format';

export interface Row { client: Client; type: string; period: string; due: string; label: string; group: string; filing?: Filing }

export function buildRows(clients: Client[], filings: Filing[], year: number, month: number): Row[] {
  const map = new Map(filings.map((f) => [filingKey(f.client_id, f.return_type, f.period), f]));
  const rows: Row[] = [];
  for (const c of clients) for (const it of dueInMonth(c, year, month)) rows.push({ client: c, ...it, filing: map.get(filingKey(c.id, it.type, it.period)) });
  return rows.sort((a, b) => a.due.localeCompare(b.due) || a.client.name.localeCompare(b.client.name));
}

const tone: Record<string, 'muted' | 'info' | 'warn' | 'accent' | 'ok'> = { pending: 'muted', docs: 'info', draft: 'warn', paid: 'accent', filed: 'ok' };

export function ComplianceTable({ rows, showClient = true }: { rows: Row[]; showClient?: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="border-b border-line bg-sunken/50"><tr>
          <th className="th">Due</th>{showClient && <th className="th">Client</th>}<th className="th">Return</th><th className="th">Status</th><th className="th">ARN / reference</th>
        </tr></thead>
        <tbody className="divide-y divide-line">{rows.map((r) => <RowEditor key={filingKey(r.client.id, r.type, r.period)} r={r} showClient={showClient} />)}</tbody>
      </table>
    </div>
  );
}

function RowEditor({ r, showClient }: { r: Row; showClient: boolean }) {
  const status = r.filing?.status || 'pending';
  const [arn, setArn] = useState(r.filing?.arn || '');
  const save = (patch: Partial<Filing>) => attempt(() => api.put('/api/filings', {
    client_id: r.client.id, return_type: r.type, period: r.period, due_date: r.due,
    status, arn: r.filing?.arn || null, filed_date: r.filing?.filed_date || null, ...patch,
  }));
  const overdue = status !== 'filed' && (daysUntil(r.due) ?? 0) < 0;
  return (
    <tr className={cx('transition hover:bg-sunken/40', status === 'filed' && 'opacity-70')}>
      <td className="td whitespace-nowrap"><div className="text-xs">{fmtDate(r.due, false)}</div><DueChip date={r.due} done={status === 'filed'} /></td>
      {showClient && <td className="td"><Link to={`/clients/${r.client.id}`} className="font-medium hover:underline">{r.client.name}</Link><div className="text-xs text-muted">{r.client.gst_scheme !== 'Not registered' ? r.client.gst_scheme : r.client.itr_category}</div></td>}
      <td className="td"><div className="flex items-center gap-2 font-medium">{r.type}<Badge tone={r.group === 'GST' ? 'info' : 'accent'}>{r.group === 'GST' ? 'GST' : 'IT'}</Badge></div><div className="text-xs text-muted">{r.period} · {r.label}</div></td>
      <td className="td">
        <select value={status} onChange={(e) => save({ status: e.target.value, ...(e.target.value === 'filed' ? {} : { filed_date: null }) })} aria-label="Filing status"
          className={cx('rounded-lg border px-2 py-1.5 text-xs font-medium outline-none focus:ring-2 focus:ring-accent/30', status === 'filed' ? 'border-ok/40 bg-ok/10 text-ok' : overdue ? 'border-bad/40 bg-bad/10 text-bad' : 'border-line bg-surface')}>
          {FILING_STATUSES.map((s: any) => <option key={s.key} value={s.key}>{s.label}</option>)}
        </select>
        {r.filing?.filed_date && status === 'filed' && <div className="mt-1 text-[11px] text-muted">on {fmtDate(r.filing.filed_date)}</div>}
      </td>
      <td className="td"><Input className="!w-44 !py-1.5 font-mono text-xs" placeholder={status === 'filed' ? 'Enter ARN' : '—'} disabled={status === 'pending'} value={arn} onChange={(e) => setArn(e.target.value)} onBlur={() => { if (arn !== (r.filing?.arn || '')) save({ arn }); }} /></td>
    </tr>
  );
}

export function Compliance() {
  const now = new Date();
  const [cur, setCur] = useState({ y: now.getFullYear(), m: now.getMonth() + 1 });
  const [group, setGroup] = useState('all');
  const [status, setStatus] = useState('all');
  const [q, setQ] = useState('');
  const { data: clients, loading } = useData<Client[]>('/api/clients?status=active');
  const from = `${cur.y}-${String(cur.m).padStart(2, '0')}-01`;
  const to = `${cur.y}-${String(cur.m).padStart(2, '0')}-31`;
  const { data: filings } = useData<Filing[]>(`/api/filings${qs({ from, to })}`);

  const all = useMemo(() => buildRows(clients || [], filings || [], cur.y, cur.m), [clients, filings, cur]);
  const rows = all.filter((r) => (group === 'all' || r.group === group)
    && (status === 'all' || (status === 'open' ? r.filing?.status !== 'filed' : (r.filing?.status || 'pending') === status))
    && (!q || r.client.name.toLowerCase().includes(q.toLowerCase())));
  const filed = all.filter((r) => r.filing?.status === 'filed').length;
  const overdue = all.filter((r) => r.filing?.status !== 'filed' && (daysUntil(r.due) ?? 0) < 0).length;
  const shift = (n: number) => setCur((c) => { const d = new Date(c.y, c.m - 1 + n, 1); return { y: d.getFullYear(), m: d.getMonth() + 1 }; });
  const label = new Date(cur.y, cur.m - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  return (
    <>
      <PageHeader title="Compliance calendar" subtitle="GST and income-tax returns falling due for every client — tracked from documents to ARN." />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1">
          <Button size="sm" onClick={() => shift(-1)} aria-label="Previous month"><ChevronLeft className="h-4 w-4" /></Button>
          <div className="w-44 text-center font-serif text-lg font-semibold">{label}</div>
          <Button size="sm" onClick={() => shift(1)} aria-label="Next month"><ChevronRight className="h-4 w-4" /></Button>
          <Button size="sm" variant="ghost" onClick={() => setCur({ y: now.getFullYear(), m: now.getMonth() + 1 })}>This month</Button>
        </div>
        <div className="relative ml-auto min-w-[180px]"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><input className="input !pl-9" placeholder="Filter by client" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <SelectChip value={group} onChange={setGroup} options={[{ value: 'all', label: 'GST + Income Tax' }, { value: 'GST', label: 'GST only' }, { value: 'Income Tax', label: 'Income Tax only' }]} />
        <SelectChip value={status} onChange={setStatus} options={[{ value: 'all', label: 'Any status' }, { value: 'open', label: 'Not filed yet' }, ...FILING_STATUSES.map((s: any) => ({ value: s.key, label: s.label }))]} />
      </div>

      <div className="mb-5 grid grid-cols-3 gap-3">
        <Stat label="Due this month" value={all.length} icon={<ShieldCheck className="h-5 w-5" />} tone="info" />
        <Stat label="Filed" value={`${filed}/${all.length}`} icon={<CheckCircle2 className="h-5 w-5" />} tone="ok" />
        <Stat label="Overdue" value={overdue} icon={<Clock className="h-5 w-5" />} tone={overdue ? 'bad' : 'muted'} />
      </div>

      <Card pad={false}>
        {loading && !clients ? <Spinner /> : rows.length === 0 ? (
          <Empty icon={<ShieldCheck className="h-6 w-6" />} title={all.length ? 'No returns match these filters' : 'No returns fall due this month'}
            hint={all.length ? undefined : 'Due dates are generated from each client’s GST registration type and income-tax return type. Set these on the client record.'} />
        ) : <ComplianceTable rows={rows} />}
      </Card>
      <p className="mt-3 text-xs text-muted">Dates follow the standard statutory calendar (GST QRMP dates depend on the client’s state). Extensions notified by the Government are not applied automatically — check the portal.</p>
    </>
  );
}
