import React from 'react';
import { RefreshCw } from 'lucide-react';

interface StatutoryStripProps {
  onRefresh: () => void;
}

export const StatutoryStrip: React.FC<StatutoryStripProps> = ({ onRefresh }) => {
  const today = new Date();
  const currentMonth = today.toLocaleString('en-IN', { month: 'short' });

  const deadlines = [
    { label: `GSTR-1 (${currentMonth})`, date: '11th', desc: 'Monthly Outward Supplies', urgent: today.getDate() > 8 && today.getDate() <= 11 },
    { label: 'IFF QRMP', date: '13th', desc: 'Invoice Furnishing Facility (M1/M2)', urgent: today.getDate() > 10 && today.getDate() <= 13 },
    { label: 'GSTR-2B Statement', date: '14th', desc: 'Auto-drafted ITC Available for 3B', urgent: false },
    { label: 'CMP-08', date: '18th', desc: 'Composition Scheme Quarterly Payment', urgent: false },
    { label: `GSTR-3B Regular`, date: '20th', desc: 'Monthly Return & Tax Settlement', urgent: today.getDate() > 16 && today.getDate() <= 20 },
    { label: 'GSTR-3B QRMP Cat-1', date: '22nd', desc: 'MH, GJ, KA, TN, AP, TS, KL, GA', urgent: false },
    { label: 'GSTR-3B QRMP Cat-2', date: '24th', desc: 'DL, UP, HR, RJ, PB, WB, BR, MP', urgent: false },
    { label: 'ITR Non-Audit', date: '31st July', desc: 'Salaried & Presumptive Business', urgent: false },
    { label: 'ITR Tax Audit', date: '31st Oct', desc: 'Sec 44AB (TAR by 30th Sept)', urgent: false }
  ];

  return (
    <div className="bg-ochre-bg border-b border-paper-line px-5 py-1.5 flex items-center justify-between text-xs gap-3">
      <div className="flex items-center gap-2 whitespace-nowrap text-ochre font-semibold">
        <span className="w-2 h-2 rounded-full bg-ochre animate-ping"></span>
        <span>Statutory Indian Calendar:</span>
      </div>

      <div className="flex items-center gap-3 overflow-x-auto whitespace-nowrap scrollbar-none flex-1 py-0.5">
        {deadlines.map((item, idx) => (
          <div
            key={idx}
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs border ${
              item.urgent
                ? 'bg-red-50 border-red-300 text-red-700 font-bold animate-pulse'
                : 'bg-paper-card border-paper-line text-ink-secondary'
            }`}
          >
            <strong className="text-ink">{item.label}:</strong>
            <span>{item.date}</span>
            <span className="text-[10px] text-ink-muted">({item.desc})</span>
          </div>
        ))}
      </div>

      <button
        onClick={onRefresh}
        className="text-ink-secondary hover:text-ink p-1 hover:bg-black/5 rounded transition-colors"
        title="Refresh Dates"
      >
        <RefreshCw className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
