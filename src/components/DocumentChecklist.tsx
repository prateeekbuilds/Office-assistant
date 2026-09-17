import React, { useState } from 'react';
import { Plus, Trash2, RotateCcw, CheckCircle2, AlertCircle } from 'lucide-react';
import { Client, DocumentItem } from '../types';
import { DEFAULT_CHECKLIST_TEMPLATES } from '../utils/taxEngine';

interface DocumentChecklistProps {
  client: Client;
  onUpdateClient: (updated: Client) => void;
}

export const DocumentChecklist: React.FC<DocumentChecklistProps> = ({ client, onUpdateClient }) => {
  const [newItemName, setNewItemName] = useState('');
  const docs = client.documents || [];
  const receivedCount = docs.filter(d => d.received).length;
  const pct = docs.length > 0 ? Math.round((receivedCount / docs.length) * 100) : 100;

  const handleToggleDoc = (id: string) => {
    const updatedDocs = docs.map(d => {
      if (d.id === id) {
        return {
          ...d,
          received: !d.received,
          receivedDate: !d.received ? new Date().toISOString() : undefined
        };
      }
      return d;
    });

    onUpdateClient({
      ...client,
      documents: updatedDocs,
      updatedAt: new Date().toISOString()
    });
  };

  const handleAddDoc = () => {
    if (!newItemName.trim()) return;
    const newDoc: DocumentItem = {
      id: 'doc_' + Math.random().toString(36).slice(2, 8),
      name: newItemName.trim(),
      received: false
    };

    onUpdateClient({
      ...client,
      documents: [...docs, newDoc],
      updatedAt: new Date().toISOString()
    });
    setNewItemName('');
  };

  const handleDeleteDoc = (id: string) => {
    onUpdateClient({
      ...client,
      documents: docs.filter(d => d.id !== id),
      updatedAt: new Date().toISOString()
    });
  };

  const handleResetTemplate = () => {
    if (window.confirm('Reset this client checklist to the default statutory template for their scheme?')) {
      let key: keyof typeof DEFAULT_CHECKLIST_TEMPLATES = 'gst_regular';
      if (client.gstScheme === 'QRMP-Quarterly') key = 'gst_qrmp';
      else if (client.gstScheme === 'Composition') key = 'gst_composition';
      else if (client.gstScheme === 'Non-GST') key = 'itr_salaried';

      const template = DEFAULT_CHECKLIST_TEMPLATES[key] || DEFAULT_CHECKLIST_TEMPLATES.gst_regular;
      const resetDocs: DocumentItem[] = template.map(name => ({
        id: 'doc_' + Math.random().toString(36).slice(2, 8),
        name,
        received: false
      }));

      onUpdateClient({
        ...client,
        documents: resetDocs,
        updatedAt: new Date().toISOString()
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* Progress Bar Card */}
      <div className="p-4 bg-paper-subtle border border-paper-line rounded flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="font-serif font-bold text-ink text-base flex items-center gap-2">
            {pct === 100 ? (
              <CheckCircle2 className="w-5 h-5 text-stamp-green" />
            ) : (
              <AlertCircle className="w-5 h-5 text-ochre" />
            )}
            <span>{pct}% Ready for Return Filing</span>
          </div>
          <div className="text-xs text-ink-secondary mt-0.5">
            {receivedCount} of {docs.length} required documents received from client
          </div>
        </div>

        <div className="w-full sm:w-64 bg-paper-line rounded-full h-3 overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              pct === 100 ? 'bg-stamp-green' : 'bg-ochre'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Checklist items */}
      <div className="border border-paper-line rounded bg-paper-card divide-y divide-paper-line overflow-hidden shadow-xs">
        {docs.length === 0 ? (
          <div className="p-8 text-center text-ink-muted text-xs">
            No checklist items configured.<br />
            Add documents below or reset to standard scheme template.
          </div>
        ) : (
          docs.map((doc, idx) => (
            <div
              key={doc.id}
              className={`p-3 flex items-center gap-3 transition-colors ${
                doc.received ? 'bg-paper-subtle/50' : 'hover:bg-paper-subtle'
              }`}
            >
              <input
                type="checkbox"
                checked={doc.received}
                onChange={() => handleToggleDoc(doc.id)}
                className="w-4 h-4 rounded text-stamp-green accent-stamp-green cursor-pointer"
              />

              <span className={`flex-1 text-xs ${
                doc.received 
                  ? 'text-ink-muted line-through decoration-paper-line' 
                  : 'text-ink font-medium'
              }`}>
                {idx + 1}. {doc.name}
              </span>

              {doc.received && (
                <span className="text-[10px] bg-emerald-100 text-emerald-800 font-semibold px-2 py-0.5 rounded">
                  Received ✅
                </span>
              )}

              <button
                onClick={() => handleDeleteDoc(doc.id)}
                className="text-ink-muted hover:text-red-600 p-1 rounded transition-colors"
                title="Remove item"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))
        )}
      </div>

      {/* Add new item bar */}
      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          value={newItemName}
          onChange={(e) => setNewItemName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAddDoc()}
          placeholder="Add custom required document (e.g. June Bank Statement, Credit Notes)..."
          className="flex-1 px-3 py-2 bg-paper border border-paper-line rounded text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:border-brass"
        />
        <button
          onClick={handleAddDoc}
          className="px-3 py-2 bg-ledger hover:bg-ledger-dark text-white text-xs font-semibold rounded flex items-center gap-1.5 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Document</span>
        </button>
        <button
          onClick={handleResetTemplate}
          className="px-3 py-2 bg-paper-card hover:bg-brass-bg border border-paper-line hover:border-brass text-ink-secondary hover:text-ink text-xs font-medium rounded flex items-center gap-1.5 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5 text-brass-dark" />
          <span>Reset Template</span>
        </button>
      </div>

    </div>
  );
};
