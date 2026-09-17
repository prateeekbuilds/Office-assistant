import React, { useState, useEffect } from 'react';
import { X, Building2 } from 'lucide-react';
import { Client, GSTScheme, ITRCategory, BillingStatus } from '../types';
import { GST_STATES, PAN_ENTITY_TYPES, DEFAULT_CHECKLIST_TEMPLATES } from '../utils/taxEngine';

interface ClientModalProps {
  isOpen: boolean;
  editingClient?: Client | null;
  onSave: (clientData: Partial<Client>) => void;
  onClose: () => void;
}

export const ClientModal: React.FC<ClientModalProps> = ({
  isOpen,
  editingClient,
  onSave,
  onClose
}) => {
  const [name, setName] = useState('');
  const [tradeName, setTradeName] = useState('');
  const [gstin, setGstin] = useState('');
  const [pan, setPan] = useState('');
  const [stateCode, setStateCode] = useState('');
  const [gstScheme, setGstScheme] = useState<GSTScheme>('Regular-Monthly');
  const [itrCategory, setItrCategory] = useState<ITRCategory>('ITR-3/4 (Non-Audit)');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [feeAmount, setFeeAmount] = useState<number>(2500);
  const [paymentStatus, setPaymentStatus] = useState<BillingStatus>('pending');
  const [portalUserId, setPortalUserId] = useState('');
  const [notes, setNotes] = useState('');
  const [templateKey, setTemplateKey] = useState<keyof typeof DEFAULT_CHECKLIST_TEMPLATES>('gst_regular');

  useEffect(() => {
    if (editingClient) {
      setName(editingClient.name || '');
      setTradeName(editingClient.tradeName || '');
      setGstin(editingClient.gstin || '');
      setPan(editingClient.pan || '');
      setStateCode(editingClient.stateCode || '');
      setGstScheme(editingClient.gstScheme || 'Regular-Monthly');
      setItrCategory(editingClient.itrCategory || 'ITR-3/4 (Non-Audit)');
      setContactPerson(editingClient.contactPerson || '');
      setPhone(editingClient.phone || '');
      setEmail(editingClient.email || '');
      setFeeAmount(editingClient.feeAmount || 2500);
      setPaymentStatus(editingClient.paymentStatus || 'pending');
      setPortalUserId(editingClient.portalUserId || '');
      setNotes(editingClient.notes || '');
    } else {
      setName('');
      setTradeName('');
      setGstin('');
      setPan('');
      setStateCode('');
      setGstScheme('Regular-Monthly');
      setItrCategory('ITR-3/4 (Non-Audit)');
      setContactPerson('');
      setPhone('');
      setEmail('');
      setFeeAmount(2500);
      setPaymentStatus('pending');
      setPortalUserId('');
      setNotes('');
    }
  }, [editingClient, isOpen]);

  if (!isOpen) return null;

  const handleGstinChange = (val: string) => {
    const upper = val.trim().toUpperCase();
    setGstin(upper);

    if (upper.length >= 2) {
      const code = upper.substring(0, 2);
      if (GST_STATES[code]) setStateCode(code);
    }
    if (upper.length >= 12 && !pan) {
      setPan(upper.substring(2, 12));
    }
  };

  const handlePanChange = (val: string) => {
    setPan(val.trim().toUpperCase());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim() || !pan.trim()) {
      alert("Business Legal Name and PAN are mandatory fields.");
      return;
    }

    const payload: Partial<Client> = {
      name: name.trim(),
      tradeName: tradeName.trim(),
      gstin: gstin.trim(),
      pan: pan.trim(),
      stateCode: stateCode || (gstin.length >= 2 ? gstin.substring(0, 2) : ''),
      gstScheme,
      itrCategory,
      contactPerson: contactPerson.trim(),
      phone: phone.trim(),
      email: email.trim(),
      feeAmount,
      paymentStatus,
      portalUserId: portalUserId.trim(),
      notes: notes.trim()
    };

    if (!editingClient) {
      const template = DEFAULT_CHECKLIST_TEMPLATES[templateKey] || DEFAULT_CHECKLIST_TEMPLATES.gst_regular;
      payload.documents = template.map(docName => ({
        id: 'doc_' + Math.random().toString(36).slice(2, 8),
        name: docName,
        received: false
      }));
      payload.filingHistory = {};
      payload.createdAt = new Date().toISOString();
    }

    payload.updatedAt = new Date().toISOString();

    onSave(payload);
    onClose();
  };

  const panEntity = pan.length >= 4 ? PAN_ENTITY_TYPES[pan.charAt(3)] : '';

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-paper-card border border-paper-line rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="p-4 bg-paper-subtle border-b-2 border-ledger flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-ledger" />
            <h2 className="font-serif font-bold text-ink text-base">
              {editingClient ? `Edit Master: ${editingClient.name}` : 'New Client Master Entry'}
            </h2>
          </div>
          <button onClick={onClose} className="text-ink-muted hover:text-ink p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto flex-1 space-y-4 text-xs">
          
          {/* Section 1 */}
          <div>
            <div className="font-serif font-bold text-ledger text-xs uppercase tracking-wider pb-1 border-b border-paper-line mb-3">
              1. Business Legal Identity
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="font-semibold text-ink block mb-1">Business Legal Name *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rameshwaram Traders LLP"
                  className="w-full px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
                  required
                />
              </div>
              <div>
                <label className="font-semibold text-ink block mb-1">Trade / Branch Name</label>
                <input
                  type="text"
                  value={tradeName}
                  onChange={(e) => setTradeName(e.target.value)}
                  placeholder="e.g. Rameshwaram Mart"
                  className="w-full px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
              <div>
                <label className="font-semibold text-ink block mb-1">GSTIN (15-digit)</label>
                <input
                  type="text"
                  value={gstin}
                  onChange={(e) => handleGstinChange(e.target.value)}
                  maxLength={15}
                  placeholder="27ABCDE1234F1Z5"
                  className="w-full font-mono uppercase px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
                />
              </div>
              <div>
                <label className="font-semibold text-ink block mb-1">PAN (10-digit) *</label>
                <input
                  type="text"
                  value={pan}
                  onChange={(e) => handlePanChange(e.target.value)}
                  maxLength={10}
                  placeholder="ABCDE1234F"
                  className="w-full font-mono uppercase px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
                  required
                />
                {panEntity && (
                  <span className="text-[10px] text-brass-dark font-medium block mt-0.5">
                    {panEntity}
                  </span>
                )}
              </div>
              <div>
                <label className="font-semibold text-ink block mb-1">State / Jurisdiction</label>
                <select
                  value={stateCode}
                  onChange={(e) => setStateCode(e.target.value)}
                  className="w-full px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
                >
                  <option value="">Select State</option>
                  {Object.entries(GST_STATES).map(([code, info]) => (
                    <option key={code} value={code}>
                      {code} - {info.name} (Cat {info.cat})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Section 2 */}
          <div>
            <div className="font-serif font-bold text-ledger text-xs uppercase tracking-wider pb-1 border-b border-paper-line mb-3">
              2. Filing Scheme &amp; Contact
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="font-semibold text-ink block mb-1">GST Scheme</label>
                <select
                  value={gstScheme}
                  onChange={(e) => setGstScheme(e.target.value as any)}
                  className="w-full px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
                >
                  <option value="Regular-Monthly">Regular (Monthly 3B/GSTR-1)</option>
                  <option value="QRMP-Quarterly">QRMP (Quarterly 3B/GSTR-1 + IFF)</option>
                  <option value="Composition">Composition (CMP-08 / GSTR-4)</option>
                  <option value="Non-GST">Non-GST / Unregistered</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-ink block mb-1">ITR Category</label>
                <select
                  value={itrCategory}
                  onChange={(e) => setItrCategory(e.target.value as any)}
                  className="w-full px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
                >
                  <option value="ITR-1/2 (Salaried)">ITR-1 / 2 (Salaried / Capital Gains)</option>
                  <option value="ITR-3/4 (Non-Audit)">ITR-3 / 4 (Presumptive 44AD/ADA / Non-Audit)</option>
                  <option value="ITR-Audit (44AB)">Tax Audit Case (Sec 44AB - Due Oct 31)</option>
                  <option value="ITR-6 (Company)">ITR-6 (Private Ltd / Company)</option>
                  <option value="ITR-5 (Firm/LLP)">ITR-5 (Partnership Firm / LLP)</option>
                  <option value="ITR-7 (Trust)">ITR-7 (Trust / Society / Sec 8)</option>
                </select>
              </div>
              {!editingClient && (
                <div>
                  <label className="font-semibold text-ink block mb-1">Default Document Checklist</label>
                  <select
                    value={templateKey}
                    onChange={(e) => setTemplateKey(e.target.value as any)}
                    className="w-full px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
                  >
                    <option value="gst_regular">Monthly GST Regular</option>
                    <option value="gst_qrmp">QRMP Quarterly</option>
                    <option value="gst_composition">Composition</option>
                    <option value="itr_salaried">ITR Salaried</option>
                    <option value="itr_business">ITR Business</option>
                  </select>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
              <div>
                <label className="font-semibold text-ink block mb-1">Contact Person</label>
                <input
                  type="text"
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  placeholder="e.g. Ramesh Kumar"
                  className="w-full px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
                />
              </div>
              <div>
                <label className="font-semibold text-ink block mb-1">Mobile / WhatsApp No. *</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 9820012345"
                  className="w-full font-mono px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
                  required
                />
              </div>
              <div>
                <label className="font-semibold text-ink block mb-1">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="client@example.com"
                  className="w-full px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
                />
              </div>
            </div>
          </div>

          {/* Section 3 */}
          <div>
            <div className="font-serif font-bold text-ledger text-xs uppercase tracking-wider pb-1 border-b border-paper-line mb-3">
              3. Fee Billing &amp; Portal Credentials
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="font-semibold text-ink block mb-1">Professional Fee (₹ / period)</label>
                <input
                  type="number"
                  value={feeAmount}
                  onChange={(e) => setFeeAmount(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
                />
              </div>
              <div>
                <label className="font-semibold text-ink block mb-1">Billing Status</label>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as any)}
                  className="w-full px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
                >
                  <option value="paid">Paid ✅</option>
                  <option value="pending">Pending ⏳</option>
                  <option value="overdue">Overdue ⚠️</option>
                  <option value="pro-bono">Complimentary</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-ink block mb-1">Portal User ID (Confidential)</label>
                <input
                  type="text"
                  value={portalUserId}
                  onChange={(e) => setPortalUserId(e.target.value)}
                  placeholder="e.g. ramesh_gst"
                  className="w-full font-mono px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
                />
              </div>
            </div>

            <div className="mt-3">
              <label className="font-semibold text-ink block mb-1">Permanent Office Notes</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. LUT valid for FY 25-26. Regular inter-state supply to Gujarat."
                rows={2}
                className="w-full px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2 border-t border-paper-line">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-paper-card border border-paper-line text-ink rounded text-xs hover:border-brass font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-ledger hover:bg-ledger-dark text-white rounded text-xs font-semibold shadow-xs"
            >
              {editingClient ? 'Update Master Record' : 'Save to Register'}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
