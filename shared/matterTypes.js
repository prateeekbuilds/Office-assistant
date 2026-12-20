// Matter templates: each type pre-fills the forum, suggested deadline rule and a document checklist.

export const FORUMS = {
  GST: [
    'Proper Officer (State GST)',
    'Proper Officer (Central GST)',
    'Appellate Authority (GST)',
    'GST Appellate Tribunal',
    'DGGI / Anti-Evasion',
    'High Court',
  ],
  'Income Tax': [
    'Assessing Officer (Faceless)',
    'NFAC / JAO',
    'CIT(Appeals) / NFAC',
    'ITAT',
    'PCIT / CIT',
    'CPC Bengaluru',
    'High Court',
  ],
  Other: ['Registrar of Companies', 'MSME / Udyam', 'Other authority'],
};

export const MATTER_TYPES = [
  {
    key: 'gst_scn', category: 'GST', label: 'GST – Show Cause Notice (DRC-01)', rule: 'gst_scn_reply',
    forum: 'Proper Officer (State GST)', priority: 'high',
    checklist: [
      'Copy of SCN with all annexures',
      'Returns filed for the period (GSTR-1 / 3B / 9)',
      'GSTR-2B / 2A and ITC reconciliation',
      'Books of account & ledgers',
      'Purchase / sales invoices and E-way bills',
      'Bank statements for the period',
      'Earlier correspondence / replies',
      'Signed authorisation / Vakalatnama',
    ],
  },
  {
    key: 'gst_asmt10', category: 'GST', label: 'GST – Scrutiny notice (ASMT-10)', rule: 'gst_asmt10',
    forum: 'Proper Officer (State GST)', priority: 'high',
    checklist: [
      'ASMT-10 notice with discrepancy details',
      'GSTR-1 vs 3B vs 2B reconciliation',
      'Explanation workings from client',
      'Supporting invoices / credit notes',
      'Signed authorisation',
    ],
  },
  {
    key: 'gst_order_appeal', category: 'GST', label: 'GST – Appeal against order (APL-01)', rule: 'gst_first_appeal',
    forum: 'Appellate Authority (GST)', priority: 'urgent',
    checklist: [
      'Impugned order (certified/online copy)',
      'Proof of date of communication',
      'Pre-deposit challan (DRC-03 / PMT-06)',
      'Statement of facts & grounds of appeal',
      'Copy of SCN and reply filed',
      'Documents relied on before the officer',
      'Signed authorisation / Vakalatnama',
    ],
  },
  {
    key: 'gst_refund', category: 'GST', label: 'GST – Refund claim (RFD-01)', rule: 'gst_refund',
    forum: 'Proper Officer (State GST)', priority: 'normal',
    checklist: [
      'Statement of invoices / shipping bills',
      'FIRC / BRC (for exports)',
      'LUT copy',
      'ITC and turnover workings (adjusted turnover)',
      'Undertaking & CA certificate (if > ₹2 lakh)',
    ],
  },
  {
    key: 'gst_reg', category: 'GST', label: 'GST – Registration cancel / revoke (REG-17/21)', rule: 'gst_reg_scn',
    forum: 'Proper Officer (State GST)', priority: 'urgent',
    checklist: [
      'REG-17 notice',
      'Pending returns list & filing status',
      'Proof of business place (rent / utility bill)',
      'Authorisation',
    ],
  },
  {
    key: 'gst_audit', category: 'GST', label: 'GST – Audit / Investigation / Summons', rule: '',
    forum: 'DGGI / Anti-Evasion', priority: 'urgent',
    checklist: [
      'Summons / audit intimation (ADT-01)',
      'Books and records requested',
      'Statement draft & preparation notes',
      'Authorisation',
    ],
  },
  {
    key: 'it_143_1', category: 'Income Tax', label: 'IT – Intimation / adjustment (143(1))', rule: 'it_143_1_response',
    forum: 'CPC Bengaluru', priority: 'normal',
    checklist: [
      'Intimation u/s 143(1)',
      'ITR acknowledgement & computation',
      'Form 26AS / AIS reconciliation',
      'Rectification / response draft',
    ],
  },
  {
    key: 'it_scrutiny', category: 'Income Tax', label: 'IT – Scrutiny assessment (143(2) / 142(1))', rule: '',
    forum: 'Assessing Officer (Faceless)', priority: 'high',
    checklist: [
      'Notice 143(2) / 142(1) with questionnaire',
      'Return, computation & financial statements',
      'Bank statements & ledgers',
      'Form 26AS / AIS / TIS',
      'Reply drafts for each query',
      'Signed authorisation',
    ],
  },
  {
    key: 'it_reassess', category: 'Income Tax', label: 'IT – Reassessment (148A / 148)', rule: 'it_148a_reply',
    forum: 'Assessing Officer (Faceless)', priority: 'urgent',
    checklist: [
      '148A(b) notice with information',
      'Original return & assessment records',
      'Objections to reopening (limitation, reason to believe)',
      'Evidence rebutting the allegation',
      'Signed authorisation',
    ],
  },
  {
    key: 'it_penalty', category: 'Income Tax', label: 'IT – Penalty proceedings (270A / 271)', rule: '',
    forum: 'Assessing Officer (Faceless)', priority: 'high',
    checklist: [
      'Penalty show-cause notice',
      'Assessment order',
      'Reply on merits & satisfaction recorded',
      'Authorisation',
    ],
  },
  {
    key: 'it_cita', category: 'Income Tax', label: 'IT – Appeal to CIT(A) (Form 35)', rule: 'it_cita',
    forum: 'CIT(Appeals) / NFAC', priority: 'urgent',
    checklist: [
      'Assessment / demand order',
      'Proof of service / date of receipt',
      'Form 35 with grounds & statement of facts',
      'Proof of payment of fee & tax (if required)',
      'Additional evidence (Rule 46A) if any',
      'Authorisation',
    ],
  },
  {
    key: 'it_itat', category: 'Income Tax', label: 'IT – Appeal to ITAT (Form 36)', rule: 'it_itat',
    forum: 'ITAT', priority: 'urgent',
    checklist: [
      'CIT(A) order',
      'Form 36 with grounds',
      'Grounds, paper book index & paper book',
      'ITAT fee challan',
      'Authorisation',
    ],
  },
  {
    key: 'it_stay', category: 'Income Tax', label: 'IT – Demand / stay application', rule: '',
    forum: 'Assessing Officer (Faceless)', priority: 'high',
    checklist: ['Notice of demand', 'Stay application with grounds', 'Proof of 20% payment (if applicable)', 'Authorisation'],
  },
  {
    key: 'advisory', category: 'Other', label: 'Advisory / Opinion', rule: '',
    forum: '', priority: 'normal',
    checklist: ['Brief facts from client', 'Relevant documents', 'Draft opinion'],
  },
  {
    key: 'other', category: 'Other', label: 'Other matter', rule: '',
    forum: '', priority: 'normal', checklist: [],
  },
];

export function getMatterType(key) {
  return MATTER_TYPES.find((t) => t.key === key);
}

/** Pretty period label for fee notes etc. */
export const PRIORITIES = ['low', 'normal', 'high', 'urgent'];
export const EXPENSE_KINDS = ['Court / filing fee', 'Pre-deposit', 'Travel', 'Stamp / notary', 'Courier / misc.', 'Other'];
export const HEARING_MODES = ['Physical', 'Video conference', 'Faceless / Online'];
