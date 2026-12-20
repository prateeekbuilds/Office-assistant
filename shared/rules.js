// Shared domain rules — used by BOTH the Express server and the React client.
// Plain ESM JavaScript so it can be imported from either side without a build step.

/** GST state codes. `cat` = QRMP GSTR-3B category (1 → 22nd, 2 → 24th). */
export const GST_STATES = {
  '01': { name: 'Jammu & Kashmir', cat: 2 },
  '02': { name: 'Himachal Pradesh', cat: 2 },
  '03': { name: 'Punjab', cat: 2 },
  '04': { name: 'Chandigarh', cat: 2 },
  '05': { name: 'Uttarakhand', cat: 2 },
  '06': { name: 'Haryana', cat: 2 },
  '07': { name: 'Delhi', cat: 2 },
  '08': { name: 'Rajasthan', cat: 2 },
  '09': { name: 'Uttar Pradesh', cat: 2 },
  '10': { name: 'Bihar', cat: 2 },
  '11': { name: 'Sikkim', cat: 2 },
  '12': { name: 'Arunachal Pradesh', cat: 2 },
  '13': { name: 'Nagaland', cat: 2 },
  '14': { name: 'Manipur', cat: 2 },
  '15': { name: 'Mizoram', cat: 2 },
  '16': { name: 'Tripura', cat: 2 },
  '17': { name: 'Meghalaya', cat: 2 },
  '18': { name: 'Assam', cat: 2 },
  '19': { name: 'West Bengal', cat: 2 },
  '20': { name: 'Jharkhand', cat: 2 },
  '21': { name: 'Odisha', cat: 2 },
  '22': { name: 'Chhattisgarh', cat: 1 },
  '23': { name: 'Madhya Pradesh', cat: 1 },
  '24': { name: 'Gujarat', cat: 1 },
  '26': { name: 'Dadra & Nagar Haveli and Daman & Diu', cat: 1 },
  '27': { name: 'Maharashtra', cat: 1 },
  '29': { name: 'Karnataka', cat: 1 },
  '30': { name: 'Goa', cat: 1 },
  '31': { name: 'Lakshadweep', cat: 1 },
  '32': { name: 'Kerala', cat: 1 },
  '33': { name: 'Tamil Nadu', cat: 1 },
  '34': { name: 'Puducherry', cat: 1 },
  '35': { name: 'Andaman & Nicobar Islands', cat: 1 },
  '36': { name: 'Telangana', cat: 1 },
  '37': { name: 'Andhra Pradesh', cat: 1 },
  '38': { name: 'Ladakh', cat: 2 },
};

/** 4th character of a PAN tells the entity type. */
export const PAN_ENTITY = {
  P: 'Individual / Proprietor',
  C: 'Company',
  H: 'HUF',
  F: 'Partnership Firm / LLP',
  A: 'AOP',
  B: 'BOI',
  T: 'Trust',
  L: 'Local Authority',
  J: 'Artificial Juridical Person',
  G: 'Government',
};

export const GST_SCHEMES = ['Regular – Monthly', 'QRMP – Quarterly', 'Composition', 'Not registered'];
export const ITR_CATEGORIES = [
  'None',
  'Individual (ITR-1/2)',
  'Business / Profession (ITR-3/4)',
  'Audit case (44AB)',
  'Firm / LLP / Company',
  'Trust / Other',
];

export const DOC_CATEGORIES = [
  'Notice',
  'Reply',
  'Order',
  'Appeal',
  'Hearing',
  'Return',
  'Challan',
  'Books & Invoices',
  'Bank Statement',
  'KYC & Registration',
  'Authorisation',
  'Correspondence',
  'Billing',
  'Other',
];

export const MATTER_STATUSES = [
  { key: 'intake', label: 'New' },
  { key: 'docs', label: 'Collecting documents' },
  { key: 'drafting', label: 'Drafting' },
  { key: 'filed', label: 'Filed / Submitted' },
  { key: 'hearing', label: 'Hearing stage' },
  { key: 'order', label: 'Order received' },
  { key: 'closed', label: 'Closed' },
];

const B36 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function validatePan(pan) {
  return /^[A-Z]{5}[0-9]{4}[A-Z]$/.test((pan || '').toUpperCase());
}

/** GSTIN: 15 chars, state(2) + PAN(10) + entity(1) + 'Z' + checksum(1). */
export function gstinChecksum(first14) {
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const v = B36.indexOf(first14[i]);
    if (v < 0) return null;
    const p = v * (i % 2 === 0 ? 1 : 2);
    sum += Math.floor(p / 36) + (p % 36);
  }
  return B36[(36 - (sum % 36)) % 36];
}

