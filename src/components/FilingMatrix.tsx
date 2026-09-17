import React from 'react';
import { CheckCircle2, Clock, FileText, CreditCard, Send } from 'lucide-react';
import { Client, FilingStage } from '../types';
import { formatDateIso } from '../utils/taxEngine';

interface FilingMatrixProps {
  client: Client;
  onUpdateClient: (updated: Client) => void;
}

export const FilingMatrix: React.FC<FilingMatrixProps> = ({ client, onUpdateClient }) => {
  const months = [
    { key: "2026-03", name: "March 2026", q: "Q4" },
    { key: "2026-02", name: "February 2026", q: "Q4" },
    { key: "2026-01", name: "January 2026", q: "Q4" },
    { key: "2025-12", name: "December 2025", q: "Q3" },
    { key: "2025-11", name: "November 2025", q: "Q3" },
    { key: "2025-10", name: "October 2025", q: "Q3" },
    { key: "2025-09", name: "September 2025", q: "Q2" },
    { key: "2025-08", name: "August 2025", q: "Q2" },
    { key: "2025-07", name: "July 2025", q: "Q2" },
    { key: "2025-06", name: "June 2025", q: "Q1" },
    { key: "2025-05", name: "May 2025", q: "Q1" },
    { key: "2025-04", name: "April 2025", q: "Q1" }
  ];

  const getNextStage = (current?: FilingStage): FilingStage => {
    const sequence: FilingStage[] = ['pending', 'received', 'draft', 'paid', 'filed'];
    const idx = sequence.indexOf(current || 'pending');
    return sequence[(idx + 1) % sequence.length];
  };

  const handleStageClick = (period: string, type: 'gstr1' | 'gstr3b') => {
    const history = { ...(client.filingHistory || {}) };
    const periodRec = { ...(history[period] || {}) };
    const currentRec = { ...(periodRec[type] || { stage: 'pending' as FilingStage }) };

    const nextStage = getNextStage(currentRec.stage);
    currentRec.stage = nextStage;

    if (nextStage === 'filed' && !currentRec.filedDate) {
      currentRec.filedDate = formatDateIso(new Date());
    }

    periodRec[type] = currentRec;
    history[period] = periodRec;

    onUpdateClient({
      ...client,
      filingHistory: history,
      updatedAt: new Date().toISOString()
    });
  };

  const handleArnChange = (period: string, arn: string) => {
    const history = { ...(client.filingHistory || {}) };
    const periodRec = { ...(history[period] || {}) };
    const g3b = { ...(periodRec.gstr3b || { stage: 'pending' as FilingStage }) };

    g3b.arn = arn.trim();
    periodRec.gstr3b = g3b;
    history[period] = periodRec;

    onUpdateClient({
      ...client,
      filingHistory: history,
      updatedAt: new Date().toISOString()
    });
  };

  const handleTaxChange = (period: string, tax: number) => {
    const history = { ...(client.filingHistory || {}) };
    const periodRec = { ...(history[period] || {}) };
    const g3b = { ...(periodRec.gstr3b || { stage: 'pending' as FilingStage }) };

    g3b.taxPaid = tax;
    periodRec.gstr3b = g3b;
    history[period] = periodRec;

    onUpdateClient({
      ...client,
      filingHistory: history,
      updatedAt: new Date().toISOString()
    });
  };

  const handleDateChange = (period: string, date: string) => {
    const history = { ...(client.filingHistory || {}) };
    const periodRec = { ...(history[period] || {}) };
    const g3b = { ...(periodRec.gstr3b || { stage: 'pending' as FilingStage }) };

    g3b.filedDate = date;
    periodRec.gstr3b = g3b;
    history[period] = periodRec;

    onUpdateClient({
      ...client,
      filingHistory: history,
      updatedAt: new Date().toISOString()
    });
  };

  const renderStageButton = (stage: FilingStage = 'pending', onClick: () => void) => {
    switch (stage) {
      case 'received':
        return (
          <button onClick={onClick} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-300 hover:bg-amber-100 transition-colors">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            <span>Docs In-Hand</span>
          </button>
        );
      case 'draft':
        return (
          <button onClick={onClick} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold bg-sky-50 text-sky-800 border border-sky-300 hover:bg-sky-100 transition-colors">
            <FileText className="w-3.5 h-3.5 text-sky-600" />
            <span>Draft Ready</span>
          </button>
        );
      case 'paid':
        return (
          <button onClick={onClick} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-300 hover:bg-teal-100 transition-colors">
            <CreditCard className="w-3.5 h-3.5 text-teal-600" />
            <span>Challan Paid</span>
          </button>
        );
      case 'filed':
        return (
          <button onClick={onClick} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100 transition-colors">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Filed (ARN)</span>
          </button>
        );
      default:
        return (
          <button onClick={onClick} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-300 hover:bg-rose-100 transition-colors">
            <Send className="w-3.5 h-3.5 text-rose-500" />
            <span>Docs Pending</span>
          </button>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Workflow Legend */}
      <div className="p-3 bg-paper-subtle rounded border border-paper-line flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <strong className="text-ink">1-Click Status Progression:</strong>
          <span className="text-rose-700 font-medium">1. Docs Pending</span> &rarr;
          <span className="text-amber-700 font-medium">2. Docs Received</span> &rarr;
          <span className="text-sky-700 font-medium">3. Draft Ready</span> &rarr;
          <span className="text-teal-700 font-medium">4. Challan Paid</span> &rarr;
          <span className="text-emerald-700 font-bold">5. Filed</span>
        </div>
        <span className="text-ink-muted">Click any badge in the table to advance status</span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto border border-paper-line rounded bg-paper-card shadow-xs">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-paper-subtle border-b border-paper-line text-ink-secondary uppercase tracking-wider text-[11px]">
              <th className="p-3">Period</th>
              <th className="p-3">GSTR-1 / Outward</th>
              <th className="p-3">GSTR-3B / Return</th>
              <th className="p-3">Tax Paid (₹)</th>
              <th className="p-3">GSTR-3B ARN Reference</th>
              <th className="p-3">Filing Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-paper-line">
            {months.map(m => {
              const rec = client.filingHistory?.[m.key] || {};
              const g1 = rec.gstr1 || { stage: 'pending' as FilingStage };
              const g3b = rec.gstr3b || { stage: 'pending' as FilingStage };

              return (
                <tr key={m.key} className="hover:bg-brass-bg/50 transition-colors">
                  <td className="p-3 whitespace-nowrap">
                    <div className="font-semibold text-ink">{m.name}</div>
                    <div className="text-[10px] text-ink-muted">{m.q}</div>
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    {renderStageButton(g1.stage, () => handleStageClick(m.key, 'gstr1'))}
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    {renderStageButton(g3b.stage, () => handleStageClick(m.key, 'gstr3b'))}
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    <input
                      type="number"
                      value={g3b.taxPaid || ''}
                      onChange={(e) => handleTaxChange(m.key, parseFloat(e.target.value) || 0)}
                      placeholder="0"
                      className="w-24 px-2 py-1 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
                    />
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    <input
                      type="text"
                      value={g3b.arn || ''}
                      onChange={(e) => handleArnChange(m.key, e.target.value)}
                      placeholder="e.g. AA27..."
                      className="w-36 font-mono px-2 py-1 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
                    />
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    <input
                      type="date"
                      value={g3b.filedDate || ''}
                      onChange={(e) => handleDateChange(m.key, e.target.value)}
                      className="w-32 px-2 py-1 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
