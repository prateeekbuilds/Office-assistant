import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, AlertTriangle, Sparkles } from 'lucide-react';
import { api, attempt, useData, qs } from '../api';
import type { Client, Matter, Hearing } from '../types';
import { Modal, Button, Field, Input, Select, Textarea, Badge, ErrorNote } from './ui';
import { GST_SCHEMES, ITR_CATEGORIES, GST_STATES, analyseGstin, validatePan, guessEntityType } from '../../shared/rules.js';
import { MATTER_TYPES, FORUMS, PRIORITIES, HEARING_MODES, getMatterType } from '../../shared/matterTypes.js';
import { computeLimitation } from '../../shared/limitation.js';
import { fmtDate } from '../lib/format';

export function useForm<T extends Record<string, any>>(initial: T) {
  const [form, setForm] = useState<T>(initial);
  const set = <K extends keyof T>(k: K) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement> | T[K]) => {
    const v = e && typeof e === 'object' && 'target' in (e as object) ? (e as React.ChangeEvent<HTMLInputElement>).target.value : (e as T[K]);
    setForm((f) => ({ ...f, [k]: v }));
  };
  return { form, set, setForm };
}

export function ClientSelect({ value, onChange, disabled, includeArchived }: { value: string; onChange: (v: string) => void; disabled?: boolean; includeArchived?: boolean }) {
  const { data } = useData<Client[]>(`/api/clients${includeArchived ? '' : '?status=active'}`);
  return (
    <Select value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled}>
      <option value="">Select a client…</option>
      {data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
    </Select>
  );
}

export function MatterSelect({ clientId, value, onChange, allowNone = true, noneLabel = 'No specific matter' }: { clientId?: string; value: string; onChange: (v: string) => void; allowNone?: boolean; noneLabel?: string }) {
  const { data } = useData<Matter[]>(clientId ? `/api/matters${qs({ client_id: clientId })}` : null);
  return (
    <Select value={value} onChange={(e) => onChange(e.target.value)} disabled={!clientId}>
      {allowNone && <option value="">{clientId ? noneLabel : 'Choose a client first'}</option>}
      {data?.map((m) => <option key={m.id} value={m.id}>{m.ref_no} · {m.title}</option>)}
    </Select>
  );
}

