import React, { useState } from 'react';
import { X, Settings, Building } from 'lucide-react';
import { OfficeSettings } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  settings: OfficeSettings;
  onSaveSettings: (settings: OfficeSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  settings,
  onSaveSettings,
  onClose
}) => {
  const [formData, setFormData] = useState<OfficeSettings>(settings);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(formData);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-paper-card border border-paper-line rounded-lg shadow-xl w-full max-w-lg flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="p-4 bg-paper-subtle border-b-2 border-ledger flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building className="w-5 h-5 text-ledger" />
            <div>
              <h2 className="font-serif font-bold text-ink text-base">
                Tax Office &amp; CA Letterhead Settings
              </h2>
              <p className="text-[11px] text-ink-muted">
                Configure your office name, practitioner credentials, and invoice UPI ID
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-ink-muted hover:text-ink p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-3 text-xs">
          
          <div>
            <label className="font-semibold text-ink block mb-1">Tax Office / Firm Name *</label>
            <input
              type="text"
              value={formData.officeName}
              onChange={(e) => setFormData({ ...formData, officeName: e.target.value })}
              className="w-full px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-ink block mb-1">Practitioner Name *</label>
              <input
                type="text"
                value={formData.practitionerName}
                onChange={(e) => setFormData({ ...formData, practitionerName: e.target.value })}
                className="w-full px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
                required
              />
            </div>
            <div>
              <label className="font-semibold text-ink block mb-1">Designation</label>
              <input
                type="text"
                value={formData.designation}
                onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                placeholder="e.g. Chartered Accountant / Advocate"
                className="w-full px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-ink block mb-1">ICAI / Bar / Reg No.</label>
              <input
                type="text"
                value={formData.memNumber || ''}
                onChange={(e) => setFormData({ ...formData, memNumber: e.target.value })}
                placeholder="e.g. M.No. 123456"
                className="w-full px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
              />
            </div>
            <div>
              <label className="font-semibold text-ink block mb-1">Bank UPI VPA ID (For Invoices)</label>
              <input
                type="text"
                value={formData.upiId || ''}
                onChange={(e) => setFormData({ ...formData, upiId: e.target.value })}
                placeholder="e.g. myoffice@upi"
                className="w-full px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass font-mono"
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-ink block mb-1">Office Address</label>
            <input
              type="text"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              className="w-full px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-ink block mb-1">Office Phone / WhatsApp</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass font-mono"
              />
            </div>
            <div>
              <label className="font-semibold text-ink block mb-1">Office Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2 border-t border-paper-line">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-paper-card border border-paper-line text-ink rounded text-xs hover:border-brass"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-ledger hover:bg-ledger-dark text-white rounded text-xs font-semibold shadow-xs"
            >
              Save Settings
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
