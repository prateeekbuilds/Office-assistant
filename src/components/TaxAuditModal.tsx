import React, { useState } from 'react';
import { X, CheckCircle2, AlertTriangle, Calculator, ShieldCheck } from 'lucide-react';
import { 
  calculateSection47LateFee, 
  calculateSection50Interest, 
  daysBetween, 
  formatCurrency 
} from '../utils/taxEngine';

interface TaxAuditModalProps {
  isOpen: boolean;
  initialTab?: 'math' | 'lateFee' | 'itc' | 'raw';
  onClose: () => void;
}

export const TaxAuditModal: React.FC<TaxAuditModalProps> = ({
  isOpen,
  initialTab = 'math',
  onClose
}) => {
  const [activeTab, setActiveTab] = useState<'math' | 'lateFee' | 'itc' | 'raw'>(initialTab);

  // Math checker state
  const [taxable, setTaxable] = useState<string>('100000');
  const [cgst, setCgst] = useState<string>('9000');
  const [sgst, setSgst] = useState<string>('9000');
  const [igst, setIgst] = useState<string>('0');
  const [supplyType, setSupplyType] = useState<'intra' | 'inter'>('intra');
  const [mathReport, setMathReport] = useState<any>(null);

  // Late fee state
  const [dueDate, setDueDate] = useState<string>('');
  const [filingDate, setFilingDate] = useState<string>('');
  const [netTax, setNetTax] = useState<string>('25000');
  const [isNil, setIsNil] = useState<boolean>(false);
  const [turnoverCap, setTurnoverCap] = useState<'upto1.5cr' | '1.5to5cr' | 'above5cr'>('upto1.5cr');
  const [lateFeeReport, setLateFeeReport] = useState<any>(null);

  // ITC Recon state
  const [itc2b, setItc2b] = useState<string>('150000');
  const [itcBooks, setItcBooks] = useState<string>('158000');
  const [itcReport, setItcReport] = useState<any>(null);

  // Raw text state
  const [rawText, setRawText] = useState<string>('');
  const [rawReport, setRawReport] = useState<any>(null);

  if (!isOpen) return null;

  const handleRunMathAudit = () => {
    const tVal = parseFloat(taxable) || 0;
    const cVal = parseFloat(cgst) || 0;
    const sVal = parseFloat(sgst) || 0;
    const iVal = parseFloat(igst) || 0;

    let errors: string[] = [];
    let notes: string[] = [];

    if (tVal <= 0) {
      setMathReport({ isClean: false, errors: ["Please enter a valid taxable turnover value."], notes: [] });
      return;
    }

    if (supplyType === 'intra') {
      if (iVal > 0) errors.push("❌ IGST reported on intra-state supply. Intra-state supplies attract CGST + SGST only.");
      if (Math.abs(cVal - sVal) > 0.5) {
        errors.push(`❌ CGST (₹${cVal}) ≠ SGST (₹${sVal}). In intra-state supplies, CGST and SGST must balance exactly.`);
      } else {
        notes.push("✅ CGST = SGST exact balance verified.");
      }
    } else {
      if (cVal > 0 || sVal > 0) {
        errors.push("❌ CGST / SGST reported on inter-state supply. Inter-state supplies must only be charged IGST.");
      } else {
        notes.push("✅ Inter-state IGST routing verified.");
      }
    }

    const totalTax = cVal + sVal + iVal;
    const effectiveRate = ((totalTax / tVal) * 100).toFixed(2);
    const recognizedSlabs = [0, 0.1, 1.5, 3, 5, 12, 18, 28];
    const match = recognizedSlabs.find(r => Math.abs(r - parseFloat(effectiveRate)) < 0.15);

    if (match !== undefined) {
      notes.push(`✅ Effective rate of ${effectiveRate}% matches standard ${match}% GST slab.`);
    } else {
      errors.push(`⚠️ Effective rate of ${effectiveRate}% does not match standard GST slabs (5%, 12%, 18%, 28%). Check for mixed supplies or cess.`);
    }

    setMathReport({
      isClean: errors.length === 0,
      errors,
      notes,
      totalTax,
      effectiveRate
    });
  };

  const handleRunLateFeeCalc = () => {
    if (!dueDate || !filingDate) {
      setLateFeeReport({ error: "Please select both Statutory Due Date and Filing Date." });
      return;
    }

    const d1 = new Date(dueDate);
    const d2 = new Date(filingDate);
    const days = daysBetween(d1, d2);

    if (days <= 0) {
      setLateFeeReport({ onTime: true, days: 0 });
      return;
    }

    const feeRes = calculateSection47LateFee(days, isNil, turnoverCap);
    const taxAmt = parseFloat(netTax) || 0;
    const interest = calculateSection50Interest(taxAmt, days);

    setLateFeeReport({
      onTime: false,
      days,
      lateFee: feeRes.fee,
      cgstFee: feeRes.cgst,
      sgstFee: feeRes.sgst,
      dailyRate: feeRes.dailyRate,
      cap: feeRes.cap,
      interest,
      totalPayable: feeRes.fee + interest
    });
  };

  const handleRunItcCheck = () => {
    const b2b = parseFloat(itc2b) || 0;
    const books = parseFloat(itcBooks) || 0;
    const diff = books - b2b;

    setItcReport({
      diff,
      isExcess: diff > 0,
      pct: b2b > 0 ? ((books / b2b) * 100).toFixed(1) : '100'
    });
  };

  const handleRunRawScan = () => {
    let flags: string[] = [];
    if (/eway|e-way/i.test(rawText) && /pending|miss/i.test(rawText)) {
      flags.push("⚠️ E-Way bill alert: Ensure Part-B is updated before goods dispatch.");
    }
    if (/missing gstin|unregistered/i.test(rawText)) {
      flags.push("⚠️ Missing Buyer GSTIN: Invoices must be mapped to B2CS/B2CL tables.");
    }
    if (/nil/i.test(rawText)) {
      flags.push("ℹ️ Nil turnover detected: Verify PMT-06 challan or Nil return eligibility.");
    }
    if (flags.length === 0) {
      flags.push("✅ No obvious heuristic keywords flagged. Verify figures against GSTR-2B.");
    }

    setRawReport({ flags });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-paper-card border border-paper-line rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        
        {/* Modal Header */}
        <div className="p-4 bg-paper-subtle border-b-2 border-ledger flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-ledger" />
            <h2 className="font-serif font-bold text-ink text-base">
              GST &amp; Tax Sanity Checker &bull; 100% Offline
            </h2>
          </div>
          <button onClick={onClose} className="text-ink-muted hover:text-ink p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Selector Tabs */}
        <div className="flex border-b border-paper-line bg-paper-subtle px-4 gap-2 overflow-x-auto">
          {[
            { id: 'math', label: '🧮 Rate & Equality Checker' },
            { id: 'lateFee', label: '⏰ Sec 47 Late Fee & Interest' },
            { id: 'itc', label: '📊 2B vs Books ITC Recon' },
            { id: 'raw', label: '📝 Raw Text Scan' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-2.5 px-3 text-xs font-semibold border-b-2 -mb-px transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'border-ledger text-ledger bg-paper-card'
                  : 'border-transparent text-ink-secondary hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4 text-xs">
          
          {/* TAB 1: MATH CHECKER */}
          {activeTab === 'math' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-ink block mb-1">Taxable Turnover (₹)</label>
                  <input
                    type="number"
                    value={taxable}
                    onChange={(e) => setTaxable(e.target.value)}
                    className="w-full px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
                  />
                </div>
                <div>
                  <label className="font-semibold text-ink block mb-1">Supply Type</label>
                  <select
                    value={supplyType}
                    onChange={(e) => setSupplyType(e.target.value as any)}
                    className="w-full px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
                  >
                    <option value="intra">Intra-State (CGST + SGST)</option>
                    <option value="inter">Inter-State (IGST)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-ink block mb-1">CGST (₹)</label>
                  <input
                    type="number"
                    value={cgst}
                    onChange={(e) => setCgst(e.target.value)}
                    disabled={supplyType === 'inter'}
                    className="w-full px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="font-semibold text-ink block mb-1">SGST (₹)</label>
                  <input
                    type="number"
                    value={sgst}
                    onChange={(e) => setSgst(e.target.value)}
                    disabled={supplyType === 'inter'}
                    className="w-full px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="font-semibold text-ink block mb-1">IGST (₹)</label>
                  <input
                    type="number"
                    value={igst}
                    onChange={(e) => setIgst(e.target.value)}
                    disabled={supplyType === 'intra'}
                    className="w-full px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass disabled:opacity-50"
                  />
                </div>
              </div>

              <button
                onClick={handleRunMathAudit}
                className="w-full py-2 bg-ledger hover:bg-ledger-dark text-white rounded font-semibold transition-colors"
              >
                Verify Tax Mathematics &amp; Slab Compliance
              </button>

              {mathReport && (
                <div className={`p-3 rounded border mt-3 ${
                  mathReport.isClean ? 'bg-emerald-50 border-emerald-300 text-emerald-900' : 'bg-rose-50 border-rose-300 text-rose-900'
                }`}>
                  <div className="font-bold flex items-center gap-1.5">
                    {mathReport.isClean ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-rose-600" />}
                    <span>{mathReport.isClean ? 'PASS: Tax Mathematics in Order' : 'FLAGS IDENTIFIED'}</span>
                  </div>
                  <div className="mt-1.5 space-y-1">
                    {mathReport.errors.map((e: string, i: number) => <div key={i}>{e}</div>)}
                    {mathReport.notes.map((n: string, i: number) => <div key={i}>{n}</div>)}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: LATE FEE & INTEREST */}
          {activeTab === 'lateFee' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-ink block mb-1">Statutory Due Date</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
                  />
                </div>
                <div>
                  <label className="font-semibold text-ink block mb-1">Actual / Expected Filing Date</label>
                  <input
                    type="date"
                    value={filingDate}
                    onChange={(e) => setFilingDate(e.target.value)}
                    className="w-full px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-ink block mb-1">Net Cash Tax Liability (₹) (For Sec 50 Interest @ 18%)</label>
                  <input
                    type="number"
                    value={netTax}
                    onChange={(e) => setNetTax(e.target.value)}
                    className="w-full px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
                  />
                </div>
                <div>
                  <label className="font-semibold text-ink block mb-1">Turnover Slab (For Sec 47 Cap)</label>
                  <select
                    value={turnoverCap}
                    onChange={(e) => setTurnoverCap(e.target.value as any)}
                    className="w-full px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
                  >
                    <option value="upto1.5cr">Up to ₹1.5 Crore (Max Cap ₹2,000)</option>
                    <option value="1.5to5cr">₹1.5 Cr to ₹5 Cr (Max Cap ₹5,000)</option>
                    <option value="above5cr">Above ₹5 Cr (Max Cap ₹10,000)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="nilCheck"
                  checked={isNil}
                  onChange={(e) => setIsNil(e.target.checked)}
                  className="w-4 h-4 rounded text-stamp-green accent-stamp-green"
                />
                <label htmlFor="nilCheck" className="text-xs text-ink cursor-pointer">
                  NIL Return (Reduced rate of ₹20/day &amp; Max cap ₹500)
                </label>
              </div>

              <button
                onClick={handleRunLateFeeCalc}
                className="w-full py-2 bg-ledger hover:bg-ledger-dark text-white rounded font-semibold transition-colors"
              >
                Compute Section 47 Late Fee &amp; Section 50 Interest
              </button>

              {lateFeeReport && (
                <div className="p-3 bg-amber-50 border border-amber-300 rounded text-amber-900">
                  {lateFeeReport.onTime ? (
                    <div className="text-emerald-800 font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>On-Time Filing! Zero Late Fee &amp; Zero Interest.</span>
                    </div>
                  ) : lateFeeReport.error ? (
                    <div className="text-rose-800">{lateFeeReport.error}</div>
                  ) : (
                    <div className="space-y-1">
                      <div className="font-bold text-sm text-ledger">
                        Total Penalty &amp; Interest Payable: {formatCurrency(lateFeeReport.totalPayable)}
                      </div>
                      <div>Delay: <strong>{lateFeeReport.days} Days</strong></div>
                      <div>Sec 47 Late Fee: <strong>{formatCurrency(lateFeeReport.lateFee)}</strong> (₹{lateFeeReport.dailyRate}/day capped at ₹{lateFeeReport.cap})</div>
                      <div>Sec 50 Interest (@ 18% p.a.): <strong>{formatCurrency(lateFeeReport.interest)}</strong></div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: ITC RECON */}
          {activeTab === 'itc' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-ink block mb-1">Eligible ITC as per GSTR-2B Statement (₹)</label>
                  <input
                    type="number"
                    value={itc2b}
                    onChange={(e) => setItc2b(e.target.value)}
                    className="w-full px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
                  />
                </div>
                <div>
                  <label className="font-semibold text-ink block mb-1">ITC Claimed in Books / Purchase Register (₹)</label>
                  <input
                    type="number"
                    value={itcBooks}
                    onChange={(e) => setItcBooks(e.target.value)}
                    className="w-full px-3 py-1.5 bg-paper border border-paper-line rounded text-xs text-ink focus:outline-none focus:border-brass"
                  />
                </div>
              </div>

              <button
                onClick={handleRunItcCheck}
                className="w-full py-2 bg-ledger hover:bg-ledger-dark text-white rounded font-semibold transition-colors"
              >
                Check Section 16(2)(aa) Compliance
              </button>

              {itcReport && (
                <div className={`p-3 rounded border ${
                  itcReport.isExcess ? 'bg-rose-50 border-rose-300 text-rose-900' : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                }`}>
                  {itcReport.isExcess ? (
                    <div>
                      <div className="font-bold flex items-center gap-1.5 text-rose-700">
                        <AlertTriangle className="w-4 h-4" />
                        <span>Excess ITC Claim Detected: {formatCurrency(itcReport.diff)}</span>
                      </div>
                      <p className="mt-1 text-xs">
                        ⚠️ Under Section 16(2)(aa) of CGST Act, taxpayers cannot claim ITC exceeding invoices reflected in GSTR-2B. Claiming excess ITC may trigger DRC-01C portal notice.
                      </p>
                    </div>
                  ) : (
                    <div className="font-bold flex items-center gap-1.5 text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Safe: Books ITC is 100% within GSTR-2B auto-drafted limits.</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: RAW TEXT SCAN */}
          {activeTab === 'raw' && (
            <div className="space-y-3">
              <div>
                <label className="font-semibold text-ink block mb-1">Paste WhatsApp message, figures, or client notes:</label>
                <textarea
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  rows={4}
                  placeholder="e.g. Sales 12,50,000, 3 bills missing GSTIN, 2 eway bills pending..."
                  className="w-full p-2.5 bg-paper border border-paper-line rounded text-xs font-mono text-ink focus:outline-none focus:border-brass"
                />
              </div>

              <button
                onClick={handleRunRawScan}
                className="w-full py-2 bg-ledger hover:bg-ledger-dark text-white rounded font-semibold transition-colors"
              >
                Run Instant Offline Heuristic Scan
              </button>

              {rawReport && (
                <div className="p-3 bg-paper-subtle border border-paper-line rounded space-y-1">
                  {rawReport.flags.map((f: string, i: number) => <div key={i}>{f}</div>)}
                </div>
              )}
            </div>
          )}

        </div>

        {/* Modal Footer */}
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
