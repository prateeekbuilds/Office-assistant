import * as XLSX from 'xlsx';
import { Client, GSTScheme, ITRCategory, BillingStatus } from '../types';
import { DEFAULT_CHECKLIST_TEMPLATES, formatDateIso } from './taxEngine';

export function exportClientsToExcel(clients: Client[], filename = 'gst_client_master_register.xlsx') {
  const rows = clients.map((c, i) => ({
    "S.No": i + 1,
    "Business Legal Name": c.name,
    "Trade Name": c.tradeName || "",
    "GSTIN": c.gstin || "Unregistered",
    "PAN": c.pan,
    "State Code": c.stateCode || "",
    "GST Scheme": c.gstScheme,
    "ITR Category": c.itrCategory,
    "Contact Person": c.contactPerson || "",
    "Mobile / WhatsApp": c.phone,
    "Email": c.email || "",
    "Professional Fee (₹)": c.feeAmount || 0,
    "Billing Status": c.paymentStatus,
    "Portal User ID": c.portalUserId || "",
    "Documents Pending": (c.documents || []).filter(d => !d.received).length,
    "Notes": c.notes || ""
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Clients Master");

  // Auto column width
  const maxProps = Object.keys(rows[0] || {});
  worksheet["!cols"] = maxProps.map(() => ({ wch: 22 }));

  XLSX.writeFile(workbook, filename);
}

export function exportFilingMatrixToExcel(clients: Client[], filename = 'gst_filing_compliance_matrix.xlsx') {
  const rows: any[] = [];

  clients.forEach(c => {
    const hist = c.filingHistory || {};
    for (const [period, data] of Object.entries(hist)) {
      rows.push({
        "Client Legal Name": c.name,
        "GSTIN": c.gstin || "Unregistered",
        "Scheme": c.gstScheme,
        "Period": period,
        "GSTR-1 Status": (data.gstr1?.stage || 'pending').toUpperCase(),
        "GSTR-3B Status": (data.gstr3b?.stage || 'pending').toUpperCase(),
        "Tax Paid (₹)": data.gstr3b?.taxPaid || 0,
        "GSTR-3B ARN": data.gstr3b?.arn || "",
        "Filing Date": data.gstr3b?.filedDate || "",
        "Remarks": data.gstr3b?.notes || ""
      });
    }
  });

  if (rows.length === 0) {
    rows.push({
      "Client Legal Name": "No return histories logged yet",
      "GSTIN": "",
      "Scheme": "",
      "Period": "",
      "GSTR-1 Status": "",
      "GSTR-3B Status": "",
      "Tax Paid (₹)": "",
      "GSTR-3B ARN": "",
      "Filing Date": "",
      "Remarks": ""
    });
  }

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Filing Compliance");

  XLSX.writeFile(workbook, filename);
}

export async function parseClientsFromExcel(file: File): Promise<Partial<Client>[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const json: any[] = XLSX.utils.sheet_to_json(worksheet);

        const clients: Partial<Client>[] = json.map((row, idx) => {
          const name = row["Business Legal Name"] || row["Name"] || row["Client Name"] || row["Company"] || `Client ${idx + 1}`;
          const gstin = (row["GSTIN"] || row["GST No"] || row["GST"] || "").toString().trim().toUpperCase();
          let pan = (row["PAN"] || row["PAN No"] || "").toString().trim().toUpperCase();
          if (!pan && gstin.length >= 12) {
            pan = gstin.substring(2, 12);
          }

          let stateCode = (row["State Code"] || row["State"] || "").toString().trim();
          if (!stateCode && gstin.length >= 2) {
            stateCode = gstin.substring(0, 2);
          }

          const rawScheme = (row["GST Scheme"] || row["Scheme"] || "").toString().toLowerCase();
          let gstScheme: GSTScheme = "Regular-Monthly";
          if (rawScheme.includes("qrmp") || rawScheme.includes("quarter")) gstScheme = "QRMP-Quarterly";
          else if (rawScheme.includes("comp")) gstScheme = "Composition";
          else if (rawScheme.includes("non") || rawScheme.includes("itr")) gstScheme = "Non-GST";

          const phone = (row["Mobile / WhatsApp"] || row["Phone"] || row["Mobile"] || "").toString().trim();
          const email = (row["Email"] || "").toString().trim();
          const feeAmount = parseFloat(row["Professional Fee (₹)"] || row["Fee"] || 0) || 0;

          return {
            id: "cl_" + Math.random().toString(36).slice(2, 9),
            name,
            tradeName: (row["Trade Name"] || "").toString().trim(),
            gstin,
            pan: pan || "PANNOTSET1",
            stateCode,
            gstScheme,
            itrCategory: "ITR-3/4 (Non-Audit)" as ITRCategory,
            contactPerson: (row["Contact Person"] || "").toString().trim(),
            phone,
            email,
            feeAmount,
            paymentStatus: "pending" as BillingStatus,
            portalUserId: (row["Portal User ID"] || "").toString().trim(),
            notes: (row["Notes"] || "").toString().trim(),
            documents: DEFAULT_CHECKLIST_TEMPLATES.gst_regular.map(name => ({
              id: "doc_" + Math.random().toString(36).slice(2, 7),
              name,
              received: false
            })),
            filingHistory: {},
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          };
        });

        resolve(clients);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = (error) => reject(error);
    reader.readAsArrayBuffer(file);
  });
}
