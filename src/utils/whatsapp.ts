import { Client } from '../types';
import { getIndianTaxDueDates, formatDateDisplay } from './taxEngine';

export type ReminderTone = 'professional' | 'urgent' | 'friendly' | 'hindi';

export function generateWhatsAppMessage(
  client: Client,
  tone: ReminderTone = 'professional',
  customNote: string = ''
): string {
  const dueDates = getIndianTaxDueDates(client);
  const nearest = dueDates[0] || { type: 'Statutory Tax Return', date: '', days: 0 };
  const pendingDocs = (client.documents || []).filter(d => !d.received);
  const clientName = client.contactPerson || client.tradeName || client.name;

  if (tone === 'hindi') {
    let msg = `नमस्ते *${clientName}* जी,\n\n`;
    msg += `आपके *${client.name}* के लिए *${nearest.type}* फाइलिंग की अंतिम तिथि *${formatDateDisplay(nearest.date)}* है।\n\n`;

    if (pendingDocs.length > 0) {
      msg += `कृपया समय पर फाइलिंग करने एवं लेट फीस से बचने के लिए निम्नलिखित दस्तावेज जल्द से जल्द भेजें:\n`;
      pendingDocs.forEach((d, i) => {
        msg += `🔹 ${i + 1}. ${d.name}\n`;
      });
      msg += `\n`;
    } else {
      msg += `आपके प्राथमिक कागजात प्राप्त हो चुके हैं और ड्राफ्ट तैयार किया जा रहा है।\n\n`;
    }

    if (customNote) {
      msg += `नोट: ${customNote}\n\n`;
    }

    msg += `धन्यवाद एवं सादर,\n*टैक्स कंसल्टेंसी ऑफिस*`;
    return msg;
  }

  if (tone === 'urgent') {
    let msg = `⚠️ *URGENT COMPLIANCE REMINDER*\n\n`;
    msg += `Dear *${clientName}*,\n`;
    msg += `Your *${nearest.type}* filing deadline is on *${formatDateDisplay(nearest.date)}* (${nearest.days <= 0 ? 'OVERDUE TODAY' : `Only ${nearest.days} days remaining`}).\n\n`;

    if (pendingDocs.length > 0) {
      msg += `🚨 *PENDING DOCUMENTS NEEDED TODAY:*\n`;
      pendingDocs.forEach((d, i) => {
        msg += `❌ ${i + 1}. ${d.name}\n`;
      });
      msg += `\nDelay in filing incurs daily statutory late fee under Section 47 & 18% interest under Section 50.\n\n`;
    }

    if (customNote) {
      msg += `Office Note: ${customNote}\n\n`;
    }

    msg += `Please send the above immediately.\n\nWarm regards,\n*Office of Tax Consultant*`;
    return msg;
  }

  // Standard Professional
  let msg = `Dear *${clientName}*,\n\n`;
  msg += `Greetings from our Tax & Accounting Office.\n\n`;
  msg += `This is a gentle reminder regarding the upcoming *${nearest.type}* filing deadline on *${formatDateDisplay(nearest.date)}* for *${client.name}*.\n\n`;

  if (pendingDocs.length > 0) {
    msg += `To ensure smooth computation and avoid portal rush or late fees, please arrange to share the following pending records:\n`;
    pendingDocs.forEach((d, i) => {
      msg += `▫️ ${i + 1}. ${d.name}\n`;
    });
    msg += `\n`;
  } else {
    msg += `We have received all required documents and your return computation draft is in progress.\n\n`;
  }

  if (customNote) {
    msg += `Note: ${customNote}\n\n`;
  }

  msg += `Kindly share the above at your earliest convenience.\n\n`;
  msg += `Warm regards,\n*Office of Tax Consultant*`;
  return msg;
}

export function createWhatsAppUrl(phone: string, message: string): string {
  const cleanPhone = phone.replace(/\D/g, '');
  const formattedPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
  return `https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`;
}
