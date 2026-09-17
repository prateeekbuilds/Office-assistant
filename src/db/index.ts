import Dexie, { type Table } from 'dexie';
import { Client, FeeInvoice, OfficeSettings } from '../types';

export class BahiKhataDatabase extends Dexie {
  clients!: Table<Client, string>;
  invoices!: Table<FeeInvoice, string>;
  settings!: Table<OfficeSettings, string>;

  constructor() {
    super('BahiKhataGSTDB');
    this.version(1).stores({
      clients: 'id, name, gstin, pan, gstScheme, itrCategory, paymentStatus, stateCode',
      invoices: 'id, invoiceNo, clientId, date, status',
      settings: 'id'
    });
  }
}

export const db = new BahiKhataDatabase();

export const INITIAL_OFFICE_SETTINGS: OfficeSettings = {
  officeName: 'TAX CONSULTANCY & ASSOCIATES',
  practitionerName: 'Tax Practitioner / CA',
  designation: 'Chartered Accountant / Tax Advocate',
  memNumber: 'M.No. 123456',
  address: 'Commercial Complex, M.G. Road, Pune, Maharashtra - 411001',
  phone: '9820012345',
  email: 'office.taxconsultant@gmail.com',
  upiId: 'taxoffice@upi',
  theme: 'light'
};

