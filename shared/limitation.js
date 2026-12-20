// Limitation / response-period rules for GST and Income Tax proceedings.
// These are *planning aids* — always verify against the notice/order and the law in force.
// (Income-tax references are to the 1961 Act; the Income-tax Act, 2025 carries corresponding provisions
//  for tax years starting 1 April 2026.)

import { addDays, addMonths, endOfMonth } from './rules.js';

/**
 * unit: 'days' | 'months' | 'eom+months' (end of the month of the event, then + months)
 * condone: extra period the authority MAY allow on sufficient cause (null when no fixed outer limit).
 */
export const LIMITATION_RULES = [
  // ---------- GST ----------
  {
    id: 'gst_scn_reply', category: 'GST', label: 'Reply to Show Cause Notice (DRC-01)',
    from: 'Date of notice', unit: 'days', n: 30, condone: null,
    ref: 'Sec 73 / 74 / 74A CGST Act',
    note: 'Usually 30 days as stated in the notice. Paying tax + interest within 30 days can close proceedings (Sec 73(8)/74(8)).',
  },
  {
    id: 'gst_asmt10', category: 'GST', label: 'Reply to scrutiny notice (ASMT-10)',
    from: 'Date of notice', unit: 'days', n: 30, condone: null,
    ref: 'Rule 99(2) CGST Rules', note: 'Reply in ASMT-11 within 30 days, extendable by the officer.',
  },
  {
    id: 'gst_reg_scn', category: 'GST', label: 'Reply to registration cancellation SCN (REG-17)',
    from: 'Date of notice', unit: 'days', n: 7, condone: null,
    ref: 'Rule 22(2) CGST Rules', note: 'Seven working days — the calendar date shown is an outer estimate.',
  },
  {
    id: 'gst_first_appeal', category: 'GST', label: 'First appeal to Appellate Authority (APL-01)',
    from: 'Date of communication of order', unit: 'months', n: 3,
    condone: { unit: 'months', n: 1 },
    ref: 'Sec 107(1), (4) CGST Act',
    note: 'Pre-deposit: admitted tax + 10% of disputed tax (capped at ₹25 cr each for CGST and SGST).',
  },
  {
    id: 'gst_tribunal', category: 'GST', label: 'Appeal to GST Appellate Tribunal (APL-05)',
    from: 'Date of communication of order', unit: 'months', n: 3,
    condone: { unit: 'months', n: 3 },
    ref: 'Sec 112 CGST Act', note: 'Pre-deposit: 20% of remaining disputed tax (capped at ₹50 cr each), over and above what was paid earlier.',
  },
  {
    id: 'gst_74a_order', category: 'GST', label: 'Officer’s time-limit to pass order (Sec 74A, non-fraud)',
    from: 'Date of SCN', unit: 'months', n: 12, condone: null,
    ref: 'Sec 74A(10) CGST Act', note: 'For FY 2024-25 onwards. 18 months for fraud / suppression cases. Earlier years: Sec 73(10)/74(10).',
  },
  {
    id: 'gst_refund', category: 'GST', label: 'Refund application (RFD-01)',
    from: '“Relevant date” (e.g. end of FY / date of payment)', unit: 'months', n: 24, condone: null,
    ref: 'Sec 54(1) CGST Act', note: 'Two years from the relevant date; relevant date differs by type of refund.',
  },
  {
    id: 'gst_rectify', category: 'GST', label: 'Rectification of order (Sec 161)',
    from: 'Date of order', unit: 'months', n: 6, condone: null,
    ref: 'Sec 161 CGST Act', note: 'Apparent error on the face of the record.',
  },
  // ---------- Income Tax ----------
  {
    id: 'it_143_1_response', category: 'Income Tax', label: 'Response to intimation proposing adjustment (143(1)(a))',
    from: 'Date of intimation', unit: 'days', n: 30, condone: null,
    ref: 'Sec 143(1)(a) proviso', note: 'Opportunity of being heard must be given; respond within 30 days.',
  },
  {
    id: 'it_148a_reply', category: 'Income Tax', label: 'Reply to notice under Sec 148A(b)',
    from: 'Date of notice', unit: 'days', n: 7, condone: null,
    ref: 'Sec 148A(b)', note: 'Time allowed is as specified in the notice (not less than 7 and not more than 30 days).',
  },
  {
    id: 'it_cita', category: 'Income Tax', label: 'Appeal to CIT(Appeals) (Form 35)',
    from: 'Service of notice of demand / date of order', unit: 'days', n: 30, condone: null,
    ref: 'Sec 249(2) IT Act 1961', note: 'Delay can be condoned on sufficient cause; there is no fixed outer limit.',
  },
  {
    id: 'it_itat', category: 'Income Tax', label: 'Appeal to ITAT (Form 36)',
    from: 'Date order of CIT(A) is communicated', unit: 'days', n: 60, condone: null,
    ref: 'Sec 253(3) IT Act 1961', note: 'Memorandum of cross-objections: 30 days from receipt of notice of appeal.',
  },
  {
    id: 'it_rectify154', category: 'Income Tax', label: 'Rectification of order (Sec 154)',
    from: 'End of the month in which the order was passed', unit: 'eom+months', n: 6, condone: null,
    ref: 'Sec 154(7) IT Act 1961', note: 'Six months from the end of the month of the order.',
  },
  {
    id: 'it_revision264', category: 'Income Tax', label: 'Revision petition to PCIT/CIT (Form 29)',
    from: 'Date of communication of order', unit: 'months', n: 12, condone: null,
    ref: 'Sec 264(3) IT Act 1961', note: 'Within one year; the Commissioner may admit a late petition on sufficient cause.',
  },
  {
    id: 'it_hc260a', category: 'Income Tax', label: 'Appeal to High Court (Sec 260A)',
    from: 'Date of receipt of ITAT order', unit: 'days', n: 120, condone: null,
    ref: 'Sec 260A(2) IT Act 1961', note: 'Substantial question of law required.',
  },
];

export function getRule(id) {
  return LIMITATION_RULES.find((r) => r.id === id);
}

function shift(iso, unit, n) {
  if (unit === 'days') return addDays(iso, n);
  if (unit === 'months') return addMonths(iso, n);
  if (unit === 'eom+months') return addMonths(endOfMonth(iso), n);
  return iso;
}

/** Compute the last date to act for a rule, given the trigger date (ISO). */
export function computeLimitation(ruleId, fromIso) {
  const rule = getRule(ruleId);
  if (!rule || !fromIso) return null;
  const due = shift(fromIso, rule.unit, rule.n);
  const condonableUntil = rule.condone ? shift(due, rule.condone.unit, rule.condone.n) : null;
  return { rule, due, condonableUntil };
}
