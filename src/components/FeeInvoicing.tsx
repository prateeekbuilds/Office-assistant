import React, { useState } from 'react';
import { Plus, Download, CheckCircle2, Clock } from 'lucide-react';
import { Client, FeeInvoice, OfficeSettings } from '../types';
import { formatCurrency, formatDateIso } from '../utils/taxEngine';
import { generateInvoicePdf } from '../utils/pdf';

interface FeeInvoicingProps {
  client: Client;
  settings: OfficeSettings;
  onUpdateClient: (updated: Client) => void;
}

export const FeeInvoicing: React.FC<FeeInvoicingProps> = ({ client, settings, onUpdateClient }) => {
  const [invoices, setInvoices] = useState<FeeInvoice[]>([]);
  const [isCreating, setIsCreating] = useState(false);

  const [period, setPeriod] = useState('March 2026');
  const [serviceDesc, setServiceDesc] = useState(`GST Return Filing (GSTR-1 & 3B) & Statutory Compliance`);
  const [amount, setAmount] = useState<number>(client.feeAmount || 2500);

  const handleCreateInvoice = (e: React.FormEvent) => {
    e.preventDefault();

    const invNo = `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const newInvoice: FeeInvoice = {
      id: 'inv_' + Math.random().toString(36).slice(2, 9),
      invoiceNo: invNo,
      date: formatDateIso(new Date()),
      clientId: client.id,
      clientName: client.name,
      period,
      services: [{ desc: serviceDesc, amount }],
      totalAmount: amount,
      status: 'unpaid'
    };

    setInvoices([newInvoice, ...invoices]);
    setIsCreating(false);
  };

  const handleTogglePayment = (invId: string) => {
    setInvoices(invoices.map(inv => {
      if (inv.id === invId) {
        const nextStatus = inv.status === 'paid' ? 'unpaid' : 'paid';
        return {
          ...inv,
          status: nextStatus,
          paidDate: nextStatus === 'paid' ? formatDateIso(new Date()) : undefined
        };
      }
      return inv;
    }));
  };

  const handleBillingStatusChange = (status: Client['paymentStatus']) => {
    onUpdateClient({
      ...client,
      paymentStatus: status,
      updatedAt: new Date().toISOString()
    });
  };

  const handleFeeAmountChange = (fee: number) => {
    onUpdateClient({
      ...client,
      feeAmount: fee,
      updatedAt: new Date().toISOString()
    });
  };

  return (
    <div className="space-y-4">
      {/* Client Billing Summary Card */}
      <div className="p-4 bg-paper-subtle border border-paper-line rounded grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="text-[11px] font-semibold text-ink-muted uppercase tracking-wider block">
            Agreed Fee (₹ / period)
          </label>
          <div className="flex items-center gap-2 mt-1">
            <input
              type="number"
              value={client.feeAmount || ''}
              onChange={(e) => handleFeeAmountChange(parseFloat(e.target.value) || 0)}
              placeholder="e.g. 2500"
              className="w-32 px-2.5 py-1.5 bg-paper border border-paper-line rounded font-bold text-sm text-ink focus:outline-none focus:border-brass"
            />
          </div>
        </div>

        <div>
          <label className="text-[11px] font-semibold text-ink-muted uppercase tracking-wider block">
            Current Account Status
          </label>
          <select
            value={client.paymentStatus}
            onChange={(e) => handleBillingStatusChange(e.target.value as any)}
            className="mt-1 px-3 py-1.5 bg-paper border border-paper-line rounded text-xs font-semibold text-ink focus:outline-none focus:border-brass w-full sm:w-auto"
          >
            <option value="paid">Paid & Clear ✅</option>
            <option value="pending">Payment Pending ⏳</option>
            <option value="overdue">Payment Overdue ⚠️</option>
            <option value="pro-bono">Complimentary / Pro-Bono</option>
          </select>
        </div>

        <div className="flex items-center sm:justify-end">
          <button
            onClick={() => setIsCreating(true)}
            className="px-3.5 py-2 bg-ledger hover:bg-ledger-dark text-white rounded text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Generate Fee Invoice</span>
          </button>
        </div>
      </div>

      {/* Invoice Creation Form */}
      {isCreating && (
        <form onSubmit={handleCreateInvoice} className="p-4 bg-paper-card border-2 border-brass/50 rounded space-y-3 shadow-sm">
          <div className="font-serif font-bold text-ink text-sm">
            Create Professional Tax Fee Invoice
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-ink-secondary block mb-1">Billing Period</label>
              <input
                type="text"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                placeholder="e.g. March 2026 / Q4 FY 2025-26"
                className="w-full px-2.5 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
                required
              />
            </div>
            <div>
              <label className="text-xs font-medium text-ink-secondary block mb-1">Fee Amount (₹)</label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                className="w-full px-2.5 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
                required
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-ink-secondary block mb-1">Services Description</label>
            <input
              type="text"
              value={serviceDesc}
              onChange={(e) => setServiceDesc(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsCreating(false)}
              className="px-3 py-1.5 bg-paper-card border border-paper-line text-ink-secondary rounded text-xs hover:border-brass"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 bg-ledger hover:bg-ledger-dark text-white rounded text-xs font-semibold"
            >
              Save Invoice
            </button>
          </div>
        </form>
      )}

      {/* Invoice History List */}
      <div className="border border-paper-line rounded bg-paper-card overflow-hidden shadow-xs">
        <div className="p-3 bg-paper-subtle border-b border-paper-line font-serif font-bold text-ink text-xs uppercase tracking-wider">
          Issued Invoices &amp; Receipts
        </div>

        {invoices.length === 0 ? (
          <div className="p-8 text-center text-ink-muted text-xs">
            No fee invoices generated yet for this client.<br />
            Click "Generate Fee Invoice" above to create printable CA fee receipts with UPI QR instructions.
          </div>
        ) : (
          <div className="divide-y divide-paper-line">
            {invoices.map(inv => (
              <div key={inv.id} className="p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-bold text-ink flex items-center gap-2">
                    <span className="font-mono">{inv.invoiceNo}</span>
                    <span className="text-ink-muted font-normal">&bull; {inv.period}</span>
                  </div>
                  <div className="text-ink-secondary mt-0.5">{inv.services[0]?.desc}</div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="font-bold text-sm text-ink">{formatCurrency(inv.totalAmount)}</div>
                    <button
                      onClick={() => handleTogglePayment(inv.id)}
                      className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded cursor-pointer ${
                        inv.status === 'paid'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {inv.status === 'paid' ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                      <span>{inv.status === 'paid' ? 'PAID ✅' : 'PENDING ⏳'}</span>
                    </button>
                  </div>

                  <button
                    onClick={() => generateInvoicePdf(inv, client, settings)}
                    className="p-2 bg-paper-subtle hover:bg-brass-bg border border-paper-line hover:border-brass rounded text-ink transition-colors"
                    title="Download Formatted PDF Invoice"
                  >
                    <Download className="w-4 h-4 text-ledger" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
