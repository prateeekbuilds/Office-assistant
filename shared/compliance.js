// Statutory compliance calendar: which returns fall due in a given calendar month for a client.

import { GST_STATES } from './rules.js';

const pad = (n) => String(n).padStart(2, '0');
const iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;

/** Calendar quarter of a tax month: Q1 Apr–Jun … Q4 Jan–Mar (financial-year quarters). */
function quarterLabel(year, month) {
  const fyStart = month >= 4 ? year : year - 1;
  const q = month >= 4 ? Math.floor((month - 4) / 3) + 1 : 4;
  return `${fyStart}-${String(fyStart + 1).slice(2)} Q${q}`;
}

function prevMonth(y, m) {
  return m === 1 ? { y: y - 1, m: 12 } : { y, m: m - 1 };
}

function monthLabel(y, m) {
  return `${y}-${pad(m)}`;
}

/**
 * All statutory items due in calendar month (year, month) for a client.
 * Returns [{ type, period, due, label, group }]
 */
export function dueInMonth(client, year, month) {
  const out = [];
  const scheme = client.gst_scheme || '';
  const p = prevMonth(year, month);
  const quarterEnd = [1, 4, 7, 10].includes(month); // due month right after a quarter ends
  const cat = GST_STATES[client.state_code]?.cat || 2;

  if (scheme.startsWith('Regular')) {
    out.push({ type: 'GSTR-1', period: monthLabel(p.y, p.m), due: iso(year, month, 11), group: 'GST', label: 'Outward supplies' });
    out.push({ type: 'GSTR-3B', period: monthLabel(p.y, p.m), due: iso(year, month, 20), group: 'GST', label: 'Summary return & tax payment' });
  }
  if (scheme.startsWith('QRMP') && quarterEnd) {
    const q = quarterLabel(p.y, p.m);
    out.push({ type: 'GSTR-1 (Qtr)', period: q, due: iso(year, month, 13), group: 'GST', label: 'Quarterly outward supplies' });
    out.push({ type: 'GSTR-3B (Qtr)', period: q, due: iso(year, month, cat === 1 ? 22 : 24), group: 'GST', label: 'Quarterly summary return' });
  }
  if (scheme.startsWith('Composition')) {
    if (quarterEnd) out.push({ type: 'CMP-08', period: quarterLabel(p.y, p.m), due: iso(year, month, 18), group: 'GST', label: 'Quarterly composition payment' });
    if (month === 4) out.push({ type: 'GSTR-4', period: `${year - 1}-${String(year).slice(2)}`, due: iso(year, 4, 30), group: 'GST', label: 'Annual return (composition)' });
  }
  if ((scheme.startsWith('Regular') || scheme.startsWith('QRMP')) && month === 12) {
    out.push({ type: 'GSTR-9', period: `${year - 1}-${String(year).slice(2)}`, due: iso(year, 12, 31), group: 'GST', label: 'Annual return (if applicable)' });
  }

  const itr = client.itr_category || 'None';
  if (itr !== 'None') {
    const audit = itr === 'Audit case (44AB)' || itr === 'Firm / LLP / Company';
    const fy = `${year - 1}-${String(year).slice(2)}`; // FY ended in March of `year` (for Jul/Sep/Oct due months)
    if (!audit && month === 7) out.push({ type: 'ITR', period: fy, due: iso(year, 7, 31), group: 'Income Tax', label: 'Income-tax return (non-audit)' });
    if (audit && month === 9) out.push({ type: 'Tax Audit Report', period: fy, due: iso(year, 9, 30), group: 'Income Tax', label: 'Tax audit report (Sec 44AB)' });
    if (audit && month === 10) out.push({ type: 'ITR', period: fy, due: iso(year, 10, 31), group: 'Income Tax', label: 'Income-tax return (audit case)' });
    if (itr !== 'Individual (ITR-1/2)') {
      const adv = { 6: '1st', 9: '2nd', 12: '3rd', 3: '4th' }[month];
      if (adv) {
        const fyAdv = month === 3 ? `${year - 1}-${String(year).slice(2)}` : `${year}-${String(year + 1).slice(2)}`;
        out.push({ type: 'Advance Tax', period: `${fyAdv} ${adv} inst.`, due: iso(year, month, 15), group: 'Income Tax', label: `Advance tax — ${adv} instalment` });
      }
    }
  }
  return out;
}

export const FILING_STATUSES = [
  { key: 'pending', label: 'Pending' },
  { key: 'docs', label: 'Documents received' },
  { key: 'draft', label: 'Draft ready' },
  { key: 'paid', label: 'Tax paid' },
  { key: 'filed', label: 'Filed' },
];

export function filingKey(clientId, type, period) {
  return `${clientId}|${type}|${period}`;
}
