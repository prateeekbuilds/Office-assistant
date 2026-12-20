import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Search, LayoutGrid, List, GripVertical, FileCheck2, CalendarClock } from 'lucide-react';
import { api, attempt, useData, qs } from '../api';
import type { Matter } from '../types';
import { Badge, Button, DueChip, Empty, ErrorNote, PageHeader, PriorityBadge, ProgressBar, Segmented, SelectChip, Spinner, cx } from '../components/ui';
import { useQuick } from '../components/quick';
import { MatterList } from './Clients';
import { MATTER_STATUSES } from '../../shared/rules.js';
import { fmtDate, inrShort } from '../lib/format';

const COLS: { key: string; label: string; dot: string }[] = [
  { key: 'intake', label: 'New', dot: 'bg-info' }, { key: 'docs', label: 'Collecting documents', dot: 'bg-warn' },
  { key: 'drafting', label: 'Drafting', dot: 'bg-accent' }, { key: 'filed', label: 'Filed / Submitted', dot: 'bg-ok' },
  { key: 'hearing', label: 'Hearing stage', dot: 'bg-bad' }, { key: 'order', label: 'Order received', dot: 'bg-ink/60' }, { key: 'closed', label: 'Closed', dot: 'bg-muted/50' },
];

export function Matters() {
  const [params, setParams] = useSearchParams();
  const [view, setView] = useState<'board' | 'list'>(() => (localStorage.getItem('nd-matter-view') as 'board' | 'list') || 'board');
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('all');
  const [priority, setPriority] = useState('all');
  const status = params.get('status') || 'all';
  const quick = useQuick();
  const { data, error, loading, reload } = useData<Matter[]>(`/api/matters${qs({ q, category, priority, status: view === 'list' ? status : '' })}`);
  const [drag, setDrag] = useState<number | null>(null);
  const [overCol, setOverCol] = useState<string | null>(null);
  const [showClosed, setShowClosed] = useState(false);

  const setViewPersist = (v: 'board' | 'list') => { setView(v); try { localStorage.setItem('nd-matter-view', v); } catch { /* ignore */ } };

  const move = async (id: number, to: string) => {
    const m = data?.find((x) => x.id === id);
    if (!m || m.status === to) return;
    await attempt(() => api.put(`/api/matters/${id}`, { status: to }), `Moved to ${COLS.find((c) => c.key === to)?.label}`);
    reload();
  };

  return (
    <>
      <PageHeader title="Matters" subtitle="Notices, assessments, appeals and advisory work — from first notice to final order."
        actions={<Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => quick.matter()}>New matter</Button>} />

      <div className="mb-4 flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[220px] max-w-sm flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input className="input !pl-9" placeholder="Search title, client, notice no., DIN…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <SelectChip value={category} onChange={setCategory} options={[{ value: 'all', label: 'All laws' }, { value: 'GST', label: 'GST' }, { value: 'Income Tax', label: 'Income Tax' }, { value: 'Other', label: 'Other' }]} />
        <SelectChip value={priority} onChange={setPriority} options={[{ value: 'all', label: 'Any priority' }, { value: 'urgent', label: 'Urgent' }, { value: 'high', label: 'High' }, { value: 'normal', label: 'Normal' }, { value: 'low', label: 'Low' }]} />
        {view === 'list' && <SelectChip value={status} onChange={(v) => setParams(v === 'all' ? {} : { status: v })} options={[{ value: 'all', label: 'Any status' }, { value: 'open', label: 'Open only' }, ...MATTER_STATUSES.map((s: any) => ({ value: s.key, label: s.label }))]} />}
        <div className="ml-auto"><Segmented value={view} onChange={setViewPersist} options={[{ key: 'board', label: <span className="flex items-center gap-1.5"><LayoutGrid className="h-3.5 w-3.5" />Board</span> }, { key: 'list', label: <span className="flex items-center gap-1.5"><List className="h-3.5 w-3.5" />List</span> }]} /></div>
      </div>

      {error && <ErrorNote message={error} />}
      {loading && !data ? <Spinner /> : !data?.length ? (
        <div className="card"><Empty title="No matters found" hint={q || category !== 'all' ? 'Try clearing the filters.' : 'Open a matter for each notice, assessment or appeal you handle.'} action={<Button variant="primary" onClick={() => quick.matter()}>Open the first matter</Button>} /></div>
      ) : view === 'list' ? (
        <div className="card overflow-hidden"><MatterList matters={data} showClient /></div>
      ) : (
        <div className="-mx-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
          <div className="flex min-w-max gap-3">
            {COLS.filter((c) => c.key !== 'closed' || showClosed).map((col) => {
              const items = data.filter((m) => m.status === col.key);
              return (
                <section key={col.key}
                  onDragOver={(e) => { e.preventDefault(); setOverCol(col.key); }}
                  onDragLeave={() => setOverCol((c) => (c === col.key ? null : c))}
                  onDrop={() => { if (drag) move(drag, col.key); setDrag(null); setOverCol(null); }}
                  className={cx('flex w-[286px] shrink-0 flex-col rounded-xl border bg-sunken/60 transition', overCol === col.key ? 'border-accent bg-accent/5' : 'border-line')}>
                  <header className="flex items-center gap-2 px-3 py-2.5">
                    <span className={cx('h-2.5 w-2.5 rounded-full', col.dot)} /><h2 className="text-xs font-semibold uppercase tracking-wide">{col.label}</h2>
                    <span className="ml-auto rounded-full bg-surface px-2 text-xs font-medium text-muted">{items.length}</span>
                  </header>
                  <div className="flex min-h-[80px] flex-1 flex-col gap-2 px-2 pb-2">
                    {items.map((m) => <BoardCard key={m.id} m={m} dragging={drag === m.id} onDragStart={() => setDrag(m.id)} onDragEnd={() => { setDrag(null); setOverCol(null); }} />)}
                    {items.length === 0 && <div className="rounded-lg border border-dashed border-line px-3 py-6 text-center text-xs text-muted">Drop a matter here</div>}
                  </div>
                </section>
              );
            })}
            {!showClosed && <button onClick={() => setShowClosed(true)} className="w-[150px] shrink-0 self-start rounded-xl border border-dashed border-line px-3 py-3 text-xs text-muted hover:border-accent hover:text-ink">Show closed ({data.filter((m) => m.status === 'closed').length})</button>}
          </div>
        </div>
      )}
    </>
  );
}

