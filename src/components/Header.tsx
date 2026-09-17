import React from 'react';
import { 
  Calculator, 
  SearchCode, 
  Database, 
  FileSpreadsheet, 
  MessageSquareShare, 
  Moon, 
  Sun, 
  Settings, 
  AlertCircle, 
  Clock, 
  FileWarning 
} from 'lucide-react';
import { Client, OfficeSettings } from '../types';
import { getIndianTaxDueDates } from '../utils/taxEngine';

interface HeaderProps {
  clients: Client[];
  settings: OfficeSettings;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenAudit: () => void;
  onOpenCalculator: () => void;
  onOpenExcelHub: () => void;
  onOpenWhatsAppHub: () => void;
  onOpenBackup: () => void;
  onOpenSettings: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  clients,
  settings,
  theme,
  onToggleTheme,
  onOpenAudit,
  onOpenCalculator,
  onOpenExcelHub,
  onOpenWhatsAppHub,
  onOpenBackup,
  onOpenSettings
}) => {
  // Compute topbar summary counts
  let overdueCount = 0;
  let dueSoonCount = 0;
  let missingDocsCount = 0;

  clients.forEach(c => {
    const dues = getIndianTaxDueDates(c);
    const nearest = dues[0];
    if (nearest) {
      if (nearest.status === 'overdue') overdueCount++;
      else if (nearest.status === 'due-soon') dueSoonCount++;
    }
    const pendingDocs = (c.documents || []).filter(d => !d.received).length;
    if (pendingDocs > 0) missingDocsCount++;
  });

  return (
    <header className="bg-gradient-to-r from-ledger-dark to-ledger text-paper px-5 py-3 border-b-2 border-brass flex flex-wrap items-center justify-between gap-3 shadow-md z-20">
      
      {/* Brand */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 bg-brass text-ledger-dark font-serif font-bold text-xl rounded flex items-center justify-center shadow-inner">
          व
        </div>
        <div>
          <div className="font-serif font-bold text-lg text-white leading-none tracking-wide flex items-center gap-2">
            बहीखाता <span className="font-display text-xs text-brass-light tracking-widest uppercase">Register 2.0</span>
          </div>
          <div className="text-xs text-[#E6C8C0] tracking-tight">
            {settings.officeName || 'GST & ITR Office Assistant'} &bull; Tax Practice Suite
          </div>
        </div>
      </div>

      {/* Statutory Live Badges */}
      <div className="hidden md:flex items-center gap-2">
        <div className={`px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 border transition-all ${
          overdueCount > 0 
            ? 'bg-red-950/60 border-red-400 text-red-200 animate-pulse' 
            : 'bg-black/20 border-white/10 text-[#F8EFE9]'
        }`}>
          <AlertCircle className="w-3.5 h-3.5 text-red-400" />
          <span>{overdueCount} Overdue</span>
        </div>

        <div className={`px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 border transition-all ${
          dueSoonCount > 0 
            ? 'bg-amber-950/60 border-amber-400 text-amber-200' 
            : 'bg-black/20 border-white/10 text-[#F8EFE9]'
        }`}>
          <Clock className="w-3.5 h-3.5 text-amber-300" />
          <span>{dueSoonCount} Due &le; 3d</span>
        </div>

        <div className="px-2.5 py-1 rounded-full text-xs font-medium bg-black/20 border border-white/10 text-[#F8EFE9] flex items-center gap-1.5">
          <FileWarning className="w-3.5 h-3.5 text-brass-light" />
          <span>{missingDocsCount} Missing Docs</span>
        </div>
      </div>

      {/* Quick Action Tools */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={onOpenWhatsAppHub}
          className="bg-white/10 hover:bg-white/20 text-[#F8EFE9] hover:text-white px-2.5 py-1.5 rounded text-xs font-medium flex items-center gap-1.5 border border-white/20 transition-colors"
          title="WhatsApp Batch Reminder Command Center"
        >
          <MessageSquareShare className="w-3.5 h-3.5 text-green-400" />
          <span className="hidden sm:inline">WhatsApp Hub</span>
        </button>

        <button
          onClick={onOpenExcelHub}
          className="bg-white/10 hover:bg-white/20 text-[#F8EFE9] hover:text-white px-2.5 py-1.5 rounded text-xs font-medium flex items-center gap-1.5 border border-white/20 transition-colors"
          title="Excel & Tally Data Import/Export Hub"
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-300" />
          <span className="hidden sm:inline">Excel Hub</span>
        </button>

        <button
          onClick={onOpenCalculator}
          className="bg-white/10 hover:bg-white/20 text-[#F8EFE9] hover:text-white px-2.5 py-1.5 rounded text-xs font-medium flex items-center gap-1.5 border border-white/20 transition-colors"
          title="Section 47 Late Fee & Tax Calculator"
        >
          <Calculator className="w-3.5 h-3.5 text-amber-300" />
          <span className="hidden sm:inline">Calculator</span>
        </button>

        <button
          onClick={onOpenAudit}
          className="bg-white/10 hover:bg-white/20 text-[#F8EFE9] hover:text-white px-2.5 py-1.5 rounded text-xs font-medium flex items-center gap-1.5 border border-white/20 transition-colors"
          title="Offline Tax Math & Rate Sanity Checker"
        >
          <SearchCode className="w-3.5 h-3.5 text-sky-300" />
          <span className="hidden sm:inline">Audit</span>
        </button>

        <button
          onClick={onOpenBackup}
          className="bg-white/10 hover:bg-white/20 text-[#F8EFE9] hover:text-white px-2.5 py-1.5 rounded text-xs font-medium flex items-center gap-1.5 border border-white/20 transition-colors"
          title="JSON Backup & Storage Suite"
        >
          <Database className="w-3.5 h-3.5 text-purple-300" />
          <span className="hidden sm:inline">Backup</span>
        </button>

        <button
          onClick={onOpenSettings}
          className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded transition-colors"
          title="Office Settings & CA Letterhead"
        >
          <Settings className="w-4 h-4" />
        </button>

        <button
          onClick={onToggleTheme}
          className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded transition-colors"
          title="Toggle Night Ledger / Parchment Mode"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

    </header>
  );
};
