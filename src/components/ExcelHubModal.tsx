import React, { useState } from 'react';
import { X, FileSpreadsheet, Upload, Download, CheckCircle2 } from 'lucide-react';
import { Client } from '../types';
import { 
  exportClientsToExcel, 
  exportFilingMatrixToExcel, 
  parseClientsFromExcel 
} from '../utils/excel';

interface ExcelHubModalProps {
  isOpen: boolean;
  clients: Client[];
  onImportClients: (newClients: Partial<Client>[]) => void;
  onClose: () => void;
}

export const ExcelHubModal: React.FC<ExcelHubModalProps> = ({
  isOpen,
  clients,
  onImportClients,
  onClose
}) => {
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    setImportResult(null);

    try {
      const parsed = await parseClientsFromExcel(file);
      onImportClients(parsed);
      setImportResult(`Successfully imported ${parsed.length} clients from "${file.name}"! ✅`);
    } catch (err: any) {
      setImportResult(`Error importing Excel file: ${err.message || err}`);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-paper-card border border-paper-line rounded-lg shadow-xl w-full max-w-xl flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="p-4 bg-paper-subtle border-b-2 border-ledger flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-emerald-600 text-white rounded flex items-center justify-center shadow-xs">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-serif font-bold text-ink text-base">
                Excel &amp; Tally Data Hub
              </h2>
              <p className="text-[11px] text-ink-muted">
                Bulk import client master registers &amp; export multi-period return matrixes (.xlsx)
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-ink-muted hover:text-ink p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 text-xs">
          
          {/* Card 1: Bulk Import */}
          <div className="p-4 bg-paper-subtle border border-paper-line rounded space-y-3">
            <div className="font-serif font-bold text-ink text-sm flex items-center gap-1.5">
              <Upload className="w-4 h-4 text-emerald-700" />
              <span>Bulk Client Import (.xlsx / .csv)</span>
            </div>
            <p className="text-ink-secondary leading-relaxed">
              Upload client lists exported from Tally, Busy, or Excel spreadsheets. Auto-detects Business Names, GSTINs, PAN numbers, and filing schemes.
            </p>

            <label className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded cursor-pointer transition-colors shadow-xs">
              <Upload className="w-4 h-4" />
              <span>{importing ? 'Processing Sheet...' : 'Select Excel / CSV File'}</span>
              <input
                type="file"
                accept=".xlsx, .xls, .csv"
                onChange={handleFileUpload}
                className="hidden"
                disabled={importing}
              />
            </label>

            {importResult && (
              <div className="p-2.5 bg-paper-card border border-paper-line rounded text-ink font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{importResult}</span>
              </div>
            )}
          </div>

          {/* Card 2: Export Options */}
          <div className="p-4 bg-paper-subtle border border-paper-line rounded space-y-3">
            <div className="font-serif font-bold text-ink text-sm flex items-center gap-1.5">
              <Download className="w-4 h-4 text-ledger" />
              <span>Export Workbooks to Excel</span>
            </div>
            <p className="text-ink-secondary leading-relaxed">
              Download formatted spreadsheets with column auto-sizing for office compliance audits.
            </p>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => exportClientsToExcel(clients)}
                className="px-3.5 py-2 bg-paper-card hover:bg-brass-bg border border-paper-line hover:border-brass text-ink font-semibold rounded flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-ledger" />
                <span>Export Client Master Register ({clients.length} Clients)</span>
              </button>

              <button
                onClick={() => exportFilingMatrixToExcel(clients)}
                className="px-3.5 py-2 bg-paper-card hover:bg-brass-bg border border-paper-line hover:border-brass text-ink font-semibold rounded flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-ledger" />
                <span>Export Monthly Filing Matrix</span>
              </button>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="p-3 bg-paper-subtle border-t border-paper-line flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-paper-card hover:bg-brass-bg border border-paper-line text-ink rounded text-xs font-medium"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
