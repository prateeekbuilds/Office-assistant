import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Plus, Printer, Wallet, AlertTriangle, TrendingUp, ChevronLeft, Trash2, Ban, RotateCcw, Search, X } from 'lucide-react';
import { api, attempt, confirmDialog, qs, useData } from '../api';
import type { Invoice, Office, Expense } from '../types';
import { Badge, Button, Card, Empty, Field, Input, PageHeader, Segmented, Select, Spinner, Stat, Tone, cx } from '../components/ui';
import { useQuick } from '../components/quick';
import { fyOf, todayIso } from '../../shared/rules.js';
import { fmtDate, inr, inrShort } from '../lib/format';

const STATE: Record<string, { tone: Tone; label: string }> = {
  draft: { tone: 'muted', label: 'Draft' }, sent: { tone: 'info', label: 'Sent' }, partial: { tone: 'warn', label: 'Part-paid' },
  paid: { tone: 'ok', label: 'Paid' }, overdue: { tone: 'bad', label: 'Overdue' }, cancelled: { tone: 'muted', label: 'Cancelled' },
};
export const InvoiceState = ({ state }: { state: Invoice['state'] }) => <Badge tone={STATE[state].tone} dot={state === 'overdue'}>{STATE[state].label}</Badge>;

export function InvoiceTable({ invoices, showClient = true }: { invoices: Invoice[]; showClient?: boolean }) {
  const nav = useNavigate();
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="border-b border-line bg-sunken/50"><tr>
          <th className="th">Invoice</th>{showClient && <th className="th">Client</th>}<th className="th hidden md:table-cell">Dated</th><th className="th hidden sm:table-cell">Due</th>
          <th className="th text-right">Total</th><th className="th text-right">Balance</th><th className="th">Status</th>
        </tr></thead>
        <tbody className="divide-y divide-line">
          {invoices.map((i) => {
            const balance = i.balance ?? i.total - (i.paid || 0);
            const state = (i.state || 'sent') as Invoice['state'];
            return (
              <tr key={i.id} className="cursor-pointer transition hover:bg-sunken/50" onClick={() => nav(`/billing/${i.id}`)}>
                <td className="td"><div className="font-mono text-xs font-medium">{i.number}</div>{i.matter_ref && <div className="text-xs text-muted">{i.matter_ref}</div>}</td>
                {showClient && <td className="td">{i.client_name}</td>}
                <td className="td hidden text-muted md:table-cell">{fmtDate(i.issue_date)}</td>
                <td className="td hidden text-muted sm:table-cell">{fmtDate(i.due_date, false)}</td>
                <td className="td text-right tabular-nums">{inr(i.total)}</td>
                <td className={cx('td text-right tabular-nums', balance > 0 && state !== 'cancelled' && 'font-medium text-warn')}>{state === 'cancelled' ? '—' : balance > 0 ? inr(balance) : '—'}</td>
                <td className="td"><InvoiceState state={state} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function Billing() {
  const quick = useQuick();
  const [tab, setTab] = useState<'invoices' | 'expenses'>('invoices');
  const [state, setState] = useState('all');
  const [q, setQ] = useState('');
  const { data: all, loading } = useData<Invoice[]>(`/api/invoices${qs({ q })}`);
  const { data: expenses } = useData<Expense[]>(tab === 'expenses' ? '/api/expenses' : null);

  const stats = useMemo(() => {
    const live = (all || []).filter((i) => i.state !== 'cancelled' && i.state !== 'draft');
    const fy = fyOf(todayIso());
    return {
      outstanding: live.reduce((s, i) => s + i.balance, 0),
      overdue: live.filter((i) => i.state === 'overdue').reduce((s, i) => s + i.balance, 0),
      billedFy: live.filter((i) => fyOf(i.issue_date) === fy).reduce((s, i) => s + i.total, 0),
      collectedFy: live.filter((i) => fyOf(i.issue_date) === fy).reduce((s, i) => s + i.paid, 0),
    };
  }, [all]);
  const list = (all || []).filter((i) => state === 'all' || i.state === state);

  return (
    <>
      <PageHeader title="Billing" subtitle="Invoices, part-payments and what clients still owe you."
        actions={<Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => quick.invoice()}>New invoice</Button>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Outstanding" value={inrShort(stats.outstanding)} icon={<Wallet className="h-5 w-5" />} tone="warn" />
        <Stat label="Overdue" value={inrShort(stats.overdue)} icon={<AlertTriangle className="h-5 w-5" />} tone={stats.overdue ? 'bad' : 'muted'} />
        <Stat label={`Billed FY ${fyOf(todayIso())}`} value={inrShort(stats.billedFy)} icon={<TrendingUp className="h-5 w-5" />} tone="info" />
        <Stat label="Collected (same invoices)" value={inrShort(stats.collectedFy)} hint={stats.billedFy ? `${Math.round((stats.collectedFy / stats.billedFy) * 100)}% of billed` : undefined} icon={<Wallet className="h-5 w-5" />} tone="ok" />
      </div>

      <div className="mb-4 mt-6 flex flex-wrap items-center gap-3">
        <Segmented value={tab} onChange={setTab} options={[{ key: 'invoices', label: 'Invoices' }, { key: 'expenses', label: 'Expenses' }]} />
        {tab === 'invoices' && (<>
          <div className="relative min-w-[200px] max-w-xs flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><input className="input !pl-9" placeholder="Search invoice or client" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <Segmented value={state} onChange={setState} options={[{ key: 'all', label: 'All' }, { key: 'overdue', label: 'Overdue' }, { key: 'partial', label: 'Part-paid' }, { key: 'sent', label: 'Unpaid' }, { key: 'paid', label: 'Paid' }]} />
        </>)}
      </div>

      <Card pad={false}>
        {tab === 'invoices' ? (loading && !all ? <Spinner /> : list.length === 0 ? <Empty title="No invoices found" action={<Button variant="primary" onClick={() => quick.invoice()}>Raise an invoice</Button>} /> : <InvoiceTable invoices={list} />)
          : !expenses ? <Spinner /> : expenses.length === 0 ? <Empty title="No expenses recorded" hint="Record court fees, pre-deposits and other disbursements inside a matter." /> : (
            <table className="w-full text-sm">
              <thead className="border-b border-line bg-sunken/50"><tr><th className="th">Date</th><th className="th">Client</th><th className="th">Details</th><th className="th text-right">Amount</th></tr></thead>
              <tbody className="divide-y divide-line">{expenses.map((e) => (
                <tr key={e.id}><td className="td text-muted">{fmtDate(e.expense_date)}</td><td className="td">{e.client_name}</td><td className="td"><div>{e.kind}{e.description ? ` — ${e.description}` : ''}</div><div className="text-xs text-muted">{e.ref_no}{e.billable ? '' : ' · not billable'}</div></td><td className="td text-right tabular-nums">{inr(e.amount)}</td></tr>
              ))}</tbody>
            </table>
          )}
      </Card>
    </>
  );
}

// ---------------------------------------------------------------- single invoice
export function InvoicePage() {
  const { id } = useParams();
  const nav = useNavigate();
  const { data: inv } = useData<Invoice>(`/api/invoices/${id}`);
  const { data: office } = useData<Office>('/api/settings');
  const [pay, setPay] = useState({ amount: '', paid_date: todayIso(), mode: 'UPI', reference: '' });
  if (!inv || !office) return <Spinner />;

  const record = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await attempt(() => api.post(`/api/invoices/${inv.id}/payments`, { ...pay, amount: Number(pay.amount) }), 'Payment recorded')) setPay({ ...pay, amount: '', reference: '' });
  };
  const cancel = async () => {
    if (inv.state === 'cancelled') return attempt(() => api.put(`/api/invoices/${inv.id}`, { status: 'sent' }), 'Invoice reinstated');
    if (await confirmDialog(`Cancel ${inv.number}?`, { detail: 'It will no longer count towards outstanding fees. The number is not reused.', danger: true, confirmLabel: 'Cancel invoice' })) attempt(() => api.put(`/api/invoices/${inv.id}`, { status: 'cancelled' }), 'Invoice cancelled');
  };
  const remove = async () => {
    if (await confirmDialog(`Delete ${inv.number}?`, { detail: 'This also deletes its payment records.', danger: true, confirmLabel: 'Delete' })) { if (await attempt(() => api.del(`/api/invoices/${inv.id}`), 'Invoice deleted')) nav('/billing'); }
  };
  const upi = office.upiId ? `upi://pay?pa=${encodeURIComponent(office.upiId)}&pn=${encodeURIComponent(office.officeName)}&am=${inv.balance}&cu=INR&tn=${encodeURIComponent(inv.number)}` : '';

  return (
    <>
      <Link to="/billing" className="no-print mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-ink"><ChevronLeft className="h-4 w-4" />Billing</Link>
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="print-area card mx-auto w-full max-w-[820px] p-8 sm:p-10">
          <div className="flex items-start justify-between gap-6">
            <div><div className="font-serif text-2xl font-semibold">{office.officeName}</div>
              <div className="mt-1 whitespace-pre-line text-sm text-muted">{[office.advocateName && `Advocate ${office.advocateName}`, office.enrolmentNo && `Enrolment: ${office.enrolmentNo}`, office.address, [office.phone, office.email].filter(Boolean).join(' · '), office.gstin && `GSTIN: ${office.gstin}`].filter(Boolean).join('\n')}</div></div>
            <div className="text-right"><div className="font-serif text-3xl font-semibold tracking-tight">INVOICE</div><div className="mt-1 font-mono text-sm">{inv.number}</div><div className="mt-2"><InvoiceState state={inv.state} /></div></div>
          </div>
          <div className="mt-8 grid gap-6 border-y border-line py-5 sm:grid-cols-2">
            <div><div className="label">Billed to</div><div className="font-medium">{inv.client?.name}</div><div className="whitespace-pre-line text-sm text-muted">{[inv.client?.address, inv.client?.gstin && `GSTIN: ${inv.client.gstin}`, inv.client?.pan && `PAN: ${inv.client.pan}`].filter(Boolean).join('\n')}</div></div>
            <div className="text-sm sm:text-right"><div><span className="text-muted">Invoice date: </span>{fmtDate(inv.issue_date)}</div><div><span className="text-muted">Due date: </span>{fmtDate(inv.due_date)}</div>{inv.matter_ref && <div className="mt-1"><span className="text-muted">Matter: </span>{inv.matter_ref} — {inv.matter_title}</div>}</div>
          </div>
          <table className="mt-6 w-full text-sm">
            <thead><tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted"><th className="pb-2">#</th><th className="pb-2">Description</th><th className="pb-2 text-right">Amount</th></tr></thead>
            <tbody>{inv.items.map((it, i) => <tr key={i} className="border-b border-line/60"><td className="py-2.5 pr-3 text-muted">{i + 1}</td><td className="py-2.5 pr-3">{it.desc}</td><td className="py-2.5 text-right tabular-nums">{inr(it.amount)}</td></tr>)}</tbody>
          </table>
          <dl className="ml-auto mt-4 w-full max-w-[280px] space-y-1.5 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tabular-nums">{inr(inv.subtotal)}</dd></div>
            {inv.tax_rate > 0 && <div className="flex justify-between"><dt className="text-muted">GST @ {inv.tax_rate}%</dt><dd className="tabular-nums">{inr(inv.tax_amount)}</dd></div>}
            <div className="flex justify-between border-t border-line pt-2 text-base font-semibold"><dt>Total</dt><dd className="tabular-nums">{inr(inv.total)}</dd></div>
            {inv.paid > 0 && <div className="flex justify-between text-ok"><dt>Received</dt><dd className="tabular-nums">− {inr(inv.paid)}</dd></div>}
            <div className="flex justify-between rounded-lg bg-sunken px-3 py-2 text-base font-semibold"><dt>Balance due</dt><dd className="tabular-nums">{inr(inv.balance)}</dd></div>
          </dl>
          {inv.payments && inv.payments.length > 0 && (
            <div className="mt-6 text-sm"><div className="label">Payments received</div>
              {inv.payments.map((p) => <div key={p.id} className="flex justify-between border-b border-line/60 py-1.5"><span>{fmtDate(p.paid_date)} · {p.mode}{p.reference ? ` · ${p.reference}` : ''}</span><span className="tabular-nums">{inr(p.amount)}</span></div>)}</div>
          )}
          <div className="mt-8 grid gap-4 text-sm sm:grid-cols-2">
            {(office.bankDetails || office.upiId) && <div><div className="label">Pay by</div><div className="whitespace-pre-line text-muted">{office.bankDetails}{office.upiId ? `\nUPI: ${office.upiId}` : ''}</div>{upi && inv.balance > 0 && <a className="no-print mt-1 inline-block text-xs text-accent hover:underline" href={upi}>Open UPI app</a>}</div>}
            {inv.notes && <div><div className="label">Notes</div><div className="whitespace-pre-line text-muted">{inv.notes}</div></div>}
          </div>
          <div className="mt-12 text-right text-sm"><div className="inline-block border-t border-line pt-1.5 pr-1 text-muted">Authorised signatory — {office.advocateName}</div></div>
        </div>

        <aside className="no-print space-y-4">
          <Card title="Actions">
            <div className="grid gap-2">
              <Button variant="primary" icon={<Printer className="h-4 w-4" />} onClick={() => window.print()}>Print / save as PDF</Button>
              <Button icon={inv.state === 'cancelled' ? <RotateCcw className="h-4 w-4" /> : <Ban className="h-4 w-4" />} onClick={cancel}>{inv.state === 'cancelled' ? 'Reinstate invoice' : 'Cancel invoice'}</Button>
              <Button variant="danger" icon={<Trash2 className="h-4 w-4" />} onClick={remove}>Delete</Button>
            </div>
          </Card>
          {inv.state !== 'cancelled' && inv.balance > 0 && (
            <Card title="Record a payment">
              <form onSubmit={record} className="space-y-3">
                <Field label={`Amount (balance ${inr(inv.balance)})`}><Input type="number" step="0.01" min="0" max={inv.balance} required value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} /></Field>
                <Button type="button" size="sm" onClick={() => setPay({ ...pay, amount: String(inv.balance) })}>Full balance</Button>
                <Field label="Date"><Input type="date" required value={pay.paid_date} onChange={(e) => setPay({ ...pay, paid_date: e.target.value })} /></Field>
                <Field label="Mode"><Select value={pay.mode} onChange={(e) => setPay({ ...pay, mode: e.target.value })}>{['UPI', 'Bank transfer', 'Cheque', 'Cash', 'Card'].map((m) => <option key={m}>{m}</option>)}</Select></Field>
                <Field label="Reference / UTR"><Input value={pay.reference} onChange={(e) => setPay({ ...pay, reference: e.target.value })} /></Field>
                <Button type="submit" variant="accent" className="w-full">Save payment</Button>
              </form>
            </Card>
          )}
          {inv.payments && inv.payments.length > 0 && (
            <Card title="Payment history" pad={false}>
              <ul className="divide-y divide-line">{inv.payments.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm"><div><div className="font-medium tabular-nums">{inr(p.amount)}</div><div className="text-xs text-muted">{fmtDate(p.paid_date)} · {p.mode}</div></div>
                  <button className="rounded p-1.5 text-muted hover:bg-sunken hover:text-bad" aria-label="Remove payment" onClick={async () => { if (await confirmDialog('Remove this payment?', { danger: true, confirmLabel: 'Remove' })) attempt(() => api.del(`/api/payments/${p.id}`)); }}><X className="h-4 w-4" /></button></li>
              ))}</ul>
            </Card>
          )}
        </aside>
      </div>
    </>
  );
}
