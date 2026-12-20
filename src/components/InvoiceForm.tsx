import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, ReceiptText } from 'lucide-react';
import { api, useData, qs } from '../api';
import type { Expense, Invoice, Office } from '../types';
import { Modal, Button, Field, Input, Select, Textarea, ErrorNote } from './ui';
import { ClientSelect, MatterSelect, useForm } from './forms';
import { addDays, todayIso } from '../../shared/rules.js';
import { inr, fmtDate } from '../lib/format';

type Line = { desc: string; amount: string };

export function InvoiceForm({ open, onClose, clientId, matterId }: { open: boolean; onClose: () => void; clientId?: number; matterId?: number }) {
  const nav = useNavigate();
  const { data: office } = useData<Office>(open ? '/api/settings' : null);
  const { form, set, setForm } = useForm({ client_id: '', matter_id: '', issue_date: todayIso(), due_date: addDays(todayIso(), 15), tax_rate: '0', notes: '' });
  const [lines, setLines] = useState<Line[]>([{ desc: '', amount: '' }]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const { data: expenses } = useData<Expense[]>(open && form.client_id ? `/api/expenses${qs({ client_id: form.client_id })}` : null);
  const billable = (expenses || []).filter((e) => e.billable && !lines.some((l) => l.desc.includes(`[exp#${e.id}]`)));

  useEffect(() => {
    if (!open) return;
    setError('');
    setForm({ client_id: clientId ? String(clientId) : '', matter_id: matterId ? String(matterId) : '', issue_date: todayIso(), due_date: addDays(todayIso(), 15), tax_rate: String(office?.defaultTaxRate ?? 0), notes: office?.invoiceNote || '' });
    setLines([{ desc: '', amount: '' }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, clientId, matterId, office?.officeName]);

  const subtotal = useMemo(() => lines.reduce((s, l) => s + (Number(l.amount) || 0), 0), [lines]);
  const tax = Math.round(subtotal * Number(form.tax_rate || 0)) / 100;
  const total = subtotal + tax;
  const setLine = (i: number, p: Partial<Line>) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...p } : l)));

  const submit = async () => {
    setSaving(true); setError('');
    try {
      const items = lines.filter((l) => l.desc.trim() && l.amount !== '').map((l) => ({ desc: l.desc.replace(/\s*\[exp#\d+\]/, '').trim(), amount: Number(l.amount) }));
      const inv = await api.post<Invoice>('/api/invoices', { ...form, client_id: Number(form.client_id), matter_id: form.matter_id ? Number(form.matter_id) : null, tax_rate: Number(form.tax_rate || 0), items });
      onClose();
      nav(`/billing/${inv.id}`);
    } catch (e) { setError((e as Error).message); }
    setSaving(false);
  };

  return (
    <Modal open={open} onClose={onClose} size="lg" title="New invoice"
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={saving} disabled={!form.client_id || !subtotal} onClick={submit}>Create invoice · {inr(total)}</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        {error && <div className="sm:col-span-2"><ErrorNote message={error} /></div>}
        <Field label="Client *"><ClientSelect value={form.client_id} onChange={(v) => setForm((f) => ({ ...f, client_id: v, matter_id: '' }))} disabled={!!clientId} /></Field>
        <Field label="Matter"><MatterSelect clientId={form.client_id} value={form.matter_id} onChange={(v) => setForm((f) => ({ ...f, matter_id: v }))} /></Field>
        <Field label="Invoice date"><Input type="date" value={form.issue_date} onChange={set('issue_date')} /></Field>
        <Field label="Due date"><Input type="date" value={form.due_date} onChange={set('due_date')} /></Field>
      </div>

      <div className="mt-5">
        <div className="label">Line items</div>
        <div className="space-y-2">
          {lines.map((l, i) => (
            <div key={i} className="flex gap-2">
              <Input className="flex-1" placeholder="Description (e.g. Reply to SCN — drafting & hearing)" value={l.desc} onChange={(e) => setLine(i, { desc: e.target.value })} />
              <Input className="!w-32 text-right" type="number" min="0" placeholder="Amount ₹" value={l.amount} onChange={(e) => setLine(i, { amount: e.target.value })} />
              <button className="rounded-lg p-2 text-muted hover:bg-sunken hover:text-bad disabled:opacity-30" disabled={lines.length === 1} onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))} aria-label="Remove line"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button size="sm" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => setLines((ls) => [...ls, { desc: '', amount: '' }])}>Add line</Button>
          {billable.slice(0, 4).map((e) => (
            <Button key={e.id} size="sm" icon={<ReceiptText className="h-3.5 w-3.5" />}
              onClick={() => setLines((ls) => [...ls.filter((l) => l.desc || l.amount), { desc: `${e.kind || 'Expense'}: ${e.description || ''} (${fmtDate(e.expense_date)}) [exp#${e.id}]`, amount: String(e.amount) }])}>
              Add {e.kind || 'expense'} {inr(e.amount)}
            </Button>
          ))}
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_220px]">
        <Field label="Notes on invoice"><Textarea value={form.notes} onChange={set('notes')} /></Field>
        <div className="space-y-2 rounded-xl bg-sunken p-3 text-sm">
          <div className="flex justify-between"><span className="text-muted">Subtotal</span><b>{inr(subtotal)}</b></div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted">GST %</span>
            <Select className="!w-20 !py-1" value={form.tax_rate} onChange={set('tax_rate')}>{['0', '5', '12', '18'].map((r) => <option key={r}>{r}</option>)}</Select>
          </div>
          <div className="flex justify-between"><span className="text-muted">Tax</span><b>{inr(tax)}</b></div>
          <div className="flex justify-between border-t border-line pt-2 text-base"><span>Total</span><b>{inr(total)}</b></div>
        </div>
      </div>
    </Modal>
  );
}
