import jsPDF from 'jspdf';
import { Client, FeeInvoice, OfficeSettings } from '../types';
import { formatDateDisplay, formatCurrency, getIndianTaxDueDates } from './taxEngine';

export function generateClientPdfReport(client: Client, settings: OfficeSettings) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();

  // Header Banner
  doc.setFillColor(122, 31, 43); // #7A1F2B ledger crimson
  doc.rect(0, 0, pageWidth, 28, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(settings.officeName.toUpperCase(), 14, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`${settings.practitionerName} | ${settings.designation} | ${settings.phone}`, 14, 18);
  doc.text(settings.address, 14, 23);

  // Subtitle
  doc.setTextColor(28, 27, 25);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text("CLIENT STATUTORY COMPLIANCE DOSSIER", 14, 38);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 100, 100);
  doc.text(`Generated on: ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}`, 14, 43);

  // Divider
  doc.setDrawColor(176, 141, 87); // Brass
  doc.setLineWidth(0.8);
  doc.line(14, 46, pageWidth - 14, 46);

  // Client Details Box
  doc.setFillColor(247, 243, 235); // Paper subtle
  doc.roundedRect(14, 50, pageWidth - 28, 44, 2, 2, 'F');

  doc.setTextColor(28, 27, 25);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(client.name, 18, 58);

  if (client.tradeName) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9.5);
    doc.setTextColor(140, 90, 20);
    doc.text(`Trade Name: ${client.tradeName}`, 18, 63);
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(28, 27, 25);

  doc.text(`GSTIN: ${client.gstin || 'Unregistered'}`, 18, 70);
  doc.text(`PAN: ${client.pan}`, 85, 70);
  doc.text(`Scheme: ${client.gstScheme}`, 145, 70);

  doc.text(`Contact: ${client.contactPerson || 'N/A'}`, 18, 77);
  doc.text(`Phone: ${client.phone}`, 85, 77);
  doc.text(`Category: ${client.itrCategory}`, 145, 77);

  doc.text(`Billing Status: ${(client.paymentStatus || '').toUpperCase()}`, 18, 84);
  doc.text(`Fee: ${formatCurrency(client.feeAmount)}`, 85, 84);
  doc.text(`Portal User ID: ${client.portalUserId || 'N/A'}`, 145, 84);

  // Section 2: Statutory Deadlines
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text("1. STATUTORY DUE DATES", 14, 103);

  const dueDates = getIndianTaxDueDates(client);
  let y = 110;

  dueDates.forEach(d => {
    doc.setFillColor(255, 253, 249);
    doc.rect(14, y - 4, pageWidth - 28, 9, 'F');
    doc.setDrawColor(229, 218, 199);
    doc.rect(14, y - 4, pageWidth - 28, 9, 'S');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(122, 31, 43);
    doc.text(d.type, 18, y + 2);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(28, 27, 25);
    doc.text(`${formatDateDisplay(d.date)} (${d.desc})`, 70, y + 2);

    doc.setFont('helvetica', 'bold');
    const urgency = d.days < 0 ? `${Math.abs(d.days)}d Overdue` : `${d.days}d Left`;
    doc.setTextColor(d.days < 0 ? 168 : (d.days <= 3 ? 192 : 36), d.days < 0 ? 34 : (d.days <= 3 ? 116 : 107), d.days < 0 ? 46 : (d.days <= 3 ? 33 : 67));
    doc.text(urgency, pageWidth - 35, y + 2);

    y += 11;
  });

  // Section 3: Document Checklist Status
  y += 4;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(28, 27, 25);
  doc.text("2. DOCUMENT SUBMISSION CHECKLIST", 14, y);

  y += 6;
  const docs = client.documents || [];
  docs.forEach((docItem, idx) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    const statusText = docItem.received ? "[RECEIVED]" : "[PENDING]";
    doc.setTextColor(docItem.received ? 36 : 168, docItem.received ? 107 : 34, docItem.received ? 67 : 46);
    doc.text(`${idx + 1}. ${docItem.name}`, 18, y);
    doc.setFont('helvetica', 'bold');
    doc.text(statusText, pageWidth - 35, y);
    y += 6.5;
  });

  // Footer Note
  doc.setDrawColor(200, 200, 200);
  doc.line(14, 275, pageWidth - 14, 275);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(120, 120, 120);
  doc.text(`Official Record &bull; ${settings.officeName} &bull; Confidential &bull; Page 1 of 1`, pageWidth / 2, 282, { align: 'center' });

  doc.save(`${client.name.replace(/[^a-zA-Z0-9]/g, '_')}_compliance_dossier.pdf`);
}

export function generateInvoicePdf(invoice: FeeInvoice, client: Client, settings: OfficeSettings) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();

  // Header Banner
  doc.setFillColor(122, 31, 43); // #7A1F2B
  doc.rect(0, 0, pageWidth, 32, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(settings.officeName.toUpperCase(), 14, 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`${settings.practitionerName} (${settings.designation}) | M.No: ${settings.memNumber || 'N/A'}`, 14, 19);
  doc.text(`${settings.address} | Phone: ${settings.phone} | Email: ${settings.email}`, 14, 25);

  // Invoice Title
  doc.setTextColor(28, 27, 25);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text("PROFESSIONAL FEE INVOICE / RECEIPT", 14, 44);

  // Meta Grid
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);

  doc.text(`Invoice No: ${invoice.invoiceNo}`, 14, 52);
  doc.text(`Invoice Date: ${formatDateDisplay(invoice.date)}`, 14, 58);
  doc.text(`Filing Period: ${invoice.period}`, 14, 64);

  doc.text(`Bill To: ${client.name}`, 110, 52);
  if (client.gstin) doc.text(`GSTIN: ${client.gstin}`, 110, 58);
  doc.text(`PAN: ${client.pan}`, 110, 64);

  // Items Table
  let y = 74;
  doc.setFillColor(240, 235, 225);
  doc.rect(14, y, pageWidth - 28, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text("S.No", 18, y + 5.5);
  doc.text("Description of Professional Services", 35, y + 5.5);
  doc.text("Amount (INR)", pageWidth - 45, y + 5.5);

  y += 12;
  doc.setFont('helvetica', 'normal');
  invoice.services.forEach((s, idx) => {
    doc.text(`${idx + 1}`, 18, y);
    doc.text(s.desc, 35, y);
    doc.text(formatCurrency(s.amount), pageWidth - 45, y);
    y += 8;
  });

  // Total
  doc.setLineWidth(0.5);
  doc.line(14, y + 2, pageWidth - 14, y + 2);
  y += 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text("Total Professional Fee Payable:", 110, y);
  doc.text(formatCurrency(invoice.totalAmount), pageWidth - 45, y);

  // Payment UPI Box
  y += 18;
  doc.setFillColor(247, 243, 235);
  doc.roundedRect(14, y, pageWidth - 28, 30, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(140, 90, 20);
  doc.text("PAYMENT INSTRUCTIONS & BANK DETAILS", 18, y + 8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(28, 27, 25);
  doc.text(`UPI VPA ID: ${settings.upiId || 'taxoffice@upi'}`, 18, y + 15);
  doc.text(`Payment Status: ${invoice.status.toUpperCase()}`, 18, y + 21);
  doc.text(`Please mention Invoice #${invoice.invoiceNo} in payment remark.`, 18, y + 26);

  // Signatory
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(`For ${settings.officeName}`, pageWidth - 70, 230);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.5);
  doc.text("Authorized Signatory", pageWidth - 70, 245);

  doc.save(`Invoice_${invoice.invoiceNo}_${client.name.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`);
}