export const SAMPLE_CLIENTS: Client[] = [
  {
    id: "cl_ramesh",
    name: "Rameshwaram Industrial Traders LLP",
    tradeName: "Rameshwaram Metals",
    gstin: "27AAACR1234F1Z5",
    pan: "AAACR1234F",
    stateCode: "27",
    gstScheme: "Regular-Monthly",
    itrCategory: "ITR-5 (Firm/LLP)",
    contactPerson: "Ramesh Kumar Sharma",
    phone: "9820012345",
    email: "rameshwaram.metals@gmail.com",
    feeAmount: 3500,
    paymentStatus: "paid",
    portalUserId: "ramesh_metals_gst",
    notes: "LUT valid for FY 2025-26. Regular inter-state supply to Gujarat. SEZ supplies in Kandla.",
    documents: [
      { id: "d1", name: "Sales Register & B2B/B2C Tax Invoices", received: true },
      { id: "d2", name: "Purchase Register & Raw Material Bills", received: true },
      { id: "d3", name: "GSTR-2B ITC Statement Download & Books Tally", received: true },
      { id: "d4", name: "Bank Statements with Narration / UPI Tally", received: false },
      { id: "d5", name: "Credit & Debit Notes (Sales & Purchase)", received: false }
    ],
    filingHistory: {
      "2026-03": {
        gstr1: { stage: "filed", arn: "AA2703260012948", filedDate: "2026-04-10", taxPaid: 0 },
        gstr3b: { stage: "draft", arn: "", filedDate: "", taxPaid: 45200 }
      },
      "2026-02": {
        gstr1: { stage: "filed", arn: "AA2702260098124", filedDate: "2026-03-09", taxPaid: 0 },
        gstr3b: { stage: "filed", arn: "AA2702260114582", filedDate: "2026-03-19", taxPaid: 52100 }
      }
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "cl_sharma_tex",
    name: "Sharma Textiles & Fabrics",
    tradeName: "Sharma Silks",
    gstin: "24AAYPS5678Q1Z2",
    pan: "AAYPS5678Q",
    stateCode: "24",
    gstScheme: "QRMP-Quarterly",
    itrCategory: "ITR-3/4 (Non-Audit)",
    contactPerson: "Pradeep Sharma",
    phone: "9898011223",
    email: "sharmasilks.surat@yahoo.com",
    feeAmount: 2000,
    paymentStatus: "pending",
    portalUserId: "sharma_silks24",
    notes: "QRMP Category 1 (Gujarat). GSTR-3B due on 22nd after quarter end.",
    documents: [
      { id: "d1", name: "Quarterly Sales Invoices (Month 1, 2 & 3)", received: true },
      { id: "d2", name: "Monthly B2B Invoices for IFF Upload", received: true },
      { id: "d3", name: "Purchase Invoices & GSTR-2B Statement", received: false },
      { id: "d4", name: "PMT-06 Monthly Challan Payment Receipts", received: false }
    ],
    filingHistory: {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "cl_agarwal_sweets",
    name: "Agarwal Sweets & Namkeen",
    tradeName: "Agarwal Bikaneri",
    gstin: "08ABKPA9876C1ZK",
    pan: "ABKPA9876C",
    stateCode: "08",
    gstScheme: "Composition",
    itrCategory: "ITR-3/4 (Non-Audit)",
    contactPerson: "Gopal Agarwal",
    phone: "9414019283",
    email: "gopal.agarwal.jpr@gmail.com",
    feeAmount: 1500,
    paymentStatus: "paid",
    portalUserId: "agarwal_bikaner_08",
    notes: "Composition 1% tax on turnover. File CMP-08 quarterly on 18th.",
    documents: [
      { id: "d1", name: "Quarterly Turnover Sales Summary", received: true },
      { id: "d2", name: "Inward Supplies Subject to Reverse Charge (RCM)", received: true },
      { id: "d3", name: "Bank Statement for Current Quarter", received: true },
      { id: "d4", name: "CMP-08 Challan Payment Acknowledgement", received: true }
    ],
    filingHistory: {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "cl_dr_priya",
    name: "Dr. Priya V. Sharma Clinic",
    tradeName: "Apex Dental Care",
    gstin: "",
    pan: "AKZPS4567M",
    stateCode: "07",
    gstScheme: "Non-GST",
    itrCategory: "ITR-3/4 (Non-Audit)",
    contactPerson: "Dr. Priya Sharma",
    phone: "9811099887",
    email: "drpriyasharma@gmail.com",
    feeAmount: 4000,
    paymentStatus: "pending",
    portalUserId: "priya_tax_delhi",
    notes: "Presumptive taxation under Sec 44ADA (50% gross receipts for medical professionals).",
    documents: [
      { id: "d1", name: "Bank Statements for all current & savings accounts", received: true },
      { id: "d2", name: "Form 26AS / AIS / TIS for TDS Reconciliation", received: true },
      { id: "d3", name: "Depreciation Schedule on Fixed Assets", received: false },
      { id: "d4", name: "Chapter VI-A Deductions Proof (80C, 80D Mediclaim, 80G)", received: false }
    ],
    filingHistory: {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "cl_royal_tech",
    name: "Royal Infotech Solutions Pvt Ltd",
    tradeName: "Royal Cloud",
    gstin: "29AABCR9988K1ZT",
    pan: "AABCR9988K",
    stateCode: "29",
    gstScheme: "Regular-Monthly",
    itrCategory: "ITR-Audit (44AB)",
    contactPerson: "Anand Murthy",
    phone: "9845011992",
    email: "anand@royaltech.in",
    feeAmount: 7500,
    paymentStatus: "pending",
    portalUserId: "royaltech_gst29",
    notes: "Tax Audit case under Sec 44AB (turnover > 10 Cr). Software export under LUT with FIRC certificates.",
    documents: [
      { id: "d1", name: "Sales Register & B2B/B2C Tax Invoices", received: true },
      { id: "d2", name: "Purchase Register & Raw Material Bills", received: true },
      { id: "d3", name: "Bank Statements with Narration / UPI Tally", received: true },
      { id: "d4", name: "FIRC / BRC Foreign Inward Remittance Certificates", received: true },
      { id: "d5", name: "Form 26AS & 27EQ Tax Credit Reconciliation", received: false }
    ],
    filingHistory: {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

export async function initializeDatabase() {
  const count = await db.clients.count();
  if (count === 0) {
    await db.clients.bulkAdd(SAMPLE_CLIENTS);
  }
}
