import { Client, StatutoryDueDate } from '../types';

export interface StateInfo {
  name: string;
  cat: 1 | 2; // Category 1 (22nd) or Category 2 (24th) for QRMP GSTR-3B
}

export const GST_STATES: Record<string, StateInfo> = {
  "01": { name: "Jammu & Kashmir", cat: 2 },
  "02": { name: "Himachal Pradesh", cat: 2 },
  "03": { name: "Punjab", cat: 2 },
  "04": { name: "Chandigarh", cat: 2 },
  "05": { name: "Uttarakhand", cat: 2 },
  "06": { name: "Haryana", cat: 2 },
  "07": { name: "Delhi", cat: 2 },
  "08": { name: "Rajasthan", cat: 2 },
  "09": { name: "Uttar Pradesh", cat: 2 },
  "10": { name: "Bihar", cat: 2 },
  "11": { name: "Sikkim", cat: 2 },
  "12": { name: "Arunachal Pradesh", cat: 2 },
  "13": { name: "Nagaland", cat: 2 },
  "14": { name: "Manipur", cat: 2 },
  "15": { name: "Mizoram", cat: 2 },
  "16": { name: "Tripura", cat: 2 },
  "17": { name: "Meghalaya", cat: 2 },
  "18": { name: "Assam", cat: 2 },
  "19": { name: "West Bengal", cat: 2 },
  "20": { name: "Jharkhand", cat: 2 },
  "21": { name: "Odisha", cat: 2 },
  "22": { name: "Chhattisgarh", cat: 1 },
  "23": { name: "Madhya Pradesh", cat: 1 },
  "24": { name: "Gujarat", cat: 1 },
  "26": { name: "Dadra & Nagar Haveli and Daman & Diu", cat: 1 },
  "27": { name: "Maharashtra", cat: 1 },
  "29": { name: "Karnataka", cat: 1 },
  "30": { name: "Goa", cat: 1 },
  "31": { name: "Lakshadweep", cat: 1 },
  "32": { name: "Kerala", cat: 1 },
  "33": { name: "Tamil Nadu", cat: 1 },
  "34": { name: "Puducherry", cat: 1 },
  "35": { name: "Andaman & Nicobar Islands", cat: 1 },
  "36": { name: "Telangana", cat: 1 },
  "37": { name: "Andhra Pradesh", cat: 1 },
  "38": { name: "Ladakh", cat: 2 },
  "97": { name: "Other Territory", cat: 1 }
};

export const PAN_ENTITY_TYPES: Record<string, string> = {
  "C": "Company (Pvt Ltd / Ltd)",
  "P": "Individual / Proprietorship",
  "H": "HUF (Hindu Undivided Family)",
  "F": "Partnership Firm / LLP",
  "A": "AOP (Association of Persons)",
  "T": "Trust",
  "B": "BOI (Body of Individuals)",
  "L": "Local Authority",
  "J": "Artificial Juridical Person",
  "G": "Government Agency"
};

export const DEFAULT_CHECKLIST_TEMPLATES = {
  gst_regular: [
    "Sales Register & B2B/B2C Tax Invoices",
    "Purchase Register & Raw Material Bills",
    "GSTR-2B ITC Statement Download & Books Tally",
    "Bank Statements with Narration / UPI Tally",
    "Credit & Debit Notes (Sales & Purchase)",
    "E-way Bill Register Reconciliation"
  ],
  gst_qrmp: [
    "Quarterly Sales Invoices (Month 1, 2 & 3)",
    "Monthly B2B Invoices for IFF Upload",
    "Purchase Invoices & GSTR-2B Statement",
    "PMT-06 Monthly Challan Payment Receipts"
  ],
  gst_composition: [
    "Quarterly Turnover Sales Summary",
    "Inward Supplies Subject to Reverse Charge (RCM)",
    "Bank Statement for Current Quarter",
    "CMP-08 Challan Payment Acknowledgement"
  ],
  itr_salaried: [
    "Form 16 (Part A & Part B) from Employer",
    "Annual Information Statement (AIS) & TIS",
    "Form 26AS Tax Credit Statement",
    "Savings Bank & Fixed Deposit (FD) Interest Certificates",
    "Housing Loan Principal & Interest Certificate",
    "Chapter VI-A Deductions Proof (80C, 80D Mediclaim, 80G)",
    "Capital Gain / Mutual Fund / Demat Annual Statement"
  ],
  itr_business: [
    "Profit & Loss Account and Balance Sheet",
    "Bank Statements for all current & savings accounts",
    "GSTR-9 / GSTR-3B Annual Turnover Reconciliation",
    "Form 26AS / AIS / TIS for TDS Reconciliation",
    "Depreciation Schedule on Fixed Assets",
    "Cash Book Summary & Loan Confirmation Accounts"
  ]
};

