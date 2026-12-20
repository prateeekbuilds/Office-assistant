import { useMemo, useState } from 'react';
import { CheckCircle2, XCircle, Info, CalendarClock, Percent, ShieldCheck } from 'lucide-react';
import { Badge, Card, DueChip, Field, Input, PageHeader, Select, Tabs } from '../components/ui';
import { LIMITATION_RULES, computeLimitation } from '../../shared/limitation.js';
import { analyseGstin, validatePan, guessEntityType, todayIso, daysUntil, addDays } from '../../shared/rules.js';
import { fmtDate, inr } from '../lib/format';

type Tab = 'limitation' | 'gst' | 'ids';

export function Tools() {
  const [tab, setTab] = useState<Tab>('limitation');
  return (
    <>
      <PageHeader title="Calculators" subtitle="Quick, offline helpers for the numbers and dates you work out every day." />
      <Tabs<Tab> value={tab} onChange={setTab} tabs={[{ key: 'limitation', label: 'Limitation & reply dates' }, { key: 'gst', label: 'GST late fee & interest' }, { key: 'ids', label: 'GSTIN / PAN check' }]} />
      {tab === 'limitation' && <Limitation />}
      {tab === 'gst' && <GstFees />}
      {tab === 'ids' && <IdCheck />}
      <p className="mt-6 flex items-start gap-2 text-xs text-muted"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />These are planning aids based on the statutory provisions as understood at build time. Laws, notifications and court orders extending limitation change often — always confirm against the notice or order and the law in force before relying on a date or amount.</p>
    </>
  );
}

function Limitation() {
  const [ruleId, setRuleId] = useState('gst_first_appeal');
  const [from, setFrom] = useState(todayIso());
  const res = useMemo(() => computeLimitation(ruleId, from), [ruleId, from]);
  const rule = LIMITATION_RULES.find((r: any) => r.id === ruleId)!;
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card title="What are you calculating?">
        <div className="space-y-4">
          <Field label="Proceeding">
            <Select value={ruleId} onChange={(e) => setRuleId(e.target.value)}>
              {['GST', 'Income Tax'].map((cat) => <optgroup key={cat} label={cat}>{LIMITATION_RULES.filter((r: any) => r.category === cat).map((r: any) => <option key={r.id} value={r.id}>{r.label}</option>)}</optgroup>)}
            </Select>
          </Field>
          <Field label={rule.from}><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
        </div>
      </Card>
      <Card title="Result">
        {res ? (
          <div className="space-y-4">
            <div className="flex items-center gap-4 rounded-xl bg-accent/10 p-4">
              <CalendarClock className="h-8 w-8 text-accent" />
              <div><div className="text-xs uppercase tracking-wide text-muted">Last date</div><div className="font-serif text-2xl font-semibold">{fmtDate(res.due)}</div></div>
              <div className="ml-auto"><DueChip date={res.due} /></div>
            </div>
            {res.condonableUntil && <div className="rounded-lg border border-line p-3 text-sm">Delay may be condoned (on sufficient cause) until <b>{fmtDate(res.condonableUntil)}</b> <span className="text-muted">— {(daysUntil(res.condonableUntil) ?? 0)} days from today</span></div>}
            <dl className="space-y-1.5 text-sm"><div className="flex justify-between gap-4"><dt className="text-muted">Provision</dt><dd className="text-right">{rule.ref}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted">Period</dt><dd>{rule.n} {rule.unit === 'days' ? 'days' : 'months'}{rule.unit === 'eom+months' ? ' after month-end' : ''}</dd></div></dl>
            <p className="rounded-lg bg-sunken p-3 text-sm text-muted">{rule.note}</p>
          </div>
        ) : <p className="text-sm text-muted">Pick a date to calculate.</p>}
      </Card>
    </div>
  );
}

const CAPS: Record<string, { label: string; cap: number }> = { low: { label: 'Up to ₹1.5 crore', cap: 2000 }, mid: { label: '₹1.5 – 5 crore', cap: 5000 }, high: { label: 'Above ₹5 crore', cap: 10000 } };

