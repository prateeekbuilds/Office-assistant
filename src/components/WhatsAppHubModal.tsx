import React, { useState } from 'react';
import { X, MessageSquare, Copy, ExternalLink, Filter } from 'lucide-react';
import { Client } from '../types';
import { generateWhatsAppMessage, createWhatsAppUrl, ReminderTone } from '../utils/whatsapp';
import { getIndianTaxDueDates, formatDateDisplay } from '../utils/taxEngine';

interface WhatsAppHubModalProps {
  isOpen: boolean;
  clients: Client[];
  initialClient?: Client | null;
  onClose: () => void;
}

export const WhatsAppHubModal: React.FC<WhatsAppHubModalProps> = ({
  isOpen,
  clients,
  initialClient,
  onClose
}) => {
  const [selectedClient, setSelectedClient] = useState<Client | null>(initialClient || (clients.length > 0 ? clients[0] : null));
  const [tone, setTone] = useState<ReminderTone>('professional');
  const [customNote, setCustomNote] = useState('');
  const [copied, setCopied] = useState(false);
  const [filterMode, setFilterMode] = useState<'all' | 'dueSoon' | 'missingDocs'>('dueSoon');

  if (!isOpen) return null;

  // Filter clients for queue
  const queueClients = clients.filter(c => {
    if (filterMode === 'dueSoon') {
      const dues = getIndianTaxDueDates(c);
      return dues[0] && dues[0].days <= 7;
    }
    if (filterMode === 'missingDocs') {
      return (c.documents || []).some(d => !d.received);
    }
    return true;
  });

  const activeClient = selectedClient || queueClients[0] || clients[0];
  const message = activeClient ? generateWhatsAppMessage(activeClient, tone, customNote) : '';

  const handleCopy = () => {
    navigator.clipboard.writeText(message);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleOpenWhatsApp = () => {
    if (!activeClient || !activeClient.phone) {
      alert("Please ensure the client has a valid mobile phone number recorded.");
      return;
    }
    const url = createWhatsAppUrl(activeClient.phone, message);
    window.open(url, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-paper-card border border-paper-line rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="p-4 bg-paper-subtle border-b-2 border-ledger flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-[#25D366] text-white rounded flex items-center justify-center shadow-xs">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-serif font-bold text-ink text-base">
                WhatsApp Client Reminder Command Center
              </h2>
              <p className="text-[11px] text-ink-muted">
                Fast, automated compliance messages with auto-populated missing checklists &amp; statutory due dates
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-ink-muted hover:text-ink p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Layout */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-3 overflow-hidden">
          
          {/* Left: Client Queue */}
          <div className="border-r border-paper-line bg-paper-subtle p-3 flex flex-col overflow-hidden">
            
            {/* Filter pills */}
            <div className="flex gap-1 mb-2">
              <button
                onClick={() => setFilterMode('dueSoon')}
                className={`flex-1 py-1 px-1.5 text-[10px] font-semibold rounded border ${
                  filterMode === 'dueSoon' ? 'bg-ledger text-white border-ledger' : 'bg-paper-card text-ink-secondary border-paper-line'
                }`}
              >
                Due &le; 7d
              </button>
              <button
                onClick={() => setFilterMode('missingDocs')}
                className={`flex-1 py-1 px-1.5 text-[10px] font-semibold rounded border ${
                  filterMode === 'missingDocs' ? 'bg-ledger text-white border-ledger' : 'bg-paper-card text-ink-secondary border-paper-line'
                }`}
              >
                Missing Docs
              </button>
              <button
                onClick={() => setFilterMode('all')}
                className={`flex-1 py-1 px-1.5 text-[10px] font-semibold rounded border ${
                  filterMode === 'all' ? 'bg-ledger text-white border-ledger' : 'bg-paper-card text-ink-secondary border-paper-line'
                }`}
              >
                All ({clients.length})
              </button>
            </div>

            {/* Client List */}
            <div className="flex-1 overflow-y-auto space-y-1 pr-1">
              {queueClients.map(c => {
                const isSelected = activeClient?.id === c.id;
                const dues = getIndianTaxDueDates(c);
                const nearest = dues[0];
                const pendingDocs = (c.documents || []).filter(d => !d.received).length;

                return (
                  <div
                    key={c.id}
                    onClick={() => setSelectedClient(c)}
                    className={`p-2 rounded border text-left cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-brass-bg border-ledger font-semibold'
                        : 'bg-paper-card border-paper-line hover:border-brass'
                    }`}
                  >
                    <div className="text-xs text-ink truncate">{c.name}</div>
                    <div className="flex justify-between items-center text-[10px] text-ink-muted mt-0.5">
                      <span>{nearest ? `${nearest.type} (${formatDateDisplay(nearest.date)})` : 'No date'}</span>
                      <span className={pendingDocs > 0 ? 'text-rose-600 font-bold' : 'text-emerald-600 font-bold'}>
                        {pendingDocs > 0 ? `${pendingDocs} missing` : 'Ready'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

          </div>

          {/* Right: Message Composer & Live Preview */}
          <div className="md:col-span-2 p-4 flex flex-col space-y-3 overflow-y-auto bg-paper-card">
            
            {activeClient ? (
              <>
                {/* Tone selector */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-paper-line pb-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <span>Message Tone:</span>
                    {(['professional', 'urgent', 'hindi'] as ReminderTone[]).map(t => (
                      <button
                        key={t}
                        onClick={() => setTone(t)}
                        className={`px-2.5 py-1 rounded text-xs capitalize border ${
                          tone === t
                            ? 'bg-ledger text-white border-ledger'
                            : 'bg-paper border-paper-line text-ink-secondary hover:text-ink'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>

                  <div className="text-xs font-mono text-ink-secondary">
                    WhatsApp: <strong>{activeClient.phone || 'No phone set'}</strong>
                  </div>
                </div>

                {/* Optional custom note */}
                <div>
                  <input
                    type="text"
                    value={customNote}
                    onChange={(e) => setCustomNote(e.target.value)}
                    placeholder="Add an optional custom note (e.g. Please also send purchase invoices from Vendor XYZ)..."
                    className="w-full px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:border-brass"
                  />
                </div>

                {/* WhatsApp Chat Preview */}
                <div className="flex-1 bg-[#EFEAE2] p-4 rounded-lg border border-[#D1D7DB] font-sans text-xs text-[#111B21] leading-relaxed whitespace-pre-wrap shadow-inner relative">
                  <div className="absolute top-2 right-2 px-2 py-0.5 bg-black/10 rounded text-[10px] font-mono text-ink-muted">
                    WhatsApp Preview
                  </div>
                  {message}
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <button
                    onClick={handleOpenWhatsApp}
                    className="py-2.5 px-4 bg-[#25D366] hover:bg-[#1EBE5D] text-white font-bold rounded text-xs flex items-center justify-center gap-2 shadow-sm transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>Launch WhatsApp Chat ({activeClient.phone || 'No Phone'})</span>
                  </button>

                  <button
                    onClick={handleCopy}
                    className="py-2.5 px-4 bg-paper-subtle hover:bg-brass-bg border border-paper-line hover:border-brass text-ink font-semibold rounded text-xs flex items-center justify-center gap-2 transition-colors"
                  >
                    <Copy className="w-4 h-4 text-ledger" />
                    <span>{copied ? 'Copied to Clipboard! ✅' : 'Copy Message Text'}</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="p-8 text-center text-ink-muted text-xs">
                Select a client from the left list to compose their reminder.
              </div>
            )}

          </div>

        </div>

      </div>
    </div>
  );
};
