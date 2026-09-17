export type GSTScheme = 'Regular-Monthly' | 'QRMP-Quarterly' | 'Composition' | 'Non-GST';

export type ITRCategory = 
  | 'ITR-1/2 (Salaried)'
  | 'ITR-3/4 (Non-Audit)'
  | 'ITR-Audit (44AB)'
  | 'ITR-6 (Company)'
  | 'ITR-5 (Firm/LLP)'
  | 'ITR-7 (Trust)';

export type BillingStatus = 'paid' | 'pending' | 'overdue' | 'pro-bono';

export type FilingStage = 'pending' | 'received' | 'draft' | 'paid' | 'filed';

export interface DocumentItem {
  id: string;
  name: string;
  received: boolean;
  receivedDate?: string;
  notes?: string;
}

export interface MonthFilingRecord {
  stage: FilingStage;
  arn?: string;
  filedDate?: string;
  taxPaid?: number;
  notes?: string;
}

export interface PeriodFilingHistory {
  gstr1?: MonthFilingRecord;
  gstr3b?: MonthFilingRecord;
  cmp08?: MonthFilingRecord;
  itr?: MonthFilingRecord;
}

export interface FeeInvoice {
  id: string;
  invoiceNo: string;
  date: string;
  clientId: string;
  clientName: string;
  period: string;
  services: { desc: string; amount: number }[];
  totalAmount: number;
  status: 'paid' | 'unpaid';
  paidDate?: string;
  paymentMode?: string;
}

export interface Client {
  id: string;
  name: string;
  tradeName?: string;
  gstin?: string;
  pan: string;
  stateCode?: string;
  gstScheme: GSTScheme;
  itrCategory: ITRCategory;
  contactPerson?: string;
  phone: string;
  email?: string;
  feeAmount?: number;
  paymentStatus: BillingStatus;
  portalUserId?: string;
  notes?: string;
  documents: DocumentItem[];
  filingHistory: Record<string, PeriodFilingHistory>;
  createdAt: string;
  updatedAt: string;
}

export interface StatutoryDueDate {
  type: string;
  date: string;
  desc: string;
  days: number;
  status: 'overdue' | 'due-soon' | 'warning' | 'ok';
}

export interface OfficeSettings {
  officeName: string;
  practitionerName: string;
  designation: string;
  memNumber?: string;
  address: string;
  phone: string;
  email: string;
  upiId?: string;
  theme: 'light' | 'dark';
}
