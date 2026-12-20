import { describe, it, expect } from 'vitest';
// @ts-ignore — plain JS modules shared with the server
import { analyseGstin, gstinChecksum, guessCategory, guessFy, fyOf, addMonths, addDays, daysUntil } from '../../shared/rules.js';
// @ts-ignore
import { computeLimitation } from '../../shared/limitation.js';
// @ts-ignore
import { dueInMonth } from '../../shared/compliance.js';

describe('GSTIN', () => {
  it('accepts the well-known sample GSTIN', () => {
    expect(analyseGstin('27AAPFU0939F1ZV').valid).toBe(true);
  });
  it('derives PAN, state and entity', () => {
    const a = analyseGstin('27AAPFU0939F1ZV');
    expect(a.pan).toBe('AAPFU0939F');
    expect(a.state).toBe('Maharashtra');
  });
  it('rejects a wrong checksum and bad length', () => {
    expect(analyseGstin('27AAPFU0939F1ZW').valid).toBe(false);
    expect(analyseGstin('27AAPFU0939').valid).toBe(false);
  });
  it('checksum helper is consistent', () => {
    expect(gstinChecksum('27AAPFU0939F1Z')).toBe('V');
  });
});

describe('document guessing', () => {
  it.each([
    ['SCN DRC-01 FY 2021-22.pdf', 'Notice'],
    ['Reply to SCN.docx', 'Reply'],
    ['Order in Original.pdf', 'Order'],
    ['GSTR-3B Aug 2023.pdf', 'Return'],
    ['HDFC bank statement.pdf', 'Bank Statement'],
    ['Vakalatnama signed.pdf', 'Authorisation'],
    ['random.bin', 'Other'],
  ])('%s → %s', (name, cat) => expect(guessCategory(name)).toBe(cat));
  it('finds a financial year in a file name', () => {
    expect(guessFy('Form 16 2023-24.pdf', '2026-01-01')).toBe('2023-24');
    expect(guessFy('misc.pdf', '2026-01-01')).toBe('2025-26');
  });
});

describe('dates', () => {
  it('fyOf rolls over in April', () => {
    expect(fyOf('2026-03-31')).toBe('2025-26');
    expect(fyOf('2026-04-01')).toBe('2026-27');
  });
  it('addMonths clamps to month end', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2024-11-30', 3)).toBe('2025-02-28');
  });
  it('addDays / daysUntil', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(daysUntil('2026-12-25', new Date(2026, 11, 20))).toBe(5);
  });
});

describe('limitation', () => {
  it('GST first appeal: 3 months, condonable by 1 more', () => {
    const r = computeLimitation('gst_first_appeal', '2026-01-31');
    expect(r.due).toBe('2026-04-30');
    expect(r.condonableUntil).toBe('2026-05-30');
  });
  it('CIT(A): 30 days', () => expect(computeLimitation('it_cita', '2026-03-01').due).toBe('2026-03-31'));
  it('Sec 154: six months from end of month', () => expect(computeLimitation('it_rectify154', '2026-03-10').due).toBe('2026-09-30'));
});

describe('compliance calendar', () => {
  const regular = { gst_scheme: 'Regular – Monthly', state_code: '27', itr_category: 'None' };
  it('monthly filer has GSTR-1 on the 11th and 3B on the 20th', () => {
    const items = dueInMonth(regular, 2026, 12);
    expect(items.find((i: any) => i.type === 'GSTR-1').due).toBe('2026-12-11');
    expect(items.find((i: any) => i.type === 'GSTR-3B').period).toBe('2026-11');
    expect(items.some((i: any) => i.type === 'GSTR-9')).toBe(true);
  });
  it('QRMP 3B date depends on state category', () => {
    const mh = dueInMonth({ gst_scheme: 'QRMP – Quarterly', state_code: '27' }, 2026, 10).find((i: any) => i.type === 'GSTR-3B (Qtr)');
    const up = dueInMonth({ gst_scheme: 'QRMP – Quarterly', state_code: '09' }, 2026, 10).find((i: any) => i.type === 'GSTR-3B (Qtr)');
    expect(mh.due).toBe('2026-10-22');
    expect(up.due).toBe('2026-10-24');
    expect(mh.period).toBe('2026-27 Q2');
  });
  it('audit cases file ITR on 31 Oct and the audit report on 30 Sep', () => {
    const c = { gst_scheme: 'Not registered', itr_category: 'Audit case (44AB)' };
    expect(dueInMonth(c, 2026, 9).some((i: any) => i.type === 'Tax Audit Report')).toBe(true);
    expect(dueInMonth(c, 2026, 10).find((i: any) => i.type === 'ITR').due).toBe('2026-10-31');
    expect(dueInMonth(c, 2026, 7).length).toBe(0);
  });
});