export function daysBetween(d1: Date, d2: Date): number {
  const oneDay = 1000 * 60 * 60 * 24;
  return Math.round((d2.getTime() - d1.getTime()) / oneDay);
}

export function formatDateIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatDateDisplay(isoStr?: string): string {
  if (!isoStr) return "Not set";
  const parts = isoStr.split("-");
  if (parts.length < 3) return isoStr;
  const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function formatCurrency(num?: number | null): string {
  if (num === undefined || num === null || isNaN(num)) return "₹0";
  return "₹" + Number(num).toLocaleString("en-IN");
}

export function getIndianTaxDueDates(client: Client, targetDate = new Date()): StatutoryDueDate[] {
  const today = new Date(targetDate);
  today.setHours(0, 0, 0, 0);

  const year = today.getFullYear();
  const month = today.getMonth(); // 0-indexed

  const results: StatutoryDueDate[] = [];

  // Monthly GST
  if (client.gstScheme === "Regular-Monthly") {
    const gstr1Date = new Date(year, month, 11);
    if (today.getDate() > 11) {
      gstr1Date.setMonth(gstr1Date.getMonth() + 1);
    }
    const days1 = daysBetween(today, gstr1Date);
    results.push({
      type: "GSTR-1",
      date: formatDateIso(gstr1Date),
      desc: "Monthly Outward Supplies",
      days: days1,
      status: days1 < 0 ? 'overdue' : (days1 <= 3 ? 'due-soon' : (days1 <= 7 ? 'warning' : 'ok'))
    });

    const gstr3bDate = new Date(year, month, 20);
    if (today.getDate() > 20) {
      gstr3bDate.setMonth(gstr3bDate.getMonth() + 1);
    }
    const days3b = daysBetween(today, gstr3bDate);
    results.push({
      type: "GSTR-3B",
      date: formatDateIso(gstr3bDate),
      desc: "Monthly Summary & Tax Payment",
      days: days3b,
      status: days3b < 0 ? 'overdue' : (days3b <= 3 ? 'due-soon' : (days3b <= 7 ? 'warning' : 'ok'))
    });
  }
  // QRMP GST
  else if (client.gstScheme === "QRMP-Quarterly") {
    const stateInfo = GST_STATES[client.stateCode || ""] || { cat: 1 };
    const day3B = stateInfo.cat === 1 ? 22 : 24;

    const quarterNextMonths = [0, 3, 6, 9];
    let nextDueMonth = quarterNextMonths.find(m => m >= month);
    let dueYear = year;
    if (nextDueMonth === undefined) {
      nextDueMonth = 0;
      dueYear = year + 1;
    }

    const qrmp3bDate = new Date(dueYear, nextDueMonth, day3B);
    if (today > qrmp3bDate) {
      const nextIdx = (quarterNextMonths.indexOf(nextDueMonth) + 1) % 4;
      nextDueMonth = quarterNextMonths[nextIdx];
      if (nextDueMonth === 0) dueYear++;
      qrmp3bDate.setFullYear(dueYear, nextDueMonth, day3B);
    }

    const daysQrmp = daysBetween(today, qrmp3bDate);
    results.push({
      type: `GSTR-3B (QRMP Cat-${stateInfo.cat})`,
      date: formatDateIso(qrmp3bDate),
      desc: `Quarterly Return (${day3B}th of month after Qtr)`,
      days: daysQrmp,
      status: daysQrmp < 0 ? 'overdue' : (daysQrmp <= 3 ? 'due-soon' : (daysQrmp <= 7 ? 'warning' : 'ok'))
    });
  }
  // Composition
  else if (client.gstScheme === "Composition") {
    const quarterNextMonths = [0, 3, 6, 9];
    let nextDueMonth = quarterNextMonths.find(m => m >= month);
    let dueYear = year;
    if (nextDueMonth === undefined) {
      nextDueMonth = 0;
      dueYear = year + 1;
    }

    const cmp08Date = new Date(dueYear, nextDueMonth, 18);
    if (today > cmp08Date) {
      const nextIdx = (quarterNextMonths.indexOf(nextDueMonth) + 1) % 4;
      nextDueMonth = quarterNextMonths[nextIdx];
      if (nextDueMonth === 0) dueYear++;
      cmp08Date.setFullYear(dueYear, nextDueMonth, 18);
    }

    const daysCmp = daysBetween(today, cmp08Date);
    results.push({
      type: "CMP-08",
      date: formatDateIso(cmp08Date),
      desc: "Composition Quarterly Statement",
      days: daysCmp,
      status: daysCmp < 0 ? 'overdue' : (daysCmp <= 3 ? 'due-soon' : (daysCmp <= 7 ? 'warning' : 'ok'))
    });
  }

  // Income Tax Due Date
  let itrMonth = 6; // July
  let itrDay = 31;
  let itrLabel = "ITR (Non-Audit)";

  if (client.itrCategory && client.itrCategory.includes("Audit")) {
    itrMonth = 9; // October
    itrDay = 31;
    itrLabel = "ITR (Tax Audit 44AB)";
  } else if (client.itrCategory && client.itrCategory.includes("Company")) {
    itrMonth = 9;
    itrDay = 31;
    itrLabel = "ITR-6 (Company)";
  }

  let itrDate = new Date(year, itrMonth, itrDay);
  if (today > itrDate) {
    itrDate = new Date(year + 1, itrMonth, itrDay);
  }

  const daysItr = daysBetween(today, itrDate);
  results.push({
    type: itrLabel,
    date: formatDateIso(itrDate),
    desc: "Annual Income Tax Return",
    days: daysItr,
    status: daysItr < 0 ? 'overdue' : (daysItr <= 3 ? 'due-soon' : (daysItr <= 7 ? 'warning' : 'ok'))
  });

  // Advance Tax Quarters (June 15, Sept 15, Dec 15, March 15)
  const advDates = [
    { month: 5, day: 15, label: "Adv Tax Q1 (15%)" },
    { month: 8, day: 15, label: "Adv Tax Q2 (45%)" },
    { month: 11, day: 15, label: "Adv Tax Q3 (75%)" },
    { month: 2, day: 15, label: "Adv Tax Q4 (100%)" }
  ];

  for (const adv of advDates) {
    let advYear = year;
    if (adv.month < month || (adv.month === month && today.getDate() > adv.day)) {
      advYear = year + 1;
    }
    const d = new Date(advYear, adv.month, adv.day);
    const diff = daysBetween(today, d);
    if (diff >= 0 && diff <= 45) {
      results.push({
        type: adv.label,
        date: formatDateIso(d),
        desc: "Quarterly Advance Tax Installment",
        days: diff,
        status: diff <= 3 ? 'due-soon' : (diff <= 7 ? 'warning' : 'ok')
      });
      break;
    }
  }

  results.sort((a, b) => a.days - b.days);
  return results;
}

export function calculateSection47LateFee(
  daysLate: number,
  isNilReturn: boolean,
  turnoverCategory: 'upto1.5cr' | '1.5to5cr' | 'above5cr'
) {
  if (daysLate <= 0) return { fee: 0, cgst: 0, sgst: 0, cap: 0 };

  const dailyRate = isNilReturn ? 20 : 50; // ₹10+₹10 or ₹25+₹25
  let maxCap = 10000;

  if (isNilReturn) {
    maxCap = 500;
  } else if (turnoverCategory === 'upto1.5cr') {
    maxCap = 2000;
  } else if (turnoverCategory === '1.5to5cr') {
    maxCap = 5000;
  }

  const rawFee = daysLate * dailyRate;
  const finalFee = Math.min(rawFee, maxCap);

  return {
    fee: finalFee,
    cgst: finalFee / 2,
    sgst: finalFee / 2,
    cap: maxCap,
    dailyRate
  };
}

export function calculateSection50Interest(netTaxLiability: number, daysLate: number) {
  if (daysLate <= 0 || netTaxLiability <= 0) return 0;
  return Math.round((netTaxLiability * 0.18 * daysLate) / 365);
}