/** Returns { valid, reason?, pan?, stateCode?, state?, entity? } */
/** @returns {{valid:boolean, reason:string, pan?:string, stateCode?:string, state?:string, entity?:string}} */
export function analyseGstin(input) {
  const g = (input || '').toUpperCase().trim();
  if (!g) return { valid: false, reason: 'empty' };
  if (g.length !== 15) return { valid: false, reason: 'GSTIN must be 15 characters' };
  if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(g)) {
    return { valid: false, reason: 'Format is invalid' };
  }
  const stateCode = g.slice(0, 2);
  const pan = g.slice(2, 12);
  const out = {
    pan,
    stateCode,
    state: GST_STATES[stateCode]?.name,
    entity: PAN_ENTITY[pan[3]],
  };
  if (!out.state) return { valid: false, reason: 'Unknown state code', ...out };
  if (gstinChecksum(g.slice(0, 14)) !== g[14]) {
    return { valid: false, reason: 'Checksum digit does not match', ...out };
  }
  return { valid: true, ...out };
}

export function guessEntityType(pan) {
  const c = (pan || '').toUpperCase()[3];
  return PAN_ENTITY[c] || '';
}

/** Best-effort document category from a file name. */
export function guessCategory(name) {
  const n = (name || '').toLowerCase().replace(/[_.]+/g, ' ');
  /** @type {Array<[string, RegExp]>} */
  const rules = [
    ['Authorisation', /vakalat|authori[sz]ation|power of attorney|\bpoa\b|mandate/],
    ['Reply', /\breply\b|response|submission|rebuttal|drc[\s-]?06|asmt[\s-]?11|written/],
    ['Appeal', /appeal|apl[\s-]?0?[1-9]|form[\s-]?3[56]\b|itat|grounds of/],
    ['Order', /\border\b|drc[\s-]?07|judg(e)?ment|assessment order|apl[\s-]?04/],
    ['Hearing', /hearing|cause ?list|adjourn|\bpph\b/],
    ['Notice', /\bscn\b|show ?cause|drc[\s-]?01|asmt[\s-]?10|notice|143\s?\(?[12]\)?|142\s?\(?1\)?|148a?|intimation|reg[\s-]?17|summons|demand/],
    ['Challan', /challan|pmt[\s-]?0?[0-9]|\bcin\b|\butr\b|payment|receipt|dc[\s-]?0?3/],
    ['Return', /gstr|\bitr\b|acknowledg|\barn\b|26as|\bais\b|form[\s-]?16|return|cmp[\s-]?08|\btds\b/],
    ['Bank Statement', /bank|passbook|statement/],
    ['Books & Invoices', /invoice|ledger|purchase|sales|register|balance ?sheet|trial|p ?& ?l|profit|books|e-?way|2b|stock|tally/],
    ['KYC & Registration', /\bpan\b|aadhaar|aadhar|kyc|certificate|registration|reg[\s-]?06|incorporation|moa|aoa|partnership deed|llp agreement|udyam/],
    ['Billing', /\bfee\b|bill|\binv[\s-]/],
    ['Correspondence', /email|e-mail|letter|correspondence|mail/],
  ];
  for (const [cat, re] of rules) if (re.test(n)) return cat;
  return 'Other';
}

/** Financial year label like "2025-26" for an ISO date (Apr–Mar). */
export function fyOf(iso) {
  const [y, m] = (iso || '').split('-').map(Number);
  if (!y || !m) return '';
  const start = m >= 4 ? y : y - 1;
  return `${start}-${String(start + 1).slice(2)}`;
}

/** Guess an FY label from a file name such as "GSTR-3B 2024-25.pdf" or "AY2025-26". */
export function guessFy(name, fallbackIso) {
  const m = /(20\d\d)\s*[-_/ ]\s*(\d\d)(?!\d)/.exec(name || '');
  if (m && Number(m[2]) === (Number(m[1]) + 1) % 100) return `${m[1]}-${m[2]}`;
  return fallbackIso ? fyOf(fallbackIso) : '';
}

export function todayIso(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Whole days from today (local) to an ISO date. Negative when past. */
export function daysUntil(iso, from = new Date()) {
  if (!iso) return null;
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  const a = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const b = Date.UTC(y, m - 1, d);
  return Math.round((b - a) / 86400000);
}

export function addDays(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

/** Add calendar months, clamping to the last day of the target month. */
export function addMonths(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  const total = y * 12 + (m - 1) + n;
  const ny = Math.floor(total / 12);
  const nm = total % 12;
  const last = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
  const dt = new Date(Date.UTC(ny, nm, Math.min(d, last)));
  return dt.toISOString().slice(0, 10);
}

export function endOfMonth(iso) {
  const [y, m] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
}
