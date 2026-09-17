import React, { useState } from 'react';
import { 
  MessageSquare, 
  Edit3, 
  Trash2, 
  FileText, 
  ExternalLink, 
  ShieldCheck, 
  Receipt 
} from 'lucide-react';
import { Client, OfficeSettings } from '../types';
import { 
  GST_STATES, 
  PAN_ENTITY_TYPES, 
  getIndianTaxDueDates, 
  formatDateDisplay, 
  formatCurrency 
} from '../utils/taxEngine';
import { FilingMatrix } from './FilingMatrix';
import { DocumentChecklist } from './DocumentChecklist';
import { FeeInvoicing } from './FeeInvoicing';
import { generateClientPdfReport } from '../utils/pdf';

interface ClientFolioProps {
  client: Client;
  settings: OfficeSettings;
  onUpdateClient: (updated: Client) => void;
  onEditClient: (client: Client) => void;
  onDeleteClient: (id: string) => void;
  onOpenWhatsApp: (client: Client) => void;
}

export const ClientFolio: React.FC<ClientFolioProps> = ({
  client,
  settings,
  onUpdateClient,
  onEditClient,
  onDeleteClient,
  onOpenWhatsApp
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'matrix' | 'docs' | 'invoicing'>('overview');
  const [notes, setNotes] = useState(client.notes || '');
  const [saveHint, setSaveHint] = useState('');

  const stateInfo = GST_STATES[client.stateCode || ''] || { name: 'Not Specified', cat: 1 };
  const dueDates = getIndianTaxDueDates(client);
  const nextDue = dueDates[0];
  const docs = client.documents || [];
  const receivedCount = docs.filter(d => d.received).length;

  const handleNotesChange = (val: string) => {
    setNotes(val);
    setSaveHint('Saving...');
    const updated = {
      ...client,
      notes: val,
      updatedAt: new Date().toISOString()
    };
    onUpdateClient(updated);
    setTimeout(() => setSaveHint('Saved ✅'), 400);
  };

  return (
    <div className="bg-paper-card border border-paper-line rounded-md shadow-md overflow-hidden flex-1">
      
      {/* Folio Header */}
      <div className="p-5 bg-gradient-to-b from-paper-card to-paper-subtle border-b-2 border-ledger flex flex-wrap items-start justify-between gap-4">
        
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h1 className="font-serif font-bold text-ink text-2xl tracking-tight">
              {client.name}
            </h1>
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-ledger-soft text-ledger border border-ledger-light/40">
              {client.gstScheme}
            </span>
          </div>

          {client.tradeName && (
            <div className="text-xs font-semibold text-brass-dark">
              Trade / Branch: {client.tradeName}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-ink-secondary">
            <span className="bg-paper border border-paper-line px-2 py-0.5 rounded">
              GSTIN: <strong className="font-mono text-ink">{client.gstin || 'Unregistered'}</strong>
            </span>
            <span className="bg-paper border border-paper-line px-2 py-0.5 rounded">
              PAN: <strong className="font-mono text-ink">{client.pan}</strong>
            </span>
            <span className="bg-paper border border-paper-line px-2 py-0.5 rounded">
              State: <strong>{stateInfo.name} ({client.stateCode || '—'})</strong>
            </span>
            <span className="bg-paper border border-paper-line px-2 py-0.5 rounded">
              Category: <strong>{client.itrCategory}</strong>
            </span>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onOpenWhatsApp(client)}
            className="px-3 py-1.5 bg-[#25D366] hover:bg-[#1EBE5D] text-white rounded text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>WhatsApp Reminder</span>
          </button>

          <button
            onClick={() => generateClientPdfReport(client, settings)}
            className="px-3 py-1.5 bg-paper-card hover:bg-brass-bg border border-paper-line hover:border-brass text-ink rounded text-xs font-medium flex items-center gap-1.5 transition-colors"
            title="Download PDF Compliance Dossier"
          >
            <FileText className="w-3.5 h-3.5 text-ledger" />
            <span>PDF Report</span>
          </button>

          <button
            onClick={() => onEditClient(client)}
            className="px-3 py-1.5 bg-paper-card hover:bg-brass-bg border border-paper-line hover:border-brass text-ink rounded text-xs font-medium flex items-center gap-1.5 transition-colors"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit</span>
          </button>

          <button
            onClick={() => onDeleteClient(client.id)}
            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 rounded text-xs font-medium flex items-center gap-1.5 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete</span>
          </button>
        </div>

      </div>

      {/* Folio Tabs */}
      <div className="flex border-b border-paper-line bg-paper-subtle px-5 gap-1 overflow-x-auto whitespace-nowrap scrollbar-none">
        {[
          { id: 'overview', label: '📖 Overview & Vault' },
          { id: 'matrix', label: '📅 Filing Matrix & ARN Tracker' },
          { id: 'docs', label: `📄 Document Checklist (${receivedCount}/${docs.length})` },
          { id: 'invoicing', label: '🧾 Fee Billing & Invoices' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`py-3 px-4 text-xs font-semibold border-b-2 -mb-px transition-colors ${
              activeTab === tab.id
                ? 'border-ledger text-ledger bg-paper-card'
                : 'border-transparent text-ink-secondary hover:text-ink'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Panels */}
      <div className="p-5">
        
        {/* 1. OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-5">
            
            {/* Details Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              
              <div className="p-3 bg-paper-subtle border border-paper-line rounded">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted block">
                  Next Filing Deadline
                </span>
                <div className="font-bold text-base text-ledger mt-0.5">
                  {nextDue ? `${nextDue.type} — ${formatDateDisplay(nextDue.date)}` : 'No upcoming deadline'}
                </div>
                <div className="text-xs text-ink-muted mt-0.5">
                  {nextDue?.desc} ({nextDue?.days && nextDue.days < 0 ? `${Math.abs(nextDue.days)}d Overdue` : `${nextDue?.days} days left`})
                </div>
              </div>

              <div className="p-3 bg-paper-subtle border border-paper-line rounded">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted block">
                  Contact Person &amp; Phone
                </span>
                <div className="font-semibold text-sm text-ink mt-0.5">
                  {client.contactPerson || 'Not Recorded'}
                </div>
                <div className="text-xs font-mono text-ink-muted mt-0.5">
                  {client.phone} &bull; {client.email || 'No email'}
                </div>
              </div>

              <div className="p-3 bg-paper-subtle border border-paper-line rounded">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted block">
                  Professional Fee &amp; Billing
                </span>
                <div className="font-bold text-sm text-ink mt-0.5">
                  {formatCurrency(client.feeAmount)} / period
                </div>
                <div className="text-xs mt-0.5">
                  <span className={`font-semibold px-2 py-0.5 rounded text-[10px] ${
                    client.paymentStatus === 'paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {client.paymentStatus === 'paid' ? 'PAID ✅' : 'PENDING ⏳'}
                  </span>
                </div>
              </div>

            </div>

            {/* Upcoming Statutory Dates Card */}
            <div className="p-4 bg-paper-subtle border border-paper-line rounded">
              <div className="font-serif font-bold text-ink text-xs uppercase tracking-wider mb-2">
                Statutory Compliance Timeline for {client.name}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                {dueDates.map((d, i) => (
                  <div key={i} className="p-2 bg-paper-card border border-paper-line rounded text-xs">
                    <div className="font-bold text-ledger">{d.type}</div>
                    <div className="text-ink">{formatDateDisplay(d.date)}</div>
                    <div className={`text-[10px] font-semibold ${
                      d.days < 0 ? 'text-red-700' : (d.days <= 3 ? 'text-amber-700' : 'text-green-700')
                    }`}>
                      {d.days < 0 ? `${Math.abs(d.days)}d Overdue` : `${d.days}d Left`}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Confidential Vault & Portal Deep Links */}
            <div className="p-4 bg-paper border border-dashed border-brass rounded">
              <div className="flex items-center justify-between mb-2">
                <div className="font-serif font-bold text-brass-dark text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-brass" />
                  <span>Confidential Tax Portal Vault</span>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href="https://services.gst.gov.in/services/searchtp"
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-ledger hover:underline flex items-center gap-1 font-medium"
                  >
                    <span>Verify GSTIN on GSTN</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  &bull;
                  <a
                    href="https://eportal.incometax.gov.in/"
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-ledger hover:underline flex items-center gap-1 font-medium"
                  >
                    <span>IT Portal</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="text-ink-muted block text-[11px]">Portal User ID</span>
                  <span className="font-mono font-bold text-ink">{client.portalUserId || 'Not stored'}</span>
                </div>
                <div>
                  <span className="text-ink-muted block text-[11px]">PAN Entity Category</span>
                  <span className="font-medium text-ink">{PAN_ENTITY_TYPES[client.pan.charAt(3)] || 'General Entity'}</span>
                </div>
                <div>
                  <span className="text-ink-muted block text-[11px]">State Jurisdiction Code</span>
                  <span className="font-medium text-ink">{stateInfo.name} ({client.stateCode || 'N/A'}) - Cat {stateInfo.cat}</span>
                </div>
              </div>
            </div>

            {/* Practice Notes */}
            <div className="space-y-1">
              <div className="flex justify-between items-center text-xs">
                <label className="font-serif font-bold text-ink text-xs uppercase tracking-wider">
                  Office Practice Notes &amp; Permanent Remarks
                </label>
                <span className="text-ink-muted text-[11px] italic">{saveHint}</span>
              </div>
              <textarea
                value={notes}
                onChange={(e) => handleNotesChange(e.target.value)}
                placeholder="Enter client instructions, LUT expiry, SEZ notes, E-way bill details, bank account remarks..."
                rows={3}
                className="w-full p-3 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
              />
            </div>

          </div>
        )}

        {/* 2. FILING MATRIX TAB */}
        {activeTab === 'matrix' && (
          <FilingMatrix client={client} onUpdateClient={onUpdateClient} />
        )}

        {/* 3. DOCUMENTS CHECKLIST TAB */}
        {activeTab === 'docs' && (
          <DocumentChecklist client={client} onUpdateClient={onUpdateClient} />
        )}

        {/* 4. INVOICING TAB */}
        {activeTab === 'invoicing' && (
          <FeeInvoicing client={client} settings={settings} onUpdateClient={onUpdateClient} />
        )}

      </div>

    </div>
  );
};
