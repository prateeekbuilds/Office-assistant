import React, { useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ChevronLeft, Pencil, Gavel, ReceiptIndianRupee, Trash2, StickyNote, PhoneCall, FileCheck2, Scale as ScaleIcon, Plus, Paperclip, Check, Circle, CheckCircle2,
  MessageCircle, FileText, MapPin, Video, Sparkles, ClipboardList, Landmark, Loader2, Printer,
} from 'lucide-react';
import { api, attempt, confirmDialog, useData } from '../api';
import type { ChecklistItem, Doc, MatterDetail } from '../types';
import { Badge, Button, Card, DueChip, Empty, ErrorNote, Field, Input, Menu, MenuItem, PriorityBadge, ProgressBar, Select, Spinner, Tabs, Textarea, cx, IconButton } from '../components/ui';
import { useQuick } from '../components/quick';
import { DocumentsView, FileGlyph } from '../components/DocumentsView';
import { MATTER_STATUSES, guessCategory, guessFy, todayIso } from '../../shared/rules.js';
import { EXPENSE_KINDS, getMatterType } from '../../shared/matterTypes.js';
import { computeLimitation } from '../../shared/limitation.js';
import { fmtDate, fmtDay, fmtTime, inr, waLink, ago } from '../lib/format';
import { InvoiceTable } from './Billing';

type Tab = 'timeline' | 'documents' | 'hearings' | 'billing';

const KIND_ICON: Record<string, React.ReactNode> = {
  note: <StickyNote className="h-4 w-4" />, call: <PhoneCall className="h-4 w-4" />, filing: <FileCheck2 className="h-4 w-4" />, order: <ScaleIcon className="h-4 w-4" />,
  hearing: <Gavel className="h-4 w-4" />, status: <Sparkles className="h-4 w-4" />, payment: <ReceiptIndianRupee className="h-4 w-4" />,
};
const KIND_TONE: Record<string, string> = { note: 'bg-sunken text-muted', call: 'bg-info/10 text-info', filing: 'bg-ok/10 text-ok', order: 'bg-accent/15 text-accent', hearing: 'bg-bad/10 text-bad', status: 'bg-sunken text-muted', payment: 'bg-ok/10 text-ok' };

