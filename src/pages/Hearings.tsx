import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Plus, Printer, MapPin, Video, CalendarDays, List } from 'lucide-react';
import { useData, qs } from '../api';
import type { Hearing, Matter, Office } from '../types';
import { Badge, Button, Card, DueChip, Empty, PageHeader, Segmented, Spinner, cx } from '../components/ui';
import { useQuick } from '../components/quick';
import { addDays, todayIso } from '../../shared/rules.js';
import { fmtDay, fmtTime, fmtDate } from '../lib/format';

const pad = (n: number) => String(n).padStart(2, '0');
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const STATUS_TONE = { scheduled: 'info', held: 'ok', adjourned: 'warn', cancelled: 'muted' } as const;

export function Hearings() {
  const quick = useQuick();
  const today = todayIso();
  const [view, setView] = useState<'month' | 'agenda'>('month');
  const [cursor, setCursor] = useState(() => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() }; });
  const [selected, setSelected] = useState(today);

  const first = new Date(cursor.y, cursor.m, 1);
  const startOffset = (first.getDay() + 6) % 7; // Monday-first grid
  const gridStart = addDays(iso(cursor.y, cursor.m, 1), -startOffset);
  const gridEnd = addDays(gridStart, 41);
  const from = view === 'month' ? gridStart : today;
  const to = view === 'month' ? gridEnd : addDays(today, 120);

  const { data: hearings, loading } = useData<Hearing[]>(`/api/hearings${qs({ from, to })}`);
  const { data: matters } = useData<Matter[]>('/api/matters?status=open');
  const { data: office } = useData<Office>('/api/settings');

  const byDay = useMemo(() => {
    const m = new Map<string, { hearings: Hearing[]; due: Matter[] }>();
    const slot = (d: string) => { if (!m.has(d)) m.set(d, { hearings: [], due: [] }); return m.get(d)!; };
    hearings?.forEach((h) => slot(h.hearing_date).hearings.push(h));
    matters?.forEach((x) => { if (x.due_date && x.due_date >= from && x.due_date <= to) slot(x.due_date).due.push(x); });
    return m;
  }, [hearings, matters, from, to]);

  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const sel = byDay.get(selected) || { hearings: [], due: [] };
  const monthLabel = first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const shift = (n: number) => setCursor((c) => { const d = new Date(c.y, c.m + n, 1); return { y: d.getFullYear(), m: d.getMonth() }; });

  const agendaDays = Array.from(byDay.keys()).filter((d) => d >= today).sort();

  return (
    <>
      <PageHeader title="Hearing diary" subtitle="Every hearing and every last date, on one calendar."
        actions={<>
          <Button icon={<Printer className="h-4 w-4" />} onClick={() => window.print()}>Print cause list</Button>
          <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => quick.hearing()}>Schedule hearing</Button>
        </>} />

      <div className="no-print mb-4 flex flex-wrap items-center gap-3">
        <Segmented value={view} onChange={setView} options={[{ key: 'month', label: <span className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" />Month</span> }, { key: 'agenda', label: <span className="flex items-center gap-1.5"><List className="h-3.5 w-3.5" />Upcoming</span> }]} />
        {view === 'month' && (
          <div className="flex items-center gap-1">
            <Button size="sm" onClick={() => shift(-1)} aria-label="Previous month"><ChevronLeft className="h-4 w-4" /></Button>
            <div className="w-40 text-center font-serif text-lg font-semibold">{monthLabel}</div>
            <Button size="sm" onClick={() => shift(1)} aria-label="Next month"><ChevronRight className="h-4 w-4" /></Button>
            <Button size="sm" variant="ghost" onClick={() => { const d = new Date(); setCursor({ y: d.getFullYear(), m: d.getMonth() }); setSelected(today); }}>Today</Button>
          </div>
        )}
        <div className="ml-auto flex items-center gap-3 text-xs text-muted"><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-info" />Hearing</span><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-bad" />Last date to act</span></div>
      </div>

      {loading && !hearings ? <Spinner /> : view === 'month' ? (
        <div className="no-print grid gap-5 lg:grid-cols-[1fr_340px]">
          <div className="card overflow-hidden">
            <div className="grid grid-cols-7 border-b border-line bg-sunken/50 text-center text-[11px] font-semibold uppercase tracking-wide text-muted">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="py-2">{d}</div>)}
            </div>
            <div className="grid grid-cols-7">
              {cells.map((d) => {
                const inMonth = Number(d.slice(5, 7)) - 1 === cursor.m;
                const data = byDay.get(d);
                const items = [...(data?.hearings.map((h) => ({ k: `h${h.id}`, t: `${h.hearing_time ? fmtTime(h.hearing_time).replace(' ', '') + ' ' : ''}${h.client_name}`, tone: 'info' })) || []), ...(data?.due.map((x) => ({ k: `d${x.id}`, t: `Due: ${x.client_name}`, tone: 'bad' })) || [])];
                return (
                  <button key={d} onClick={() => setSelected(d)}
                    className={cx('min-h-[92px] border-b border-r border-line p-1.5 text-left transition hover:bg-sunken/60 [&:nth-child(7n)]:border-r-0', !inMonth && 'bg-sunken/30 text-muted', selected === d && 'bg-accent/10 ring-2 ring-inset ring-accent')}>
                    <span className={cx('inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium', d === today && 'bg-accent text-white')}>{Number(d.slice(8))}</span>
                    <div className="mt-1 space-y-0.5">
                      {items.slice(0, 3).map((it) => <div key={it.k} className={cx('truncate rounded px-1 py-0.5 text-[10px] font-medium leading-tight', it.tone === 'info' ? 'bg-info/10 text-info' : 'bg-bad/10 text-bad')}>{it.t}</div>)}
                      {items.length > 3 && <div className="px-1 text-[10px] text-muted">+{items.length - 3} more</div>}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          <DayPanel date={selected} data={sel} />
        </div>
      ) : (
        <div className="no-print space-y-4">
          {agendaDays.length === 0 ? <div className="card"><Empty title="Nothing in the diary for the next 4 months" action={<Button variant="primary" onClick={() => quick.hearing()}>Schedule a hearing</Button>} /></div> :
            agendaDays.map((d) => <DayPanel key={d} date={d} data={byDay.get(d)!} />)}
        </div>
      )}

      {/* Printable cause list for the selected day */}
      <div className="print-area hidden p-6 print:block">
        <div className="text-center"><div className="text-xl font-bold">{office?.officeName}</div><div className="text-sm">{office?.advocateName}{office?.enrolmentNo ? ` · ${office.enrolmentNo}` : ''}</div></div>
        <h2 className="mt-5 text-lg font-bold">Cause list — {fmtDay(selected)} {selected.slice(0, 4)}</h2>
        <table className="mt-3 w-full border-collapse text-sm">
          <thead><tr className="border-b-2 border-black text-left"><th className="py-1.5 pr-3">Time</th><th className="pr-3">Client</th><th className="pr-3">Matter</th><th className="pr-3">Forum / officer</th><th>Purpose</th></tr></thead>
          <tbody>
            {sel.hearings.map((h) => (
              <tr key={h.id} className="border-b border-gray-400 align-top"><td className="py-1.5 pr-3">{fmtTime(h.hearing_time) || '—'}</td><td className="pr-3">{h.client_name}</td><td className="pr-3">{h.ref_no} — {h.matter_title}</td><td className="pr-3">{h.forum}{h.officer ? `, ${h.officer}` : ''} ({h.mode})</td><td>{h.purpose}</td></tr>
            ))}
            {sel.hearings.length === 0 && <tr><td colSpan={5} className="py-4 text-center">No hearings on this date.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}

function DayPanel({ date, data }: { date: string; data: { hearings: Hearing[]; due: Matter[] } }) {
  const quick = useQuick();
  const total = data.hearings.length + data.due.length;
  return (
    <Card pad={false} title={<span>{fmtDay(date)} <span className="font-normal text-muted">{date.slice(0, 4)}</span></span>} action={<DueChip date={date} />}>
      {total === 0 ? <Empty title="Nothing on this day" action={<Button size="sm" onClick={() => quick.hearing()}>Schedule hearing</Button>} /> : (
        <ul className="divide-y divide-line">
          {data.hearings.map((h) => (
            <li key={h.id} className="px-4 py-3">
              <div className="flex items-start justify-between gap-2">
                <Link to={`/matters/${h.matter_id}`} className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium hover:underline">{h.client_name}</div>
                  <div className="truncate text-xs text-muted">{h.purpose || h.matter_title} · {h.ref_no}</div>
                </Link>
                <Badge tone={STATUS_TONE[h.status]}>{h.status}</Badge>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                {h.hearing_time && <b className="text-ink">{fmtTime(h.hearing_time)}</b>}
                <span className="inline-flex items-center gap-1">{h.mode === 'Physical' ? <MapPin className="h-3 w-3" /> : <Video className="h-3 w-3" />}{h.forum || h.mode}{h.officer ? ` · ${h.officer}` : ''}</span>
              </div>
              {h.status === 'scheduled' && <Button size="sm" className="mt-2" onClick={() => quick.hearing({ hearing: h })}>Record outcome</Button>}
              {h.outcome && <p className="mt-2 rounded-lg bg-sunken px-2.5 py-1.5 text-xs">{h.outcome}{h.next_date ? ` — next: ${fmtDate(h.next_date)}` : ''}</p>}
            </li>
          ))}
          {data.due.map((m) => (
            <li key={m.id}><Link to={`/matters/${m.id}`} className="block px-4 py-3 hover:bg-sunken/60">
              <div className="flex items-center justify-between gap-2"><div className="min-w-0"><div className="truncate text-sm font-medium">{m.title}</div><div className="truncate text-xs text-muted">{m.client_name}</div></div><Badge tone="bad" dot>Last date</Badge></div>
            </Link></li>
          ))}
        </ul>
      )}
    </Card>
  );
}
