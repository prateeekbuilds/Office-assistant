import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Copy, Printer, Download, MessageCircle, RotateCcw, FileSignature } from 'lucide-react';
import { toast, useData } from '../api';
import type { Client, Matter, MatterDetail, Office } from '../types';
import { Badge, Button, Card, Field, PageHeader, Select, Textarea, cx } from '../components/ui';
import { TEMPLATES, buildContext, fillTemplate } from '../lib/templates';
import { downloadText, waLink } from '../lib/format';
import { todayIso } from '../../shared/rules.js';

export function Templates() {
  const [params, setParams] = useSearchParams();
  const matterId = params.get('matter') || '';
  const [key, setKey] = useState(params.get('t') || TEMPLATES[0].key);
  const tpl = TEMPLATES.find((t) => t.key === key) || TEMPLATES[0];
  const { data: office } = useData<Office>('/api/settings');
  const { data: matters } = useData<Matter[]>('/api/matters?status=open');
  const { data: detail } = useData<MatterDetail>(matterId ? `/api/matters/${matterId}` : null);
  const [clientId, setClientId] = useState('');
  const { data: clients } = useData<Client[]>('/api/clients?status=active');
  const { data: soloClient } = useData<Client>(!matterId && clientId ? `/api/clients/${clientId}` : null);

  const client = detail?.client || soloClient || null;
  const nextHearing = detail?.hearings.filter((h) => h.status === 'scheduled' && h.hearing_date >= todayIso()).sort((a, b) => a.hearing_date.localeCompare(b.hearing_date))[0] || null;
  const generated = useMemo(() => fillTemplate(tpl.body, buildContext({ office, client, matter: detail, checklist: detail?.checklist, hearing: nextHearing })), [tpl, office, client, detail, nextHearing]);
  const [text, setText] = useState(generated);
  useEffect(() => setText(generated), [generated]);
  const leftovers = (text.match(/\[●\]/g) || []).length;

  const setMatter = (id: string) => setParams(id ? { matter: id, t: key } : { t: key });
  const copy = () => navigator.clipboard?.writeText(text).then(() => toast.ok('Copied to clipboard'));

  return (
    <>
      <PageHeader title="Drafts & letters" subtitle="Pick a template and a matter — names, dates, amounts and pending documents fill in by themselves." />
      <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
        <div className="no-print space-y-1.5">
          {TEMPLATES.map((t) => (
            <button key={t.key} onClick={() => { setKey(t.key); setParams(matterId ? { matter: matterId, t: t.key } : { t: t.key }); }}
              className={cx('block w-full rounded-xl border p-3 text-left transition', key === t.key ? 'border-accent bg-accent/10' : 'border-line bg-surface hover:border-accent/50')}>
              <div className="flex items-center gap-2 text-sm font-medium"><FileSignature className="h-4 w-4 text-muted" />{t.title}</div>
              <div className="mt-1 flex items-center gap-2 text-xs text-muted"><Badge tone={t.audience === 'client' ? 'ok' : 'info'}>{t.audience === 'client' ? 'To client' : 'To authority'}</Badge></div>
            </button>
          ))}
        </div>

        <div className="min-w-0 space-y-4">
          <Card className="no-print">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Matter"><Select value={matterId} onChange={(e) => setMatter(e.target.value)}><option value="">No matter — fill by hand</option>{matters?.map((m) => <option key={m.id} value={m.id}>{m.ref_no} · {m.client_name} · {m.title}</option>)}</Select></Field>
              {!matterId && <Field label="Client (optional)"><Select value={clientId} onChange={(e) => setClientId(e.target.value)}><option value="">—</option>{clients?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>}
            </div>
            <p className="mt-3 text-xs text-muted">{tpl.hint}</p>
          </Card>

          <Card title={tpl.title} action={<div className="no-print flex items-center gap-2">{leftovers > 0 && <Badge tone="warn">{leftovers} blank{leftovers > 1 ? 's' : ''} to complete [●]</Badge>}<Button size="sm" variant="ghost" icon={<RotateCcw className="h-3.5 w-3.5" />} onClick={() => setText(generated)}>Reset</Button></div>}>
            <Textarea value={text} onChange={(e) => setText(e.target.value)} className="no-print !min-h-[480px] font-serif text-[15px] leading-7" spellCheck />
            <div className="no-print mt-4 flex flex-wrap gap-2">
              <Button variant="primary" icon={<Copy className="h-4 w-4" />} onClick={copy}>Copy</Button>
              <Button icon={<Printer className="h-4 w-4" />} onClick={() => window.print()}>Print / PDF</Button>
              <Button icon={<Download className="h-4 w-4" />} onClick={() => downloadText(`${tpl.key}${detail ? '-' + detail.ref_no : ''}.txt`, text)}>Download .txt</Button>
              {tpl.audience === 'client' && client?.phone && <a target="_blank" rel="noreferrer" href={waLink(client.phone, text)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 text-sm font-medium hover:bg-sunken"><MessageCircle className="h-4 w-4 text-ok" />Send on WhatsApp</a>}
            </div>
          </Card>
          <p className="no-print text-xs text-muted">Templates are starting points, not legal advice — review every draft, and adapt the grounds and prayer to the facts and the forum’s rules.</p>
        </div>
      </div>
      <div className="print-area hidden whitespace-pre-wrap p-8 font-serif text-[14px] leading-7 print:block">{text}</div>
    </>
  );
}
