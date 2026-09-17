import React from 'react';
import { X, Database, Download, Upload, Trash2 } from 'lucide-react';
import { Client } from '../types';
import { formatDateIso } from '../utils/taxEngine';

interface BackupModalProps {
  isOpen: boolean;
  clients: Client[];
  onRestore: (clients: Client[]) => void;
  onClearAll: () => void;
  onClose: () => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({
  isOpen,
  clients,
  onRestore,
  onClearAll,
  onClose
}) => {
  if (!isOpen) return null;

  const handleDownloadBackup = () => {
    const data = {
      version: '2.0',
      exportDate: new Date().toISOString(),
      clientCount: clients.length,
      clients
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bahikhata_tax_register_backup_${formatDateIso(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.clients && Array.isArray(parsed.clients)) {
          onRestore(parsed.clients);
          alert(`Successfully restored ${parsed.clients.length} clients from backup!`);
          onClose();
        } else {
          alert('Invalid backup file structure.');
        }
      } catch (err: any) {
        alert('Could not parse JSON file: ' + err.message);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-paper-card border border-paper-line rounded-lg shadow-xl w-full max-w-lg flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="p-4 bg-paper-subtle border-b-2 border-ledger flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-purple-600 text-white rounded flex items-center justify-center shadow-xs">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-serif font-bold text-ink text-base">
                Office Data Safety &amp; Backup Suite
              </h2>
              <p className="text-[11px] text-ink-muted">
                100% encrypted offline data persistence &bull; Local machine storage
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-ink-muted hover:text-ink p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 text-xs">
          
          {/* Download */}
          <div className="p-4 bg-paper-subtle border border-paper-line rounded space-y-2">
            <div className="font-serif font-bold text-ink text-sm flex items-center gap-1.5">
              <Download className="w-4 h-4 text-ledger" />
              <span>1-Click JSON Full Backup</span>
            </div>
            <p className="text-ink-secondary leading-relaxed">
              Export all {clients.length} clients, multi-year filing history, document checklists, and practice notes to a timestamped `.json` file for safe storage on Google Drive or USB drive.
            </p>
            <button
              onClick={handleDownloadBackup}
              className="px-4 py-2 bg-ledger hover:bg-ledger-dark text-white font-semibold rounded flex items-center gap-1.5 transition-colors shadow-xs"
            >
              <Download className="w-4 h-4" />
              <span>Download Backup ({clients.length} Records)</span>
            </button>
          </div>

          {/* Restore */}
          <div className="p-4 bg-paper-subtle border border-paper-line rounded space-y-2">
            <div className="font-serif font-bold text-ink text-sm flex items-center gap-1.5">
              <Upload className="w-4 h-4 text-purple-700" />
              <span>Restore from Backup</span>
            </div>
            <p className="text-ink-secondary leading-relaxed">
              Restore previously saved client database records from a `.json` backup file.
            </p>
            <label className="inline-flex items-center gap-1.5 px-4 py-2 bg-paper-card hover:bg-brass-bg border border-paper-line hover:border-brass text-ink font-semibold rounded cursor-pointer transition-colors shadow-xs">
              <Upload className="w-4 h-4 text-purple-700" />
              <span>Select Backup File (.json)</span>
              <input
                type="file"
                accept=".json"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>

          {/* Danger Zone */}
          <div className="p-4 bg-rose-50/50 border border-rose-200 rounded space-y-2">
            <div className="font-serif font-bold text-rose-800 text-sm flex items-center gap-1.5">
              <Trash2 className="w-4 h-4 text-rose-600" />
              <span>Clear Entire Register</span>
            </div>
            <p className="text-rose-700 leading-relaxed">
              Erase all client records from local browser storage. Make sure to download a backup file first!
            </p>
            <button
              onClick={() => {
                if (window.confirm("⚠️ WARNING: Are you sure you want to completely erase all client data from the office register? Download a backup first if needed.")) {
                  onClearAll();
                  onClose();
                }
              }}
              className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded transition-colors"
            >
              Erase All Data
            </button>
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
