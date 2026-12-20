import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FolderOpen, Folder, Search } from 'lucide-react';
import { useData } from '../api';
import type { Client } from '../types';
import { Avatar, Input, PageHeader, Select, cx } from '../components/ui';
import { DocumentsView } from '../components/DocumentsView';

export function Documents() {
  const [params, setParams] = useSearchParams();
  const clientId = params.get('client') ? Number(params.get('client')) : undefined;
  const openId = params.get('open') ? Number(params.get('open')) : undefined;
  const { data: clients } = useData<Client[]>('/api/clients?status=all');
  const [filter, setFilter] = useState('');

  const total = useMemo(() => (clients || []).reduce((s, c) => s + (c.doc_count || 0), 0), [clients]);
  const shown = (clients || []).filter((c) => c.name.toLowerCase().includes(filter.toLowerCase()));
  const pick = (id?: number) => setParams(id ? { client: String(id) } : {});
  const current = clients?.find((c) => c.id === clientId);

  return (
    <>
      <PageHeader title="Documents" subtitle={current ? `Everything filed for ${current.name}` : `${total} files across ${clients?.length ?? 0} client folders — drag files anywhere to add more`} />
      <div className="grid gap-5 lg:grid-cols-[250px_1fr]">
        <aside className="lg:sticky lg:top-0 lg:max-h-[calc(100vh-8rem)] lg:self-start">
          <div className="lg:hidden">
            <Select value={clientId ?? ''} onChange={(e) => pick(e.target.value ? Number(e.target.value) : undefined)} aria-label="Client folder">
              <option value="">All clients ({total})</option>
              {clients?.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.doc_count})</option>)}
            </Select>
          </div>
          <div className="card hidden flex-col overflow-hidden lg:flex lg:max-h-[calc(100vh-8rem)]">
            <div className="border-b border-line p-2.5">
              <div className="relative"><Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                <Input className="!py-1.5 !pl-8 text-xs" placeholder="Find a client folder" value={filter} onChange={(e) => setFilter(e.target.value)} /></div>
            </div>
            <nav className="min-h-0 flex-1 overflow-y-auto p-1.5" aria-label="Client folders">
              <button onClick={() => pick()} className={cx('flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm', !clientId ? 'bg-accent/10 font-medium' : 'hover:bg-sunken')}>
                <FolderOpen className="h-4 w-4 text-accent" /><span className="flex-1">All documents</span><span className="text-xs text-muted">{total}</span>
              </button>
              {shown.map((c) => (
                <button key={c.id} onClick={() => pick(c.id)} className={cx('flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm', clientId === c.id ? 'bg-accent/10 font-medium' : 'hover:bg-sunken')}>
                  {clientId === c.id ? <FolderOpen className="h-4 w-4 shrink-0 text-accent" /> : <Folder className="h-4 w-4 shrink-0 text-muted" />}
                  <span className="min-w-0 flex-1 truncate">{c.name}</span><span className="text-xs text-muted">{c.doc_count}</span>
                </button>
              ))}
              {clients && shown.length === 0 && <div className="px-3 py-6 text-center text-xs text-muted">No client matches.</div>}
            </nav>
          </div>
        </aside>
        <div className="min-w-0">
          {current && (
            <div className="mb-3 flex items-center gap-3"><Avatar name={current.name} size={32} /><div className="min-w-0"><div className="truncate font-medium">{current.name}</div><div className="truncate text-xs text-muted">{[current.pan, current.gstin].filter(Boolean).join(' · ')}</div></div></div>
          )}
          <DocumentsView key={clientId ?? 'all'} clientId={clientId} openId={openId} />
        </div>
      </div>
    </>
  );
}