export function MatterDetailPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const quick = useQuick();
  const [tab, setTab] = useState<Tab>('timeline');
  const { data: m, error } = useData<MatterDetail>(`/api/matters/${id}`);

  if (error) return <ErrorNote message={error} />;
  if (!m) return <Spinner />;

  const type = getMatterType(m.matter_type || '');
  const limit = type?.rule && m.notice_date ? computeLimitation(type.rule, m.notice_date) : null;
  const demand = (m.tax_amount || 0) + (m.interest_amount || 0) + (m.penalty_amount || 0);
  const statusIdx = MATTER_STATUSES.findIndex((s: any) => s.key === m.status);
  const nextHearing = m.hearings.filter((h) => h.status === 'scheduled' && h.hearing_date >= todayIso()).sort((a, b) => a.hearing_date.localeCompare(b.hearing_date))[0];

  const setStatus = (s: string) => attempt(() => api.put(`/api/matters/${m.id}`, { status: s }));
  const remove = async () => {
    if (!(await confirmDialog(`Delete ${m.ref_no}?`, { detail: 'The matter, its timeline, checklist, hearings and tasks are removed. Documents stay in the client folder.', danger: true, confirmLabel: 'Delete matter' }))) return;
    if (await attempt(() => api.del(`/api/matters/${m.id}`), 'Matter deleted')) nav('/matters');
  };

  return (
    <>
      <Link to="/matters" className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-ink"><ChevronLeft className="h-4 w-4" />Matters</Link>

      <div className="card mb-5 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-muted">{m.ref_no}</span>
              <Badge tone={m.category === 'GST' ? 'info' : m.category === 'Income Tax' ? 'accent' : 'muted'}>{m.category}</Badge><PriorityBadge priority={m.priority} />
            </div>
            <h1 className="mt-1 font-serif text-2xl font-semibold leading-tight">{m.title}</h1>
            <div className="mt-1 text-sm text-muted"><Link className="link !font-normal" to={`/clients/${m.client_id}`}>{m.client.name}</Link>{m.forum ? ` · ${m.forum}` : ''}{m.period ? ` · ${m.period}` : ''}</div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {m.status !== 'closed' && (<div className="mr-1 text-right"><div className="text-[11px] uppercase tracking-wide text-muted">Last date to act</div><div className="flex items-center justify-end gap-2"><b>{fmtDate(m.due_date)}</b><DueChip date={m.due_date} /></div></div>)}
            <Button icon={<Gavel className="h-4 w-4" />} onClick={() => quick.hearing({ matterId: m.id })}>Hearing</Button>
            <Button icon={<Pencil className="h-4 w-4" />} onClick={() => quick.matter({ matter: m })}>Edit</Button>
            <Menu trigger={<Button aria-label="More">⋯</Button>}>
              {(close) => (<>
                <MenuItem icon={<ReceiptIndianRupee className="h-4 w-4" />} onClick={() => { close(); quick.invoice({ clientId: m.client_id, matterId: m.id }); }}>Raise invoice</MenuItem>
                <MenuItem icon={<FileText className="h-4 w-4" />} onClick={() => { close(); nav(`/templates?matter=${m.id}`); }}>Draft a letter</MenuItem>
                <MenuItem danger icon={<Trash2 className="h-4 w-4" />} onClick={() => { close(); remove(); }}>Delete matter</MenuItem>
              </>)}
            </Menu>
          </div>
        </div>

        <ol className="mt-5 flex flex-wrap gap-1.5" aria-label="Matter status">
          {MATTER_STATUSES.map((s: any, i: number) => {
            const done = i < statusIdx, current = i === statusIdx;
            return (
              <li key={s.key}><button onClick={() => !current && setStatus(s.key)}
                className={cx('flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition',
                  current ? 'border-accent bg-accent text-white' : done ? 'border-ok/30 bg-ok/10 text-ok hover:bg-ok/15' : 'border-line text-muted hover:border-accent/50 hover:text-ink')}>
                {done && <Check className="h-3 w-3" />}{s.label}</button></li>
            );
          })}
        </ol>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <Tabs<Tab> value={tab} onChange={setTab} tabs={[
            { key: 'timeline', label: 'Timeline' },
            { key: 'documents', label: 'Checklist & documents', count: m.documents.length },
            { key: 'hearings', label: 'Hearings & tasks', count: m.hearings.length + m.tasks.filter((t) => !t.done).length },
            { key: 'billing', label: 'Fees & expenses', count: m.invoices.length },
          ]} />
          {tab === 'timeline' && <Timeline m={m} />}
          {tab === 'documents' && <ChecklistAndDocs m={m} />}
          {tab === 'hearings' && <HearingsAndTasks m={m} />}
          {tab === 'billing' && <Billing m={m} />}
        </div>

        <div className="space-y-5">
          {nextHearing && (
            <div className="rounded-xl border border-accent/40 bg-accent/5 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-accent"><Gavel className="h-3.5 w-3.5" />Next hearing</div>
              <div className="mt-1 font-serif text-lg font-semibold">{fmtDay(nextHearing.hearing_date)} {nextHearing.hearing_time && <span className="font-sans text-sm font-normal text-muted">· {fmtTime(nextHearing.hearing_time)}</span>}</div>
              <div className="text-sm text-muted">{nextHearing.purpose || 'Hearing'}{nextHearing.officer ? ` · ${nextHearing.officer}` : ''}</div>
              <div className="mt-2"><DueChip date={nextHearing.hearing_date} /></div>
            </div>
          )}
          <Card title="Key facts">
            <dl className="space-y-2.5 text-sm">
              <Fact label="Forum" value={m.forum} /><Fact label="Proceeding / notice no." value={m.proceeding_no} mono /><Fact label="DIN" value={m.din} mono />
              <Fact label="Period" value={m.period} /><Fact label="Notice / order date" value={m.notice_date ? fmtDate(m.notice_date) : null} /><Fact label="Opened" value={fmtDate(m.created_at?.slice(0, 10))} />
            </dl>
            {limit && (
              <div className="mt-4 rounded-lg bg-sunken p-3 text-xs">
                <div className="font-semibold">{limit.rule.label}</div>
                <div className="mt-1 text-muted">Statutory date <b className="text-ink">{fmtDate(limit.due)}</b>{limit.condonableUntil && <> · condonable till <b className="text-ink">{fmtDate(limit.condonableUntil)}</b></>}</div>
                <div className="mt-1 text-muted">{limit.rule.ref}</div>
                {m.due_date && m.due_date !== limit.due && <div className="mt-1 text-warn">Your recorded date differs from the statutory date.</div>}
              </div>
            )}
          </Card>
          {demand > 0 && (
            <Card title="Demand">
              <dl className="space-y-1.5 text-sm">
                <Money label="Tax" v={m.tax_amount} /><Money label="Interest" v={m.interest_amount} /><Money label="Penalty" v={m.penalty_amount} />
                <div className="flex justify-between border-t border-line pt-2 font-semibold"><dt>Total</dt><dd className="tabular-nums">{inr(demand)}</dd></div>
                {m.pre_deposit > 0 && <div className="flex justify-between text-ok"><dt>Pre-deposit paid</dt><dd className="tabular-nums">{inr(m.pre_deposit)}</dd></div>}
              </dl>
            </Card>
          )}
          {m.outcome && <Card title="Outcome"><p className="text-sm">{m.outcome}</p></Card>}
          {m.description && <Card title="Brief facts"><p className="whitespace-pre-wrap text-sm leading-relaxed">{m.description}</p></Card>}
          <Card title="Client">
            <div className="text-sm font-medium">{m.client.contact_person || m.client.name}</div>
            <div className="mt-0.5 text-xs text-muted">{m.client.phone}{m.client.email ? ` · ${m.client.email}` : ''}</div>
            <div className="mt-3 flex flex-wrap gap-2">
              {m.client.phone && <a className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-xs hover:bg-sunken" href={`tel:${m.client.phone}`}><PhoneCall className="h-3.5 w-3.5" />Call</a>}
              {m.client.phone && <a className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-xs hover:bg-sunken" target="_blank" rel="noreferrer" href={waLink(m.client.phone, `Dear ${m.client.contact_person || m.client.name}, regarding ${m.title} (${m.ref_no}): `)}><MessageCircle className="h-3.5 w-3.5 text-ok" />WhatsApp</a>}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

function Fact({ label, value, mono }: { label: string; value?: string | null; mono?: boolean }) {
  return <div className="flex justify-between gap-4"><dt className="shrink-0 text-muted">{label}</dt><dd className={cx('min-w-0 text-right', mono && 'break-all font-mono text-xs', !value && 'text-muted')}>{value || '—'}</dd></div>;
}
function Money({ label, v }: { label: string; v: number }) {
  return <div className="flex justify-between"><dt className="text-muted">{label}</dt><dd className="tabular-nums">{inr(v)}</dd></div>;
}

// ------------------------------------------------------------------ Timeline
function Timeline({ m }: { m: MatterDetail }) {
  const [kind, setKind] = useState('note');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [date, setDate] = useState(todayIso());
  const [busy, setBusy] = useState(false);
  const add = async () => {
    setBusy(true);
    const ok = await attempt(() => api.post(`/api/matters/${m.id}/events`, { kind, title: title.trim(), body: body.trim() || null, event_date: date }));
    setBusy(false);
    if (ok) { setTitle(''); setBody(''); }
  };
  return (
    <div className="space-y-4">
      <Card>
        <div className="grid gap-3 sm:grid-cols-[150px_1fr_150px]">
          <Select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Entry type">
            <option value="note">Note</option><option value="call">Call / meeting</option><option value="filing">Filing / submission</option><option value="order">Order / outcome</option>
          </Select>
          <Input placeholder="What happened? e.g. Reply uploaded on GST portal" value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && title.trim() && add()} />
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        {title && <Textarea className="mt-3" placeholder="Details (optional)" value={body} onChange={(e) => setBody(e.target.value)} />}
        <div className="mt-3 flex justify-end"><Button variant="primary" loading={busy} disabled={!title.trim()} onClick={add}>Add to timeline</Button></div>
      </Card>
      <ol className="relative space-y-4 border-l border-line pl-6">
        {m.events.map((e) => (
          <li key={e.id} className="group relative">
            <span className={cx('absolute -left-[37px] flex h-7 w-7 items-center justify-center rounded-full ring-4 ring-bg', KIND_TONE[e.kind] || KIND_TONE.note)}>{KIND_ICON[e.kind] || KIND_ICON.note}</span>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0"><div className="text-sm font-medium">{e.title}</div>{e.body && <p className="mt-0.5 whitespace-pre-wrap text-sm text-muted">{e.body}</p>}
                <div className="mt-0.5 text-xs text-muted">{fmtDate(e.event_date)} · {ago(e.created_at)}</div></div>
              {e.kind !== 'status' && <button className="rounded p-1 text-muted opacity-0 transition hover:bg-sunken hover:text-bad group-hover:opacity-100" aria-label="Delete entry" onClick={() => attempt(() => api.del(`/api/events/${e.id}`))}><Trash2 className="h-3.5 w-3.5" /></button>}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

// ------------------------------------------------------------------ Checklist & documents
function ChecklistAndDocs({ m }: { m: MatterDetail }) {
  const [label, setLabel] = useState('');
  const done = m.checklist.filter((i) => i.received).length;
  const pending = m.checklist.filter((i) => !i.received);
  const docById = useMemo(() => new Map(m.documents.map((d) => [d.id, d])), [m.documents]);
  const [openDoc, setOpenDoc] = useState<number | undefined>();

  const reminder = `Dear ${m.client.contact_person || m.client.name},\n\nFor ${m.title} (${m.ref_no}) we still need:\n${pending.map((p, i) => `${i + 1}. ${p.label}`).join('\n')}\n\nThe last date to act is ${fmtDate(m.due_date)}. Kindly send these at the earliest.\n\n— ${m.client.name ? '' : ''}Thank you`;

  return (
    <div className="space-y-5">
      <Card pad={false} title={<span className="flex items-center gap-2"><ClipboardList className="h-4 w-4 text-muted" />Document checklist <span className="font-normal text-muted">{done}/{m.checklist.length}</span></span>}
        action={pending.length > 0 && m.client.phone ? <a target="_blank" rel="noreferrer" href={waLink(m.client.phone, reminder)} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-xs font-medium hover:bg-sunken"><MessageCircle className="h-3.5 w-3.5 text-ok" />Remind client ({pending.length})</a> : undefined}>
        {m.checklist.length > 0 && <div className="px-4 pt-3"><ProgressBar value={done} max={m.checklist.length} /></div>}
        {m.checklist.length === 0 && <Empty icon={<ClipboardList className="h-6 w-6" />} title="No checklist yet" hint="List the documents you need from the client and tick them off as they arrive." />}
        <ul className="divide-y divide-line">
          {m.checklist.map((it) => <ChecklistRow key={it.id} item={it} m={m} doc={it.document_id ? docById.get(it.document_id) : undefined} onOpen={setOpenDoc} />)}
        </ul>
        <form className="flex gap-2 border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); if (label.trim()) attempt(() => api.post('/api/checklist', { matter_id: m.id, label })).then(() => setLabel('')); }}>
          <Input placeholder="Add a document to the checklist…" value={label} onChange={(e) => setLabel(e.target.value)} />
          <Button type="submit" icon={<Plus className="h-4 w-4" />} disabled={!label.trim()}>Add</Button>
        </form>
      </Card>
      <div>
        <h3 className="mb-3 font-serif text-lg font-semibold">All files in this matter</h3>
        <DocumentsView clientId={m.client_id} matterId={m.id} openId={openDoc} compact />
      </div>
    </div>
  );
}

function ChecklistRow({ item, m, doc, onOpen }: { item: ChecklistItem; m: MatterDetail; doc?: Doc; onOpen: (id: number) => void }) {
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState(false);
  const [text, setText] = useState(item.label);

  const upload = async (f: File) => {
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('client_id', String(m.client_id)); fd.append('matter_id', String(m.id));
      fd.append('category', guessCategory(f.name)); fd.append('fy', guessFy(f.name, todayIso())); fd.append('files', f);
      const [d] = await api.post<Doc[]>('/api/documents', fd);
      await api.put(`/api/checklist/${item.id}`, { document_id: d.id });
    } catch (e) { attempt(() => Promise.reject(e)); }
    setBusy(false);
  };
  const others = m.documents.filter((d) => d.id !== item.document_id);

  return (
    <li className="group flex items-center gap-3 px-4 py-2.5">
      <button onClick={() => attempt(() => api.put(`/api/checklist/${item.id}`, { received: item.received ? 0 : 1 }))} aria-label={item.received ? 'Mark as pending' : 'Mark as received'}
        className={cx('shrink-0', item.received ? 'text-ok' : 'text-muted hover:text-ok')}>{item.received ? <CheckCircle2 className="h-5 w-5" /> : <Circle className="h-5 w-5" />}</button>
      <div className="min-w-0 flex-1">
        {edit ? (
          <form onSubmit={(e) => { e.preventDefault(); attempt(() => api.put(`/api/checklist/${item.id}`, { label: text })).then(() => setEdit(false)); }}>
            <Input autoFocus value={text} onChange={(e) => setText(e.target.value)} onBlur={() => setEdit(false)} className="!py-1" />
          </form>
        ) : <button className={cx('block w-full truncate text-left text-sm', item.received && 'text-muted line-through decoration-muted/40')} onDoubleClick={() => setEdit(true)} title="Double-click to rename">{item.label}</button>}
        {doc && <button onClick={() => onOpen(doc.id)} className="mt-0.5 inline-flex max-w-full items-center gap-1.5 truncate text-xs text-accent hover:underline"><FileGlyph doc={doc} className="h-3.5 w-3.5" /><span className="truncate">{doc.name}</span></button>}
      </div>
      <input ref={file} type="file" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ''; }} />
      {busy ? <Loader2 className="h-4 w-4 animate-spin text-muted" /> : (
        <Menu trigger={<IconButton label="Attach a file" className="opacity-60 group-hover:opacity-100"><Paperclip className="h-4 w-4" /></IconButton>}>
          {(close) => (<>
            <MenuItem icon={<Plus className="h-4 w-4" />} onClick={() => { close(); file.current?.click(); }}>Upload a new file…</MenuItem>
            {others.length > 0 && <div className="border-t border-line px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-muted">Link an existing file</div>}
            <div className="max-h-48 overflow-y-auto">{others.map((d) => <MenuItem key={d.id} icon={<FileGlyph doc={d} className="h-4 w-4" />} onClick={() => { close(); attempt(() => api.put(`/api/checklist/${item.id}`, { document_id: d.id })); }}><span className="block max-w-[220px] truncate">{d.name}</span></MenuItem>)}</div>
            {doc && <MenuItem onClick={() => { close(); attempt(() => api.put(`/api/checklist/${item.id}`, { document_id: null })); }}>Unlink file</MenuItem>}
            <MenuItem danger icon={<Trash2 className="h-4 w-4" />} onClick={() => { close(); attempt(() => api.del(`/api/checklist/${item.id}`)); }}>Remove item</MenuItem>
          </>)}
        </Menu>
      )}
    </li>
  );
}

// ------------------------------------------------------------------ Hearings & tasks
function HearingsAndTasks({ m }: { m: MatterDetail }) {
  const quick = useQuick();
  const [title, setTitle] = useState('');
  const [due, setDue] = useState('');
  const open = m.tasks.filter((t) => !t.done), done = m.tasks.filter((t) => t.done);
  const badge = { scheduled: 'info', held: 'ok', adjourned: 'warn', cancelled: 'muted' } as const;
  return (
    <div className="space-y-5">
      <Card pad={false} title="Hearings" action={<Button size="sm" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => quick.hearing({ matterId: m.id })}>Schedule</Button>}>
        {m.hearings.length === 0 ? <Empty icon={<Gavel className="h-6 w-6" />} title="No hearings recorded" hint="Add each date as it is fixed; record what happened after it." /> : (
          <ul className="divide-y divide-line">{m.hearings.map((h) => (
            <li key={h.id} className="flex items-start gap-3 px-4 py-3">
              <div className="w-12 shrink-0 rounded-lg bg-sunken py-1 text-center"><div className="text-[10px] font-semibold uppercase text-muted">{new Date(h.hearing_date + 'T00:00').toLocaleDateString('en-IN', { month: 'short' })}</div><div className="font-serif text-lg font-semibold leading-none">{h.hearing_date.slice(8)}</div></div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-sm font-medium">{h.purpose || 'Hearing'}<Badge tone={badge[h.status]}>{h.status}</Badge></div>
                <div className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-muted">{h.hearing_time && <span>{fmtTime(h.hearing_time)}</span>}{h.officer && <span>{h.officer}</span>}<span className="inline-flex items-center gap-1">{h.mode === 'Physical' ? <MapPin className="h-3 w-3" /> : <Video className="h-3 w-3" />}{h.mode}</span></div>
                {h.outcome && <p className="mt-1.5 rounded-lg bg-sunken px-2.5 py-1.5 text-xs">{h.outcome}{h.next_date ? ` — next: ${fmtDate(h.next_date)}` : ''}</p>}
              </div>
              <Button size="sm" onClick={() => quick.hearing({ hearing: { ...h, matter_id: m.id } })}>{h.status === 'scheduled' ? 'Update' : 'Edit'}</Button>
            </li>
          ))}</ul>
        )}
      </Card>

      <Card pad={false} title={`Tasks · ${open.length} open`}>
        <form className="flex flex-wrap gap-2 border-b border-line p-3" onSubmit={(e) => { e.preventDefault(); if (title.trim()) attempt(() => api.post('/api/tasks', { matter_id: m.id, title, due_date: due || null })).then(() => { setTitle(''); setDue(''); }); }}>
          <Input className="min-w-[200px] flex-1" placeholder="Add a task — e.g. Get client sign-off on affidavit" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Input className="!w-40" type="date" value={due} onChange={(e) => setDue(e.target.value)} aria-label="Due date" />
          <Button type="submit" icon={<Plus className="h-4 w-4" />} disabled={!title.trim()}>Add</Button>
        </form>
        {m.tasks.length === 0 && <Empty title="No tasks" hint="Break the work into small steps with dates." />}
        <ul className="divide-y divide-line">
          {[...open, ...done].map((t) => (
            <li key={t.id} className="group flex items-center gap-3 px-4 py-2.5">
              <button onClick={() => attempt(() => api.put(`/api/tasks/${t.id}`, { done: t.done ? 0 : 1 }))} className={cx(t.done ? 'text-ok' : 'text-muted hover:text-ok')} aria-label="Toggle done">{t.done ? <CheckCircle2 className="h-5 w-5" /> : <Circle className="h-5 w-5" />}</button>
              <span className={cx('min-w-0 flex-1 truncate text-sm', t.done && 'text-muted line-through')}>{t.title}</span>
              <PriorityBadge priority={t.priority} /><DueChip date={t.due_date} done={!!t.done} />
              <button className="rounded p-1 text-muted opacity-0 hover:text-bad group-hover:opacity-100" aria-label="Delete task" onClick={() => attempt(() => api.del(`/api/tasks/${t.id}`))}><Trash2 className="h-3.5 w-3.5" /></button>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

// ------------------------------------------------------------------ Fees & expenses
function Billing({ m }: { m: MatterDetail }) {
  const quick = useQuick();
  const [f, setF] = useState({ expense_date: todayIso(), kind: EXPENSE_KINDS[0] as string, description: '', amount: '', billable: true });
  const billed = m.invoices.reduce((s, i) => s + i.total, 0), paid = m.invoices.reduce((s, i) => s + (i.paid || 0), 0);
  const spent = m.expenses.reduce((s, e) => s + e.amount, 0);
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    attempt(() => api.post('/api/expenses', { ...f, client_id: m.client_id, matter_id: m.id, amount: Number(f.amount), billable: f.billable ? 1 : 0 }), 'Expense recorded').then((ok) => { if (ok) setF({ ...f, description: '', amount: '' }); });
  };
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3">
        <MiniStat label="Billed" value={inr(billed)} /><MiniStat label="Received" value={inr(paid)} tone="ok" /><MiniStat label="Balance" value={inr(billed - paid)} tone={billed - paid > 0 ? 'warn' : undefined} />
      </div>
      <Card pad={false} title="Invoices" action={<Button size="sm" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => quick.invoice({ clientId: m.client_id, matterId: m.id })}>Invoice</Button>}>
        {m.invoices.length === 0 ? <Empty title="Nothing billed yet" /> : <InvoiceTable invoices={m.invoices as any} showClient={false} />}
      </Card>
      <Card pad={false} title={<span className="flex items-center gap-2"><Landmark className="h-4 w-4 text-muted" />Expenses & pre-deposits <span className="font-normal text-muted">{inr(spent)}</span></span>}>
        <form onSubmit={add} className="grid gap-2 border-b border-line p-3 sm:grid-cols-[130px_150px_1fr_110px_auto]">
          <Input type="date" value={f.expense_date} onChange={(e) => setF({ ...f, expense_date: e.target.value })} aria-label="Date" />
          <Select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })} aria-label="Type">{EXPENSE_KINDS.map((k: string) => <option key={k}>{k}</option>)}</Select>
          <Input placeholder="Description" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
          <Input type="number" min="0" placeholder="₹" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} aria-label="Amount" />
          <Button type="submit" disabled={!f.amount}>Add</Button>
          <label className="flex items-center gap-2 text-xs text-muted sm:col-span-5"><input type="checkbox" className="accent-[rgb(var(--accent))]" checked={f.billable} onChange={(e) => setF({ ...f, billable: e.target.checked })} />Recoverable from client (shows up when raising an invoice)</label>
        </form>
        {m.expenses.length === 0 ? <Empty title="No expenses recorded" /> : (
          <ul className="divide-y divide-line">{m.expenses.map((e) => (
            <li key={e.id} className="group flex items-center gap-3 px-4 py-2.5 text-sm">
              <div className="min-w-0 flex-1"><div className="truncate">{e.kind}{e.description ? ` — ${e.description}` : ''}</div><div className="text-xs text-muted">{fmtDate(e.expense_date)}{e.billable ? '' : ' · not billable'}</div></div>
              <b className="tabular-nums">{inr(e.amount)}</b>
              <button className="rounded p-1 text-muted opacity-0 hover:text-bad group-hover:opacity-100" aria-label="Delete" onClick={() => attempt(() => api.del(`/api/expenses/${e.id}`))}><Trash2 className="h-3.5 w-3.5" /></button>
            </li>
          ))}</ul>
        )}
      </Card>
    </div>
  );
}

function MiniStat({ label, value, tone }: { label: string; value: string; tone?: 'ok' | 'warn' }) {
  return <div className="card p-3"><div className="text-xs text-muted">{label}</div><div className={cx('font-serif text-lg font-semibold', tone === 'ok' && 'text-ok', tone === 'warn' && 'text-warn')}>{value}</div></div>;
}
void Printer; void Field;
