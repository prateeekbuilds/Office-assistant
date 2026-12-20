export interface User { id: number; username: string; name: string }

export interface Client {
  id: number; name: string; trade_name?: string | null; entity_type?: string | null;
  pan?: string | null; gstin?: string | null; state_code?: string | null;
  gst_scheme: string; itr_category: string;
  contact_person?: string | null; phone?: string | null; email?: string | null; address?: string | null;
  portal_user?: string | null; retainer?: number | null; status: 'active' | 'archived'; notes?: string | null;
  open_matters?: number; total_matters?: number; doc_count?: number; outstanding?: number; next_due?: string | null;
  created_at?: string;
}

export interface Matter {
  id: number; ref_no: string; client_id: number; client_name?: string; title: string;
  category: 'GST' | 'Income Tax' | 'Other'; matter_type?: string | null; forum?: string | null;
  proceeding_no?: string | null; din?: string | null; period?: string | null;
  notice_date?: string | null; due_date?: string | null;
  status: string; priority: string;
  tax_amount: number; interest_amount: number; penalty_amount: number; pre_deposit: number;
  description?: string | null; outcome?: string | null; closed_at?: string | null;
  next_hearing?: string | null; checklist_total?: number; checklist_done?: number; doc_count?: number;
  created_at?: string; updated_at?: string;
}

export interface MatterEvent { id: number; matter_id: number; kind: string; title: string; body?: string | null; event_date?: string | null; created_at: string }
export interface ChecklistItem { id: number; matter_id: number; label: string; received: number; document_id?: number | null; sort: number }
export interface Task {
  id: number; matter_id?: number | null; client_id?: number | null; title: string; due_date?: string | null;
  priority: string; done: number; done_at?: string | null; ref_no?: string | null; matter_title?: string | null; client_name?: string | null;
}
export interface Hearing {
  id: number; matter_id: number; hearing_date: string; hearing_time?: string | null; forum?: string | null; officer?: string | null;
  mode?: string | null; purpose?: string | null; status: 'scheduled' | 'held' | 'adjourned' | 'cancelled';
  outcome?: string | null; next_date?: string | null;
  matter_title?: string; ref_no?: string; client_id?: number; client_name?: string; category?: string;
}
export interface Doc {
  id: number; client_id: number; matter_id?: number | null; name: string; original_name?: string; mime?: string | null; size: number;
  category: string; fy?: string | null; tags?: string | null; notes?: string | null; uploaded_at: string; deleted_at?: string | null;
  client_name?: string; matter_ref?: string | null; matter_title?: string | null; duplicate_of?: number | null;
}
export interface Expense { id: number; client_id: number; matter_id?: number | null; expense_date: string; kind?: string | null; description?: string | null; amount: number; billable: number; client_name?: string; ref_no?: string | null }
export interface InvoiceItem { desc: string; amount: number }
export interface Payment { id: number; invoice_id: number; amount: number; paid_date: string; mode?: string | null; reference?: string | null }
export interface Invoice {
  id: number; number: string; client_id: number; client_name?: string; matter_id?: number | null; matter_ref?: string | null; matter_title?: string | null;
  issue_date: string; due_date?: string | null; items: InvoiceItem[]; tax_rate: number; subtotal: number; tax_amount: number; total: number;
  notes?: string | null; status: string; paid: number; balance: number; state: 'draft' | 'sent' | 'partial' | 'paid' | 'overdue' | 'cancelled';
  client?: Client; payments?: Payment[];
}
export interface Filing { id: number; client_id: number; return_type: string; period: string; due_date?: string | null; status: string; arn?: string | null; filed_date?: string | null; tax_paid?: number | null; notes?: string | null }

export interface Office {
  officeName: string; advocateName: string; enrolmentNo: string; address: string; phone: string; email: string; gstin: string;
  bankDetails: string; upiId: string; invoicePrefix: string; defaultTaxRate: number; invoiceNote: string;
}

export interface MatterDetail extends Matter {
  client: Client; events: MatterEvent[]; hearings: Hearing[]; tasks: Task[]; checklist: ChecklistItem[];
  documents: Doc[]; expenses: Expense[]; invoices: Invoice[];
}

export interface Dashboard {
  today: string;
  counts: { open_matters: number; active_clients: number; hearings_week: number; critical: number; outstanding: number; collected_month: number; documents: number };
  hearings: Hearing[];
  deadlines: { id: number; ref_no: string; title: string; due_date: string; priority: string; status: string; category: string; client_name: string }[];
  tasks: Task[];
  pipeline: { status: string; n: number }[];
  compliance: { client_id: number; client_name: string; type: string; period: string; due: string; label: string; group: string; status: string }[];
  recent_documents: { id: number; name: string; category: string; size: number; uploaded_at: string; client_id: number; client_name: string }[];
  activity: { id: number; at: string; action: string; entity: string; summary: string }[];
  fees: { month: string; billed: number; collected: number }[];
}