function BoardCard({ m, dragging, onDragStart, onDragEnd }: { m: Matter; dragging: boolean; onDragStart: () => void; onDragEnd: () => void }) {
  const demand = (m.tax_amount || 0) + (m.interest_amount || 0) + (m.penalty_amount || 0);
  return (
    <Link to={`/matters/${m.id}`} draggable onDragStart={onDragStart} onDragEnd={onDragEnd}
      className={cx('group block rounded-lg border border-line bg-surface p-3 shadow-card transition hover:border-accent/60 hover:shadow-pop', dragging && 'opacity-40')}>
      <div className="flex items-start gap-1.5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5"><span className="font-mono text-[10px] text-muted">{m.ref_no}</span><Badge tone={m.category === 'GST' ? 'info' : m.category === 'Income Tax' ? 'accent' : 'muted'}>{m.category}</Badge><PriorityBadge priority={m.priority} /></div>
          <div className="mt-1.5 line-clamp-2 text-sm font-medium leading-snug">{m.title}</div>
          <div className="mt-0.5 truncate text-xs text-muted">{m.client_name}</div>
        </div>
        <GripVertical className="mt-0.5 h-4 w-4 shrink-0 text-line group-hover:text-muted" />
      </div>
      {(m.checklist_total || 0) > 0 && (
        <div className="mt-3 flex items-center gap-2 text-[11px] text-muted"><FileCheck2 className="h-3.5 w-3.5" /><div className="flex-1"><ProgressBar value={m.checklist_done || 0} max={m.checklist_total || 1} tone={m.checklist_done === m.checklist_total ? 'ok' : 'accent'} /></div>{m.checklist_done}/{m.checklist_total}</div>
      )}
      <div className="mt-2.5 flex items-center justify-between gap-2">
        {m.status === 'closed' ? <span className="text-xs text-muted">Closed {fmtDate(m.closed_at, false)}</span> : <DueChip date={m.due_date} />}
        <div className="flex items-center gap-2 text-[11px] text-muted">
          {m.next_hearing && <span className="inline-flex items-center gap-1" title="Next hearing"><CalendarClock className="h-3 w-3" />{fmtDate(m.next_hearing, false)}</span>}
          {demand > 0 && <span className="font-medium text-ink/80">{inrShort(demand)}</span>}
        </div>
      </div>
    </Link>
  );
}
