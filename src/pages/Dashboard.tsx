import { Link, useNavigate } from 'react-router-dom';
import { Briefcase, CalendarClock, AlertTriangle, Wallet, Plus, UploadCloud, Gavel, FileText, ShieldCheck, CheckCircle2, Circle, Video, MapPin } from 'lucide-react';
import { api, attempt, useData } from '../api';
import type { Dashboard as D, User } from '../types';
import { Badge, Button, Card, DueChip, Empty, PageHeader, PriorityBadge, Spinner, Stat, ErrorNote, cx } from '../components/ui';
import { useQuick } from '../components/quick';
import { MATTER_STATUSES } from '../../shared/rules.js';
import { fmtDate, fmtDay, fmtTime, inr, inrShort, greeting, fileSize, ago } from '../lib/format';

const STATUS_LABEL: Record<string, string> = Object.fromEntries(MATTER_STATUSES.map((s: any) => [s.key, s.label]));
const STATUS_COLOR: Record<string, string> = { intake: 'bg-info', docs: 'bg-warn', drafting: 'bg-accent', filed: 'bg-ok', hearing: 'bg-bad', order: 'bg-ink/60', closed: 'bg-muted/50' };

export function Dashboard({ user }: { user: User }) {
  const { data, error } = useData<D>('/api/dashboard');
  const quick = useQuick();
  const nav = useNavigate();
  if (error) return <ErrorNote message={error} />;
  if (!data) return <Spinner />;
  const c = data.counts;
  const todayHearings = data.hearings.filter((h) => h.hearing_date === data.today);
  const first = user.name.replace(/^(adv\.?|advocate|dr\.?|shri|mr\.?|ms\.?|mrs\.?)\s+/i, '').split(' ')[0];

  const pipelineTotal = data.pipeline.reduce((s, p) => s + p.n, 0);
  const maxFee = Math.max(1, ...data.fees.flatMap((f) => [f.billed, f.collected]));

  const toggleTask = (id: number) => attempt(() => api.put(`/api/tasks/${id}`, { done: true }), 'Task completed');

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${first}`}
        subtitle={`${new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}${todayHearings.length ? ` · ${todayHearings.length} hearing${todayHearings.length > 1 ? 's' : ''} today` : ' · no hearings today'}`}
        actions={<>
          <Button icon={<UploadCloud className="h-4 w-4" />} onClick={() => quick.upload()}>Upload files</Button>
          <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => quick.matter()}>New matter</Button>
        </>} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Open matters" value={c.open_matters} hint={`${c.active_clients} active clients`} icon={<Briefcase className="h-5 w-5" />} tone="info" />
        <Stat label="Hearings in 7 days" value={c.hearings_week} hint="in the diary" icon={<CalendarClock className="h-5 w-5" />} tone="accent" />
        <Stat label="Needs action ≤ 7 days" value={c.critical} hint={c.critical ? 'deadlines, incl. overdue' : 'all clear'} icon={<AlertTriangle className="h-5 w-5" />} tone={c.critical ? 'bad' : 'ok'} />
        <Stat label="Fees outstanding" value={inrShort(c.outstanding)} hint={`${inr(c.collected_month)} collected this month`} icon={<Wallet className="h-5 w-5" />} tone="warn" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2" pad={false} title="Hearing diary — next 14 days"
          action={<Link to="/hearings" className="text-xs font-medium text-accent hover:underline">Open diary →</Link>}>
          {data.hearings.length === 0 ? (
            <Empty icon={<Gavel className="h-6 w-6" />} title="No hearings coming up" hint="Add hearing dates to a matter and they will appear here."
              action={<Button size="sm" onClick={() => quick.hearing()}>Schedule a hearing</Button>} />
          ) : (
            <ul className="divide-y divide-line">
              {data.hearings.map((h) => {
                const today = h.hearing_date === data.today;
                return (
                  <li key={h.id}>
                    <Link to={`/matters/${h.matter_id}`} className="flex items-center gap-4 px-4 py-3 transition hover:bg-sunken/60">
                      <div className={cx('w-14 shrink-0 rounded-lg py-1.5 text-center', today ? 'bg-accent text-white' : 'bg-sunken')}>
                        <div className="text-[10px] font-semibold uppercase tracking-wide opacity-80">{new Date(h.hearing_date + 'T00:00').toLocaleDateString('en-IN', { month: 'short' })}</div>
                        <div className="font-serif text-xl font-semibold leading-none">{h.hearing_date.slice(8)}</div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium">{h.client_name}</div>
                        <div className="truncate text-xs text-muted">{h.purpose || h.matter_title} · {h.ref_no}</div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted">
                          {h.hearing_time && <span>{fmtTime(h.hearing_time)}</span>}
                          <span className="inline-flex items-center gap-1">{h.mode === 'Physical' ? <MapPin className="h-3 w-3" /> : <Video className="h-3 w-3" />}{h.forum || h.mode}</span>
                        </div>
                      </div>
                      {today ? <Badge tone="accent" dot>Today</Badge> : <span className="hidden text-xs text-muted sm:block">{fmtDay(h.hearing_date)}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card pad={false} title="Deadlines" action={<Link to="/matters" className="text-xs font-medium text-accent hover:underline">All matters →</Link>}>
          {data.deadlines.length === 0 ? <Empty title="Nothing due in 30 days" /> : (
            <ul className="divide-y divide-line">
              {data.deadlines.map((m) => (
                <li key={m.id}>
                  <Link to={`/matters/${m.id}`} className="flex items-start justify-between gap-3 px-4 py-3 transition hover:bg-sunken/60">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">{m.title}</div>
                      <div className="truncate text-xs text-muted">{m.client_name}</div>
                      <div className="mt-1 flex items-center gap-1.5"><Badge tone="muted">{STATUS_LABEL[m.status]}</Badge><PriorityBadge priority={m.priority} /></div>
                    </div>
                    <div className="shrink-0 text-right"><DueChip date={m.due_date} /><div className="mt-1 text-[11px] text-muted">{fmtDate(m.due_date, false)}</div></div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card pad={false} title="My tasks">
          {data.tasks.length === 0 ? <Empty title="No tasks due" hint="Tasks you add to matters with a due date show up here." /> : (
            <ul className="divide-y divide-line">
              {data.tasks.map((t) => (
                <li key={t.id} className="flex items-start gap-3 px-4 py-2.5">
                  <button onClick={() => toggleTask(t.id)} className="group mt-0.5 text-muted hover:text-ok" aria-label="Mark done">
                    <Circle className="h-[18px] w-[18px] group-hover:hidden" /><CheckCircle2 className="hidden h-[18px] w-[18px] group-hover:block" />
                  </button>
                  <div className="min-w-0 flex-1 cursor-pointer" onClick={() => t.matter_id && nav(`/matters/${t.matter_id}`)}>
                    <div className="truncate text-sm">{t.title}</div>
                    <div className="truncate text-xs text-muted">{t.client_name}{t.ref_no ? ` · ${t.ref_no}` : ''}</div>
                  </div>
                  <DueChip date={t.due_date} />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card pad={false} title="Statutory compliance due" action={<Link to="/compliance" className="text-xs font-medium text-accent hover:underline">Open →</Link>}>
          {data.compliance.length === 0 ? <Empty icon={<ShieldCheck className="h-6 w-6" />} title="All returns up to date" hint="Nothing pending in the next two weeks." /> : (
            <ul className="divide-y divide-line">
              {data.compliance.map((x, i) => (
                <li key={i}>
                  <Link to="/compliance" className="flex items-center justify-between gap-3 px-4 py-2.5 transition hover:bg-sunken/60">
                    <div className="min-w-0"><div className="truncate text-sm font-medium">{x.type} <span className="font-normal text-muted">· {x.period}</span></div><div className="truncate text-xs text-muted">{x.client_name}</div></div>
                    <DueChip date={x.due} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Matter pipeline">
          {pipelineTotal === 0 ? <Empty title="No matters yet" /> : (
            <>
              <div className="flex h-3 overflow-hidden rounded-full bg-sunken">
                {MATTER_STATUSES.map((s: any) => { const n = data.pipeline.find((p) => p.status === s.key)?.n || 0; return n ? <div key={s.key} className={STATUS_COLOR[s.key]} style={{ width: `${(n / pipelineTotal) * 100}%` }} title={`${s.label}: ${n}`} /> : null; })}
              </div>
              <ul className="mt-4 space-y-2">
                {MATTER_STATUSES.map((s: any) => { const n = data.pipeline.find((p) => p.status === s.key)?.n || 0; return (
                  <li key={s.key}><Link to={`/matters?status=${s.key}`} className="flex items-center gap-2.5 text-sm hover:underline">
                    <span className={cx('h-2.5 w-2.5 rounded-sm', STATUS_COLOR[s.key])} /><span className="flex-1">{s.label}</span><b className="tabular-nums">{n}</b></Link></li>
                ); })}
              </ul>
            </>
          )}
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card title="Fees — last 6 months" action={<div className="flex gap-3 text-[11px] text-muted"><span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-info" />Billed</span><span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-ok" />Collected</span></div>}>
          <div className="flex h-40 items-end gap-3" role="img" aria-label="Bar chart of fees billed and collected per month">
            {data.fees.map((f) => (
              <div key={f.month} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                <div className="flex h-full w-full items-end justify-center gap-1">
                  <div className="w-1/2 max-w-[16px] rounded-t bg-info" style={{ height: `${(f.billed / maxFee) * 100}%`, minHeight: f.billed ? 3 : 0 }} title={`Billed ${inr(f.billed)}`} />
                  <div className="w-1/2 max-w-[16px] rounded-t bg-ok" style={{ height: `${(f.collected / maxFee) * 100}%`, minHeight: f.collected ? 3 : 0 }} title={`Collected ${inr(f.collected)}`} />
                </div>
                <div className="text-[11px] text-muted">{new Date(f.month + '-01T00:00').toLocaleDateString('en-IN', { month: 'short' })}</div>
              </div>
            ))}
          </div>
        </Card>

        <Card pad={false} title="Recently filed documents" action={<Link to="/documents" className="text-xs font-medium text-accent hover:underline">All documents →</Link>}>
          {data.recent_documents.length === 0 ? <Empty icon={<FileText className="h-6 w-6" />} title="No documents yet" action={<Button size="sm" onClick={() => quick.upload()}>Upload</Button>} /> : (
            <ul className="divide-y divide-line">
              {data.recent_documents.map((d) => (
                <li key={d.id}><Link to={`/documents?client=${d.client_id}&open=${d.id}`} className="flex items-center gap-3 px-4 py-2.5 transition hover:bg-sunken/60">
                  <FileText className="h-4 w-4 shrink-0 text-muted" />
                  <div className="min-w-0 flex-1"><div className="truncate text-sm">{d.name}</div><div className="truncate text-xs text-muted">{d.client_name} · {fileSize(d.size)}</div></div>
                  <Badge tone="muted">{d.category}</Badge>
                </Link></li>
              ))}
            </ul>
          )}
        </Card>

        <Card pad={false} title="Activity">
          <ul className="divide-y divide-line">
            {data.activity.slice(0, 7).map((a) => (
              <li key={a.id} className="px-4 py-2.5"><div className="text-sm">{a.summary}</div><div className="text-xs text-muted">{ago(a.at)}</div></li>
            ))}
            {data.activity.length === 0 && <li><Empty title="Nothing yet" /></li>}
          </ul>
        </Card>
      </div>
    </>
  );
}
