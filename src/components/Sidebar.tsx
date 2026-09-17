import React, { useState } from 'react';
import { 
  Search, 
  Plus, 
  X, 
  Printer, 
  Layers, 
  CheckCircle2, 
  Clock, 
  AlertCircle 
} from 'lucide-react';
import { Client } from '../types';
import { getIndianTaxDueDates } from '../utils/taxEngine';

interface SidebarProps {
  clients: Client[];
  selectedClientId: string | null;
  onSelectClient: (id: string) => void;
  onNewClient: () => void;
  onLoadSamples: () => void;
  onPrintSummary: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  clients,
  selectedClientId,
  onSelectClient,
  onNewClient,
  onLoadSamples,
  onPrintSummary
}) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<string>('all');

  // Filter clients
  const filtered = clients.filter(c => {
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchName = (c.name || '').toLowerCase().includes(q);
      const matchTrade = (c.tradeName || '').toLowerCase().includes(q);
      const matchGstin = (c.gstin || '').toLowerCase().includes(q);
      const matchPan = (c.pan || '').toLowerCase().includes(q);
      const matchPhone = (c.phone || '').toLowerCase().includes(q);
      if (!matchName && !matchTrade && !matchGstin && !matchPan && !matchPhone) return false;
    }

    const dues = getIndianTaxDueDates(c);
    const nearest = dues[0];

    if (filter === 'dueSoon') {
      return nearest && nearest.days >= 0 && nearest.days <= 7;
    }
    if (filter === 'overdue') {
      return nearest && nearest.days < 0;
    }
    if (filter === 'docsPending') {
      return (c.documents || []).some(d => !d.received);
    }
    if (filter === 'monthly') return c.gstScheme === 'Regular-Monthly';
    if (filter === 'qrmp') return c.gstScheme === 'QRMP-Quarterly';
    if (filter === 'composition') return c.gstScheme === 'Composition';
    if (filter === 'itr') return c.gstScheme === 'Non-GST';

    return true;
  });

  return (
    <aside className="w-full md:w-80 lg:w-96 bg-paper-subtle border-r border-paper-line flex flex-col h-[calc(100vh-102px)] sticky top-0">
      
      {/* Sidebar Header */}
      <div className="p-3.5 pb-2 flex items-center justify-between gap-2 border-b border-paper-line bg-paper-card">
        <div className="flex items-center gap-2">
          <h2 className="font-serif font-bold text-ink text-base">Client Register</h2>
          <span className="bg-ledger-soft text-ledger text-xs font-bold px-2 py-0.5 rounded-full border border-ledger-light/30">
            {filtered.length} / {clients.length}
          </span>
        </div>
        <button
          onClick={onNewClient}
          className="bg-ledger hover:bg-ledger-dark text-white px-2.5 py-1.5 rounded text-xs font-semibold flex items-center gap-1 transition-colors shadow-sm"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Client</span>
        </button>
      </div>

      {/* Filter Pills */}
      <div className="px-3 pt-2 pb-1 flex gap-1.5 overflow-x-auto whitespace-nowrap scrollbar-none">
        {[
          { id: 'all', label: 'All' },
          { id: 'dueSoon', label: 'Due ≤ 7d' },
          { id: 'overdue', label: 'Overdue' },
          { id: 'docsPending', label: 'Docs Missing' },
          { id: 'monthly', label: 'Monthly' },
          { id: 'qrmp', label: 'QRMP' },
          { id: 'composition', label: 'Comp' },
          { id: 'itr', label: 'ITR Only' }
        ].map(p => (
          <button
            key={p.id}
            onClick={() => setFilter(p.id)}
            className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
              filter === p.id
                ? 'bg-ledger text-white border-ledger shadow-xs'
                : 'bg-paper-card text-ink-secondary border-paper-line hover:border-brass hover:text-ink'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Search Input */}
      <div className="px-3 py-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-ink-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Name, GSTIN, PAN, Phone..."
            className="w-full pl-8 pr-7 py-1.5 bg-paper-card border border-paper-line rounded text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:border-brass focus:ring-1 focus:ring-brass"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-2 text-ink-muted hover:text-ink"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Client List */}
      <div className="flex-1 overflow-y-auto px-2 space-y-1.5 pb-3">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-ink-muted text-xs">
            No matching clients found.<br />
            Try clearing search or filter.
          </div>
        ) : (
          filtered.map(client => {
            const isSelected = client.id === selectedClientId;
            const dues = getIndianTaxDueDates(client);
            const nearest = dues[0];
            const docs = client.documents || [];
            const receivedCount = docs.filter(d => d.received).length;

            let schemeBadge = 'bg-blue-100 text-blue-800';
            let schemeLabel = 'REG';
            if (client.gstScheme === 'QRMP-Quarterly') { schemeBadge = 'bg-purple-100 text-purple-800'; schemeLabel = 'QRMP'; }
            else if (client.gstScheme === 'Composition') { schemeBadge = 'bg-amber-100 text-amber-800'; schemeLabel = 'COMP'; }
            else if (client.gstScheme === 'Non-GST') { schemeBadge = 'bg-emerald-100 text-emerald-800'; schemeLabel = 'ITR'; }

            return (
              <div
                key={client.id}
                onClick={() => onSelectClient(client.id)}
                className={`p-2.5 rounded border text-left cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-brass-bg border-l-4 border-l-ledger border-paper-line shadow-sm'
                    : 'bg-paper-card border-paper-line hover:border-l-4 hover:border-l-brass hover:bg-paper-subtle'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5 mb-1">
                  <span className="font-serif font-semibold text-ink text-sm truncate flex-1">
                    {client.name}
                  </span>
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded tracking-wider ${schemeBadge}`}>
                    {schemeLabel}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-ink-secondary mb-1">
                  <span className="font-mono text-[11px] text-ink-muted">
                    {client.gstin || client.pan}
                  </span>

                  {nearest && (
                    <span className="flex items-center gap-1 text-[11px] font-medium">
                      {nearest.status === 'overdue' && <AlertCircle className="w-3 h-3 text-red-600" />}
                      {nearest.status === 'due-soon' && <Clock className="w-3 h-3 text-amber-600" />}
                      {nearest.status === 'ok' && <CheckCircle2 className="w-3 h-3 text-green-600" />}
                      <span className={nearest.status === 'overdue' ? 'text-red-700 font-bold' : (nearest.status === 'due-soon' ? 'text-amber-700 font-semibold' : 'text-ink-secondary')}>
                        {nearest.days < 0 ? `${Math.abs(nearest.days)}d Overdue` : `Due in ${nearest.days}d`}
                      </span>
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between text-[10px] text-ink-muted border-t border-paper-line/60 pt-1">
                  <span>Docs: {receivedCount}/{docs.length}</span>
                  <span>Fee: {client.paymentStatus === 'paid' ? '✅ Paid' : '⏳ Pending'}</span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Sidebar Footer */}
      <div className="p-2 border-t border-paper-line bg-paper flex gap-2">
        <button
          onClick={onLoadSamples}
          className="flex-1 py-1.5 px-2 bg-paper-card hover:bg-brass-bg border border-paper-line hover:border-brass rounded text-xs text-ink-secondary hover:text-ink flex items-center justify-center gap-1 transition-colors"
        >
          <Layers className="w-3.5 h-3.5 text-brass" />
          <span>Load Samples</span>
        </button>
        <button
          onClick={onPrintSummary}
          className="flex-1 py-1.5 px-2 bg-paper-card hover:bg-brass-bg border border-paper-line hover:border-brass rounded text-xs text-ink-secondary hover:text-ink flex items-center justify-center gap-1 transition-colors"
        >
          <Printer className="w-3.5 h-3.5 text-ledger" />
          <span>Print Ledger</span>
        </button>
      </div>

    </aside>
  );
};
