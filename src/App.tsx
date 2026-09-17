import React, { useState, useEffect } from 'react';
import { db, initializeDatabase, SAMPLE_CLIENTS, INITIAL_OFFICE_SETTINGS } from './db';
import { Client, OfficeSettings } from './types';
import { Header } from './components/Header';
import { StatutoryStrip } from './components/StatutoryStrip';
import { Sidebar } from './components/Sidebar';
import { ClientFolio } from './components/ClientFolio';
import { ClientModal } from './components/ClientModal';
import { TaxAuditModal } from './components/TaxAuditModal';
import { WhatsAppHubModal } from './components/WhatsAppHubModal';
import { ExcelHubModal } from './components/ExcelHubModal';
import { BackupModal } from './components/BackupModal';
import { SettingsModal } from './components/SettingsModal';
import { Plus, SearchCode, Database, MessageSquareShare } from 'lucide-react';

export const App: React.FC = () => {
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [settings, setSettings] = useState<OfficeSettings>(INITIAL_OFFICE_SETTINGS);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [loading, setLoading] = useState(true);

  // Modals
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);
  const [auditInitialTab, setAuditInitialTab] = useState<'math' | 'lateFee' | 'itc' | 'raw'>('math');
  const [isWhatsAppHubOpen, setIsWhatsAppHubOpen] = useState(false);
  const [whatsAppClient, setWhatsAppClient] = useState<Client | null>(null);
  const [isExcelHubOpen, setIsExcelHubOpen] = useState(false);
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);

  // Load from Dexie IndexedDB
  const refreshClients = async () => {
    try {
      const allClients = await db.clients.toArray();
      setClients(allClients);
      if (allClients.length > 0 && !selectedClientId) {
        setSelectedClientId(allClients[0].id);
      }
    } catch (err) {
      console.warn("IndexedDB load error, fallback to memory", err);
    }
  };

  useEffect(() => {
    const init = async () => {
      try {
        await initializeDatabase();
        await refreshClients();

        const storedSettings = localStorage.getItem('bahikhata_office_settings');
        if (storedSettings) {
          setSettings(JSON.parse(storedSettings));
        }

        const storedTheme = localStorage.getItem('bahikhata_theme') as 'light' | 'dark';
        if (storedTheme) {
          setTheme(storedTheme);
          if (storedTheme === 'dark') document.documentElement.classList.add('dark');
        }
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const handleToggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    localStorage.setItem('bahikhata_theme', nextTheme);
    if (nextTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  // Client CRUD
  const handleSaveClient = async (data: Partial<Client>) => {
    if (editingClient) {
      const updated: Client = {
        ...editingClient,
        ...data,
        updatedAt: new Date().toISOString()
      } as Client;
      await db.clients.put(updated);
      setClients(clients.map(c => c.id === updated.id ? updated : c));
    } else {
      const newClient: Client = {
        id: 'cl_' + Math.random().toString(36).slice(2, 9),
        ...data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      } as Client;
      await db.clients.add(newClient);
      setClients([...clients, newClient]);
      setSelectedClientId(newClient.id);
    }
  };

  const handleUpdateClient = async (updated: Client) => {
    await db.clients.put(updated);
    setClients(clients.map(c => c.id === updated.id ? updated : c));
  };

  const handleDeleteClient = async (id: string) => {
    if (window.confirm("Permanently delete this client file from the office register?")) {
      await db.clients.delete(id);
      const remaining = clients.filter(c => c.id !== id);
      setClients(remaining);
      setSelectedClientId(remaining.length > 0 ? remaining[0].id : null);
    }
  };

  const handleLoadSamples = async () => {
    if (window.confirm("Load sample Indian tax files (Regular Monthly, QRMP, Composition, ITR) into the register?")) {
      await db.clients.clear();
      await db.clients.bulkAdd(SAMPLE_CLIENTS);
      await refreshClients();
      setSelectedClientId(SAMPLE_CLIENTS[0].id);
    }
  };

  const handleImportClients = async (newClients: Partial<Client>[]) => {
    await db.clients.bulkPut(newClients as Client[]);
    await refreshClients();
    if (newClients.length > 0) {
      setSelectedClientId(newClients[0].id as string);
    }
  };

  const handleRestoreClients = async (restored: Client[]) => {
    await db.clients.clear();
    await db.clients.bulkAdd(restored);
    await refreshClients();
    if (restored.length > 0) {
      setSelectedClientId(restored[0].id);
    }
  };

  const handleClearAll = async () => {
    await db.clients.clear();
    setClients([]);
    setSelectedClientId(null);
  };

  const handleSaveSettings = (newSettings: OfficeSettings) => {
    setSettings(newSettings);
    localStorage.setItem('bahikhata_office_settings', JSON.stringify(newSettings));
  };

  const selectedClient = clients.find(c => c.id === selectedClientId);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-paper text-ink font-serif text-lg">
        Opening Register &bull; बहीखाता...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink font-sans">
      
      {/* 1. Topbar */}
      <Header
        clients={clients}
        settings={settings}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onOpenAudit={() => { setAuditInitialTab('math'); setIsAuditModalOpen(true); }}
        onOpenCalculator={() => { setAuditInitialTab('lateFee'); setIsAuditModalOpen(true); }}
        onOpenExcelHub={() => setIsExcelHubOpen(true)}
        onOpenWhatsAppHub={() => { setWhatsAppClient(null); setIsWhatsAppHubOpen(true); }}
        onOpenBackup={() => setIsBackupModalOpen(true)}
        onOpenSettings={() => setIsSettingsModalOpen(true)}
      />

      {/* 2. Statutory Due Dates Strip */}
      <StatutoryStrip onRefresh={refreshClients} />

      {/* 3. Main Workspace */}
      <div className="flex-1 flex flex-col md:flex-row">
        
        {/* Sidebar */}
        <Sidebar
          clients={clients}
          selectedClientId={selectedClientId}
          onSelectClient={setSelectedClientId}
          onNewClient={() => { setEditingClient(null); setIsClientModalOpen(true); }}
          onLoadSamples={handleLoadSamples}
          onPrintSummary={() => window.print()}
        />

        {/* Main Content Pane */}
        <main className="flex-1 p-5 md:p-8 max-w-7xl mx-auto w-full overflow-y-auto">
          {selectedClient ? (
            <ClientFolio
              client={selectedClient}
              settings={settings}
              onUpdateClient={handleUpdateClient}
              onEditClient={(c) => { setEditingClient(c); setIsClientModalOpen(true); }}
              onDeleteClient={handleDeleteClient}
              onOpenWhatsApp={(c) => { setWhatsAppClient(c); setIsWhatsAppHubOpen(true); }}
            />
          ) : (
            <div className="p-12 text-center bg-paper-card border border-paper-line rounded-lg shadow-sm space-y-4 max-w-xl mx-auto mt-10">
              <div className="w-14 h-14 bg-brass text-ledger-dark font-serif font-bold text-3xl rounded mx-auto flex items-center justify-center shadow-inner">
                व
              </div>
              <h2 className="font-serif font-bold text-2xl text-ink">
                Welcome to बहीखाता (Register 2.0)
              </h2>
              <p className="text-xs text-ink-secondary leading-relaxed">
                Your high-efficiency Indian Tax Practice Assistant is open. Pick a client from the left register to manage their GSTR-1 &amp; GSTR-3B filings, or create a new client master.
              </p>
              <div className="pt-2 flex justify-center gap-3">
                <button
                  onClick={() => { setEditingClient(null); setIsClientModalOpen(true); }}
                  className="px-4 py-2 bg-ledger hover:bg-ledger-dark text-white rounded text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add First Client</span>
                </button>
                <button
                  onClick={handleLoadSamples}
                  className="px-4 py-2 bg-paper hover:bg-brass-bg border border-paper-line hover:border-brass text-ink rounded text-xs font-medium transition-colors"
                >
                  Load Sample Indian Tax Clients
                </button>
              </div>
            </div>
          )}
        </main>

      </div>

      {/* 4. Modals */}
      <ClientModal
        isOpen={isClientModalOpen}
        editingClient={editingClient}
        onSave={handleSaveClient}
        onClose={() => setIsClientModalOpen(false)}
      />

      <TaxAuditModal
        isOpen={isAuditModalOpen}
        initialTab={auditInitialTab}
        onClose={() => setIsAuditModalOpen(false)}
      />

      <WhatsAppHubModal
        isOpen={isWhatsAppHubOpen}
        clients={clients}
        initialClient={whatsAppClient}
        onClose={() => setIsWhatsAppHubOpen(false)}
      />

      <ExcelHubModal
        isOpen={isExcelHubOpen}
        clients={clients}
        onImportClients={handleImportClients}
        onClose={() => setIsExcelHubOpen(false)}
      />

      <BackupModal
        isOpen={isBackupModalOpen}
        clients={clients}
        onRestore={handleRestoreClients}
        onClearAll={handleClearAll}
        onClose={() => setIsBackupModalOpen(false)}
      />

      <SettingsModal
        isOpen={isSettingsModalOpen}
        settings={settings}
        onSaveSettings={handleSaveSettings}
        onClose={() => setIsSettingsModalOpen(false)}
      />

    </div>
  );
};