// =====================================================================
// Client form
// =====================================================================
export function ClientForm({ open, onClose, client }: { open: boolean; onClose: () => void; client?: Client | null }) {
  const nav = useNavigate();
  const blank = { name: '', trade_name: '', pan: '', gstin: '', gst_scheme: 'Not registered', itr_category: 'None', contact_person: '', phone: '', email: '', address: '', portal_user: '', retainer: '', notes: '' };
  const { form, set, setForm } = useForm<Record<string, any>>(blank);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setForm(client ? Object.fromEntries(Object.keys(blank).map((k) => [k, (client as any)[k] ?? (k === 'gst_scheme' ? 'Not registered' : k === 'itr_category' ? 'None' : '')])) : blank);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, client]);

  const g = useMemo(() => (form.gstin ? analyseGstin(form.gstin) : null), [form.gstin]);
  const gstinText = (form.gstin || '').toUpperCase();
  useEffect(() => {
    if (g?.valid && !form.pan) setForm((f) => ({ ...f, pan: g.pan }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g?.valid]);
  const panUp = (form.pan || '').toUpperCase();
  const panOk = !panUp || validatePan(panUp);

  const submit = async () => {
    setSaving(true);
    setError('');
    try {
      const body = { ...form, pan: panUp, gstin: gstinText, retainer: form.retainer === '' ? null : Number(form.retainer) };
      if (client) await api.put(`/api/clients/${client.id}`, body);
      else {
        const c = await api.post<Client>('/api/clients', body);
        nav(`/clients/${c.id}`);
      }
      onClose();
    } catch (e) { setError((e as Error).message); }
    setSaving(false);
  };

  return (
    <Modal open={open} onClose={onClose} size="lg" title={client ? 'Edit client' : 'New client'}
      subtitle="PAN, state and entity type are filled in automatically from the GSTIN."
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={saving} disabled={!form.name?.trim() || !panOk} onClick={submit}>{client ? 'Save changes' : 'Add client'}</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        {error && <div className="sm:col-span-2"><ErrorNote message={error} /></div>}
        <Field label="Client name *" className="sm:col-span-2"><Input autoFocus value={form.name} onChange={set('name')} placeholder="Name as per PAN / registration" /></Field>
        <Field label="Trade name"><Input value={form.trade_name} onChange={set('trade_name')} /></Field>
        <Field label="Contact person"><Input value={form.contact_person} onChange={set('contact_person')} /></Field>
        <Field label="GSTIN" error={g && !g.valid && gstinText.length === 15 ? g.reason : undefined}
          hint={g?.valid ? <span className="inline-flex items-center gap-1 text-ok"><CheckCircle2 className="h-3.5 w-3.5" /> Valid · {g.state}{g.entity ? ` · ${g.entity}` : ''}</span> : 'Optional. 15 characters.'}>
          <Input className="font-mono uppercase" maxLength={15} value={form.gstin} onChange={(e) => setForm((f) => ({ ...f, gstin: e.target.value.toUpperCase() }))} placeholder="27AAAFR1234F1Z5" />
        </Field>
        <Field label="PAN" error={!panOk ? 'Expected format AAAAA9999A' : undefined} hint={panOk && panUp ? guessEntityType(panUp) : undefined}>
          <Input className="font-mono uppercase" maxLength={10} value={form.pan} onChange={(e) => setForm((f) => ({ ...f, pan: e.target.value.toUpperCase() }))} placeholder="AAAFR1234F" />
        </Field>
        <Field label="GST registration"><Select value={form.gst_scheme} onChange={set('gst_scheme')}>{GST_SCHEMES.map((s: string) => <option key={s}>{s}</option>)}</Select></Field>
        <Field label="Income-tax return type"><Select value={form.itr_category} onChange={set('itr_category')}>{ITR_CATEGORIES.map((s: string) => <option key={s}>{s}</option>)}</Select></Field>
        <Field label="Phone / WhatsApp"><Input inputMode="tel" value={form.phone} onChange={set('phone')} placeholder="98xxxxxxxx" /></Field>
        <Field label="Email"><Input type="email" value={form.email} onChange={set('email')} /></Field>
        <Field label="Address" className="sm:col-span-2"><Input value={form.address} onChange={set('address')} /></Field>
        <Field label="Portal user ID" hint="Never store passwords here."><Input value={form.portal_user} onChange={set('portal_user')} /></Field>
        <Field label="Monthly retainer (₹)"><Input type="number" min="0" value={form.retainer} onChange={set('retainer')} /></Field>
        <Field label="Notes" className="sm:col-span-2"><Textarea value={form.notes} onChange={set('notes')} placeholder="Anything the team should know about this client…" /></Field>
      </div>
    </Modal>
  );
}

// =====================================================================
// Matter form
// =====================================================================
export function MatterForm({ open, onClose, clientId, matter }: { open: boolean; onClose: () => void; clientId?: number; matter?: Matter | null }) {
  const nav = useNavigate();
  const blank = {
    client_id: '', matter_type: 'gst_scn', title: '', category: 'GST', forum: '', proceeding_no: '', din: '', period: '',
    notice_date: '', due_date: '', priority: 'high', tax_amount: '', interest_amount: '', penalty_amount: '', pre_deposit: '', description: '',
  };
  const { form, set, setForm } = useForm<Record<string, any>>(blank);
  const [withChecklist, setWithChecklist] = useState(true);
  const [dueTouched, setDueTouched] = useState(false);
  const [titleTouched, setTitleTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError(''); setWithChecklist(true);
    if (matter) {
      setForm(Object.fromEntries(Object.keys(blank).map((k) => [k, (matter as any)[k] ?? ''])));
      setDueTouched(true); setTitleTouched(true);
    } else {
      const t = getMatterType('gst_scn')!;
      setForm({ ...blank, client_id: clientId ? String(clientId) : '', forum: t.forum, priority: t.priority, title: '' });
      setDueTouched(false); setTitleTouched(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, matter, clientId]);

  const type = getMatterType(form.matter_type);
  const suggestion = type?.rule && form.notice_date ? computeLimitation(type.rule, form.notice_date) : null;

  const pickType = (key: string) => {
    const t = getMatterType(key)!;
    setForm((f) => ({
      ...f, matter_type: key, category: t.category, forum: t.forum || f.forum, priority: t.priority,
      title: titleTouched && f.title ? f.title : t.label.replace(/^(GST|IT) – /, ''),
    }));
  };
  useEffect(() => {
    if (!matter && suggestion && !dueTouched) setForm((f) => ({ ...f, due_date: suggestion.due }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [suggestion?.due]);

  const submit = async () => {
    setSaving(true); setError('');
    try {
      const nums = Object.fromEntries(['tax_amount', 'interest_amount', 'penalty_amount', 'pre_deposit'].map((k) => [k, form[k] === '' ? 0 : Number(form[k])]));
      const body = { ...form, ...nums, client_id: Number(form.client_id) };
      if (matter) { await api.put(`/api/matters/${matter.id}`, body); onClose(); }
      else {
        const m = await api.post<Matter>('/api/matters', { ...body, checklist: withChecklist ? type?.checklist : [] });
        onClose();
        nav(`/matters/${m.id}`);
      }
    } catch (e) { setError((e as Error).message); }
    setSaving(false);
  };

  const forums: string[] = (FORUMS as Record<string, string[]>)[form.category] || [];

  return (
    <Modal open={open} onClose={onClose} size="lg" title={matter ? `Edit ${matter.ref_no}` : 'New matter'}
      subtitle={matter ? undefined : 'Pick the type of proceeding — forum, deadline rule and document checklist are suggested for you.'}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={saving} disabled={!form.client_id || !form.title?.trim()} onClick={submit}>{matter ? 'Save changes' : 'Open matter'}</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        {error && <div className="sm:col-span-2"><ErrorNote message={error} /></div>}
        <Field label="Client *"><ClientSelect value={String(form.client_id)} onChange={(v) => setForm((f) => ({ ...f, client_id: v }))} disabled={!!matter} /></Field>
        <Field label="Type of proceeding">
          <Select value={form.matter_type} onChange={(e) => pickType(e.target.value)}>
            {['GST', 'Income Tax', 'Other'].map((cat) => (
              <optgroup key={cat} label={cat}>
                {MATTER_TYPES.filter((t: any) => t.category === cat).map((t: any) => <option key={t.key} value={t.key}>{t.label.replace(/^(GST|IT) – /, '')}</option>)}
              </optgroup>
            ))}
          </Select>
        </Field>
        <Field label="Title *" className="sm:col-span-2"><Input value={form.title} onChange={(e) => { setTitleTouched(true); set('title')(e); }} placeholder="e.g. SCN u/s 73 — ITC mismatch FY 2020-21" /></Field>
        <Field label="Forum / authority">
          <Input list="forums" value={form.forum} onChange={set('forum')} />
          <datalist id="forums">{forums.map((f) => <option key={f} value={f} />)}</datalist>
        </Field>
        <Field label="Period (FY / AY)"><Input value={form.period} onChange={set('period')} placeholder="FY 2020-21" /></Field>
        <Field label="Proceeding / notice no."><Input value={form.proceeding_no} onChange={set('proceeding_no')} /></Field>
        <Field label="DIN"><Input value={form.din} onChange={set('din')} className="font-mono" /></Field>
        <Field label={type?.rule ? 'Date of notice / order' : 'Notice date'}><Input type="date" value={form.notice_date} onChange={set('notice_date')} /></Field>
        <Field label="Last date to act">
          <Input type="date" value={form.due_date} onChange={(e) => { setDueTouched(true); set('due_date')(e); }} />
        </Field>
        {suggestion && (
          <div className="sm:col-span-2 rounded-lg border border-accent/30 bg-accent/5 p-3 text-sm">
            <div className="flex items-start gap-2">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              <div className="min-w-0 flex-1">
                <div><b>{suggestion.rule.label}</b> — statutory date <b>{fmtDate(suggestion.due)}</b>
                  {suggestion.condonableUntil && <span className="text-muted"> (delay up to {fmtDate(suggestion.condonableUntil)} may be condoned)</span>}</div>
                <div className="mt-0.5 text-xs text-muted">{suggestion.rule.ref}. Always check the notice itself — the date it gives prevails.</div>
              </div>
              {form.due_date !== suggestion.due && <Button size="sm" onClick={() => { setDueTouched(false); setForm((f) => ({ ...f, due_date: suggestion.due })); }}>Use this date</Button>}
            </div>
          </div>
        )}
        <Field label="Priority"><Select value={form.priority} onChange={set('priority')}>{PRIORITIES.map((p: string) => <option key={p} value={p}>{p[0].toUpperCase() + p.slice(1)}</option>)}</Select></Field>
        <div />
        <Field label="Tax in dispute (₹)"><Input type="number" min="0" value={form.tax_amount} onChange={set('tax_amount')} /></Field>
        <Field label="Interest (₹)"><Input type="number" min="0" value={form.interest_amount} onChange={set('interest_amount')} /></Field>
        <Field label="Penalty (₹)"><Input type="number" min="0" value={form.penalty_amount} onChange={set('penalty_amount')} /></Field>
        <Field label="Pre-deposit paid (₹)"><Input type="number" min="0" value={form.pre_deposit} onChange={set('pre_deposit')} /></Field>
        <Field label="Brief facts / instructions" className="sm:col-span-2"><Textarea value={form.description} onChange={set('description')} /></Field>
        {!matter && type && type.checklist.length > 0 && (
          <label className="sm:col-span-2 flex cursor-pointer items-start gap-2.5 rounded-lg border border-line bg-sunken/60 p-3 text-sm">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[rgb(var(--accent))]" checked={withChecklist} onChange={(e) => setWithChecklist(e.target.checked)} />
            <span><b>Create the document checklist</b> <span className="text-muted">({type.checklist.length} items: {type.checklist.slice(0, 3).join(', ')}…)</span></span>
          </label>
        )}
      </div>
    </Modal>
  );
}

// =====================================================================
// Hearing form (create + update outcome)
// =====================================================================
export function HearingForm({ open, onClose, hearing, matterId }: { open: boolean; onClose: () => void; hearing?: Hearing | null; matterId?: number }) {
  const blank = { matter_id: '', hearing_date: '', hearing_time: '', forum: '', officer: '', mode: 'Physical', purpose: '', status: 'scheduled', outcome: '', next_date: '' };
  const { form, set, setForm } = useForm<Record<string, any>>(blank);
  const [scheduleNext, setScheduleNext] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const { data: matters } = useData<Matter[]>(open ? '/api/matters?status=open' : null);

  useEffect(() => {
    if (!open) return;
    setError(''); setScheduleNext(true);
    setForm(hearing
      ? Object.fromEntries(Object.keys(blank).map((k) => [k, (hearing as any)[k] ?? (k === 'mode' ? 'Physical' : '')]))
      : { ...blank, matter_id: matterId ? String(matterId) : '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, hearing, matterId]);

  const pickMatter = (id: string) => {
    const m = matters?.find((x) => String(x.id) === id);
    setForm((f) => ({ ...f, matter_id: id, forum: f.forum || m?.forum || '' }));
  };

  const submit = async () => {
    setSaving(true); setError('');
    try {
      if (hearing) {
        await api.put(`/api/hearings/${hearing.id}`, { ...form, matter_id: undefined });
        if (scheduleNext && form.next_date && ['held', 'adjourned'].includes(form.status)) {
          await api.post('/api/hearings', { matter_id: hearing.matter_id, hearing_date: form.next_date, forum: form.forum, officer: form.officer, mode: form.mode, purpose: 'Next date of hearing' });
        }
      } else await api.post('/api/hearings', { ...form, matter_id: Number(form.matter_id) });
      onClose();
    } catch (e) { setError((e as Error).message); }
    setSaving(false);
  };

  return (
    <Modal open={open} onClose={onClose} title={hearing ? 'Update hearing' : 'Schedule hearing'}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={saving} disabled={!form.matter_id || !form.hearing_date} onClick={submit}>{hearing ? 'Save' : 'Schedule'}</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        {error && <div className="sm:col-span-2"><ErrorNote message={error} /></div>}
        <Field label="Matter *" className="sm:col-span-2">
          <Select value={form.matter_id} onChange={(e) => pickMatter(e.target.value)} disabled={!!hearing}>
            <option value="">Select a matter…</option>
            {matters?.map((m) => <option key={m.id} value={m.id}>{m.ref_no} · {m.client_name} · {m.title}</option>)}
          </Select>
        </Field>
        <Field label="Date *"><Input type="date" value={form.hearing_date} onChange={set('hearing_date')} /></Field>
        <Field label="Time"><Input type="time" value={form.hearing_time} onChange={set('hearing_time')} /></Field>
        <Field label="Forum"><Input value={form.forum} onChange={set('forum')} /></Field>
        <Field label="Officer / bench"><Input value={form.officer} onChange={set('officer')} /></Field>
        <Field label="Mode"><Select value={form.mode} onChange={set('mode')}>{HEARING_MODES.map((m: string) => <option key={m}>{m}</option>)}</Select></Field>
        <Field label="Purpose"><Input value={form.purpose} onChange={set('purpose')} placeholder="e.g. Personal hearing on reply" /></Field>
        {hearing && (
          <>
            <Field label="Status"><Select value={form.status} onChange={set('status')}>
              <option value="scheduled">Scheduled</option><option value="held">Held</option><option value="adjourned">Adjourned</option><option value="cancelled">Cancelled</option>
            </Select></Field>
            <Field label="Next date (if any)"><Input type="date" value={form.next_date} onChange={set('next_date')} /></Field>
            <Field label="Outcome / what happened" className="sm:col-span-2"><Textarea value={form.outcome} onChange={set('outcome')} /></Field>
            {form.next_date && ['held', 'adjourned'].includes(form.status) && (
              <label className="sm:col-span-2 flex items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4 accent-[rgb(var(--accent))]" checked={scheduleNext} onChange={(e) => setScheduleNext(e.target.checked)} />
                Also add the next date to the diary
              </label>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}

export function Warn({ children }: { children: React.ReactNode }) {
  return <div className="flex items-start gap-2 rounded-lg border border-warn/30 bg-warn/10 px-3 py-2 text-sm text-warn"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{children}</div>;
}
export { Badge, attempt, GST_STATES };
