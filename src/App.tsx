import { useCallback, useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { api } from './api';
import type { User } from './types';
import { Layout } from './components/Layout';
import { QuickProvider } from './components/quick';
import { Toaster, ConfirmHost, Spinner } from './components/ui';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Clients, ClientDetail } from './pages/Clients';
import { Matters } from './pages/Matters';
import { MatterDetailPage } from './pages/MatterDetail';
import { Hearings } from './pages/Hearings';
import { Documents } from './pages/Documents';
import { Compliance } from './pages/Compliance';
import { Billing, InvoicePage } from './pages/Billing';
import { Tools } from './pages/Tools';
import { Templates } from './pages/Templates';
import { Settings } from './pages/Settings';

type Status = { needsSetup: boolean; user: User | null; officeName: string };

export function App() {
  const [status, setStatus] = useState<Status | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => (document.documentElement.classList.contains('dark') ? 'dark' : 'light'));

  const refresh = useCallback(() => api.get<Status>('/api/auth/status').then(setStatus).catch(() => setStatus({ needsSetup: false, user: null, officeName: '' })), []);
  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => {
    const h = () => setStatus((s) => (s ? { ...s, user: null } : s));
    window.addEventListener('nd:unauth', h);
    return () => window.removeEventListener('nd:unauth', h);
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.classList.toggle('dark', next === 'dark');
    try { localStorage.setItem('nd-theme', next); } catch { /* private mode */ }
    setTheme(next);
  };
  const logout = async () => { await api.post('/api/auth/logout'); refresh(); };

  if (!status) return <div className="flex h-full items-center justify-center"><Spinner label="Opening NyayDesk…" /></div>;

  return (
    <>
      {!status.user ? (
        <Login needsSetup={status.needsSetup} onDone={refresh} />
      ) : (
        <QuickProvider>
          <Routes>
            <Route element={<Layout user={status.user} onLogout={logout} theme={theme} toggleTheme={toggleTheme} />}>
              <Route index element={<Dashboard user={status.user} />} />
              <Route path="clients" element={<Clients />} />
              <Route path="clients/:id" element={<ClientDetail />} />
              <Route path="matters" element={<Matters />} />
              <Route path="matters/:id" element={<MatterDetailPage />} />
              <Route path="hearings" element={<Hearings />} />
              <Route path="documents" element={<Documents />} />
              <Route path="compliance" element={<Compliance />} />
              <Route path="billing" element={<Billing />} />
              <Route path="billing/:id" element={<InvoicePage />} />
              <Route path="tools" element={<Tools />} />
              <Route path="templates" element={<Templates />} />
              <Route path="settings" element={<Settings onLogout={logout} />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </QuickProvider>
      )}
      <Toaster />
      <ConfirmHost />
    </>
  );
}
