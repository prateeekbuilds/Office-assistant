import { daysUntil } from '../../shared/rules.js';

export const inr = (n?: number | null) =>
  '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });

/** ₹18.4L / ₹2.3Cr style for tight spaces. */
export function inrShort(n?: number | null) {
  const v = Number(n || 0);
  const a = Math.abs(v);
  const sign = v < 0 ? '-' : '';
  if (a >= 1e7) return `${sign}₹${(a / 1e7).toFixed(a >= 1e8 ? 1 : 2).replace(/\.?0+$/, '')}Cr`;
  if (a >= 1e5) return `${sign}₹${(a / 1e5).toFixed(2).replace(/\.?0+$/, '')}L`;
  if (a >= 1e3) return `${sign}₹${(a / 1e3).toFixed(1).replace(/\.0$/, '')}K`;
  return `${sign}₹${a}`;
}

const parse = (iso: string) => { const [y, m, d] = iso.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };

export function fmtDate(iso?: string | null, withYear = true) {
  if (!iso) return '—';
  return parse(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}) });
}
export function fmtDay(iso: string) {
  return parse(iso).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}
export function fmtTime(t?: string | null) {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  const ap = h >= 12 ? 'pm' : 'am';
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${ap}`;
}
export function fmtDateTime(sql?: string | null) {
  if (!sql) return '';
  const d = new Date(sql.replace(' ', 'T') + (sql.includes('T') ? '' : 'Z'));
  return d.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}
export function ago(sql?: string | null) {
  if (!sql) return '';
  const d = new Date(sql.replace(' ', 'T') + (sql.includes('T') ? '' : 'Z')).getTime();
  const mins = Math.round((Date.now() - d) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  if (mins < 1440) return `${Math.round(mins / 60)}h ago`;
  const days = Math.round(mins / 1440);
  return days < 30 ? `${days}d ago` : fmtDate(sql.slice(0, 10));
}

export function dueLabel(iso?: string | null): { text: string; tone: 'bad' | 'warn' | 'info' | 'ok' | 'muted'; days: number | null } {
  if (!iso) return { text: 'No date', tone: 'muted', days: null };
  const n = daysUntil(iso) as number;
  if (n < 0) return { text: `${-n}d overdue`, tone: 'bad', days: n };
  if (n === 0) return { text: 'Today', tone: 'bad', days: n };
  if (n === 1) return { text: 'Tomorrow', tone: 'warn', days: n };
  if (n <= 7) return { text: `in ${n} days`, tone: 'warn', days: n };
  if (n <= 30) return { text: `in ${n} days`, tone: 'info', days: n };
  return { text: fmtDate(iso, n > 300), tone: 'muted', days: n };
}

export const fileSize = (b: number) => (b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toFixed(0)} KB` : `${(b / 1048576).toFixed(1)} MB`);

export const initials = (name: string) =>
  name.replace(/\b(m\/s|dr\.?|mr\.?|mrs\.?|ms\.?|shri)\b/gi, '').trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || '').join('') || '?';

export const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };

export function waLink(phone: string | null | undefined, text: string) {
  const digits = (phone || '').replace(/\D/g, '');
  const num = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
}

export function downloadText(filename: string, text: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}