function GstFees() {
  const [nil, setNil] = useState(false);
  const [band, setBand] = useState('low');
  const [due, setDue] = useState(addDays(todayIso(), -25));
  const [filed, setFiled] = useState(todayIso());
  const days = Math.max(0, Math.round((new Date(filed).getTime() - new Date(due).getTime()) / 86400000));
  const perDay = nil ? 20 : 50;
  const cap = nil ? 500 : CAPS[band].cap;
  const fee = Math.min(days * perDay, cap);

  const [tax, setTax] = useState('100000');
  const [rate, setRate] = useState('18');
  const [taxDue, setTaxDue] = useState(addDays(todayIso(), -40));
  const [paid, setPaid] = useState(todayIso());
  const idays = Math.max(0, Math.round((new Date(paid).getTime() - new Date(taxDue).getTime()) / 86400000));
  const interest = Math.round((Number(tax || 0) * Number(rate) * idays) / 36500);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card title={<span className="flex items-center gap-2"><Percent className="h-4 w-4 text-muted" />Late fee — GSTR-1 / GSTR-3B</span>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Due date"><Input type="date" value={due} onChange={(e) => setDue(e.target.value)} /></Field>
          <Field label="Filing date"><Input type="date" value={filed} onChange={(e) => setFiled(e.target.value)} /></Field>
          <Field label="Previous-year turnover" className="sm:col-span-2"><Select value={band} onChange={(e) => setBand(e.target.value)} disabled={nil}>{Object.entries(CAPS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</Select></Field>
          <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" className="h-4 w-4 accent-[rgb(var(--accent))]" checked={nil} onChange={(e) => setNil(e.target.checked)} />Nil return (no outward supplies / tax liability)</label>
        </div>
        <div className="mt-5 rounded-xl bg-sunken p-4">
          <div className="flex items-baseline justify-between"><span className="text-sm text-muted">{days} day{days === 1 ? '' : 's'} late × ₹{perDay}/day</span><span className="font-serif text-3xl font-semibold">{inr(fee)}</span></div>
          <div className="mt-1 text-xs text-muted">Capped at {inr(cap)} · ₹{fee / 2} CGST + ₹{fee / 2} SGST{fee === cap && days * perDay > cap && ' (cap reached)'}</div>
        </div>
      </Card>
      <Card title={<span className="flex items-center gap-2"><Percent className="h-4 w-4 text-muted" />Interest on late payment of tax</span>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Tax paid late (₹)"><Input type="number" min="0" value={tax} onChange={(e) => setTax(e.target.value)} /></Field>
          <Field label="Rate"><Select value={rate} onChange={(e) => setRate(e.target.value)}><option value="18">18% — late payment (Sec 50(1))</option><option value="24">24% — excess ITC / reduced output (Sec 50(3))</option></Select></Field>
          <Field label="Due date of payment"><Input type="date" value={taxDue} onChange={(e) => setTaxDue(e.target.value)} /></Field>
          <Field label="Date of payment"><Input type="date" value={paid} onChange={(e) => setPaid(e.target.value)} /></Field>
        </div>
        <div className="mt-5 rounded-xl bg-sunken p-4">
          <div className="flex items-baseline justify-between"><span className="text-sm text-muted">{inr(Number(tax))} × {rate}% × {idays}/365</span><span className="font-serif text-3xl font-semibold">{inr(interest)}</span></div>
          <div className="mt-1 text-xs text-muted">Simple interest, rounded to the rupee. For net cash liability, interest applies to the portion paid in cash.</div>
        </div>
      </Card>
    </div>
  );
}

function IdCheck() {
  const [gstin, setGstin] = useState('');
  const [pan, setPan] = useState('');
  const g = gstin ? analyseGstin(gstin) : null;
  const p = pan.toUpperCase();
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card title={<span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-muted" />GSTIN verifier</span>}>
        <Field label="GSTIN"><Input className="font-mono uppercase" maxLength={15} placeholder="27AAPFU0939F1ZV" value={gstin} onChange={(e) => setGstin(e.target.value.toUpperCase())} /></Field>
        {g && (
          <div className="mt-4 space-y-3">
            <div className="flex items-center gap-2">{g.valid ? <><CheckCircle2 className="h-5 w-5 text-ok" /><b className="text-ok">Structure and checksum are valid</b></> : <><XCircle className="h-5 w-5 text-bad" /><b className="text-bad">{g.reason}</b></>}</div>
            {g.pan && <dl className="space-y-1.5 rounded-lg bg-sunken p-3 text-sm">
              <div className="flex justify-between"><dt className="text-muted">State</dt><dd>{g.state || '—'} ({gstin.slice(0, 2)})</dd></div>
              <div className="flex justify-between"><dt className="text-muted">PAN</dt><dd className="font-mono">{g.pan}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Entity</dt><dd>{g.entity || '—'}</dd></div></dl>}
            <p className="text-xs text-muted">This only checks the number’s format and check digit. It does not confirm that the registration is active — check the GST portal for that.</p>
          </div>
        )}
      </Card>
      <Card title="PAN check">
        <Field label="PAN"><Input className="font-mono uppercase" maxLength={10} placeholder="AAAPA1234A" value={pan} onChange={(e) => setPan(e.target.value.toUpperCase())} /></Field>
        {pan && (
          <div className="mt-4 space-y-2">
            {validatePan(p) ? <><div className="flex items-center gap-2 text-ok"><CheckCircle2 className="h-5 w-5" /><b>Valid format</b></div><div className="text-sm">Entity type: <Badge tone="info">{guessEntityType(p) || 'Unknown'}</Badge></div></> : <div className="flex items-center gap-2 text-bad"><XCircle className="h-5 w-5" /><b>Expected five letters, four digits, one letter</b></div>}
          </div>
        )}
      </Card>
    </div>
  );
}
