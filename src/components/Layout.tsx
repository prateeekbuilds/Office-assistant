import React, { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, Briefcase, CalendarDays, FolderOpen, ShieldCheck, ReceiptIndianRupee, Calculator, FileSignature,
  Settings as Cog, Search, Plus, Moon, Sun, LogOut, Menu as MenuIcon, X, UserPlus, Gavel, UploadCloud, FileText, Scale, Loader2,
} from 'lucide-react';
import { api, useData, qs } from '../api';
import { cx, Button, Menu, MenuItem, Avatar } from './ui';
import { useQuick } from './quick';
import type { Office, User } from '../types';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/matters', label: 'Matters', icon: Briefcase },
  { to: '/clients', label: 'Clients', icon: Users },
  { to: '/hearings', label: 'Hearing diary', icon: CalendarDays },
  { to: '/documents', label: 'Documents', icon: FolderOpen },
  { to: '/compliance', label: 'Compliance', icon: ShieldCheck },
  { to: '/billing', label: 'Billing', icon: ReceiptIndianRupee },
];
const NAV2 = [
  { to: '/tools', label: 'Calculators', icon: Calculator },
  { to: '/templates', label: 'Drafts & letters', icon: FileSignature },
  { to: '/settings', label: 'Settings', icon: Cog },
];

export function Brand({ light }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/15 text-accent ring-1 ring-accent/40"><Scale className="h-5 w-5" /></span>
      <div className="leading-tight">
        <div className={cx('font-serif text-lg font-semibold tracking-tight', light ? 'text-white' : 'text-ink')}>NyayDesk</div>
        <div className={cx('text-[10px] uppercase tracking-[0.14em]', light ? 'text-white/50' : 'text-muted')}>Tax practice manager</div>
      </div>
    </div>
  );
}

function SideLink({ to, label, icon: Icon, end, onClick }: { to: string; label: string; icon: React.ElementType; end?: boolean; onClick?: () => void }) {
  return (
    <NavLink to={to} end={end} onClick={onClick}
      className={({ isActive }) => cx('group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition',
        isActive ? 'bg-white/10 text-white' : 'text-white/60 hover:bg-white/5 hover:text-white')}>
      {({ isActive }) => (
        <>
          {isActive && <span className="absolute -left-3 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r bg-accent" />}
          <Icon className={cx('h-[18px] w-[18px]', isActive ? 'text-accent' : 'text-white/45 group-hover:text-white/80')} />
          {label}
        </>
      )}
    </NavLink>
  );
}

export function Layout({ user, onLogout, theme, toggleTheme }: { user: User; onLogout: () => void; theme: 'light' | 'dark'; toggleTheme: () => void }) {
  const [drawer, setDrawer] = useState(false);
  const [search, setSearch] = useState(false);
  const quick = useQuick();
  const loc = useLocation();
  const { data: office } = useData<Office>('/api/settings');
  useEffect(() => setDrawer(false), [loc.pathname]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearch(true); } };
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, []);

  // Dropping files anywhere on the page opens the uploader.
  const [dragging, setDragging] = useState(false);
  useEffect(() => {
    let depth = 0;
    const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types || []).includes('Files');
    const enter = (e: DragEvent) => { if (hasFiles(e)) { depth++; setDragging(true); } };
    const leave = (e: DragEvent) => { if (hasFiles(e) && --depth <= 0) { depth = 0; setDragging(false); } };
    const over = (e: DragEvent) => { if (hasFiles(e)) e.preventDefault(); };
    const drop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault(); depth = 0; setDragging(false);
      const target = e.target as HTMLElement;
      if (target.closest('[data-dropzone]')) return; // a local drop zone handles it
      const files = Array.from(e.dataTransfer?.files || []);
      if (files.length) quick.upload({ files });
    };
    window.addEventListener('dragenter', enter); window.addEventListener('dragleave', leave);
    window.addEventListener('dragover', over); window.addEventListener('drop', drop);
    return () => { window.removeEventListener('dragenter', enter); window.removeEventListener('dragleave', leave); window.removeEventListener('dragover', over); window.removeEventListener('drop', drop); };
  }, [quick]);

  const sidebar = (
    <div className="flex h-full flex-col bg-side px-3 py-4">
      <div className="px-2 pb-5 pt-1"><Brand light /></div>
      <nav className="flex flex-col gap-0.5 pl-3 pr-1" aria-label="Main">
        {NAV.map((n) => <SideLink key={n.to} {...n} />)}
        <div className="mx-3 my-3 border-t border-white/10" />
        {NAV2.map((n) => <SideLink key={n.to} {...n} />)}
      </nav>
      <div className="mt-auto rounded-xl bg-white/5 p-3 text-xs text-white/60">
        <div className="truncate font-medium text-white/90">{office?.officeName || 'Your office'}</div>
        <div className="truncate">{office?.advocateName}{office?.enrolmentNo ? ` · ${office.enrolmentNo}` : ''}</div>
      </div>
    </div>
  );

  return (
    <div className="flex h-full">
      <aside className="no-print hidden w-[236px] shrink-0 lg:block">{sidebar}</aside>
      {drawer && (
        <div className="no-print fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setDrawer(false)} />
          <div className="anim-slide absolute inset-y-0 left-0 w-[260px]">{sidebar}</div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print flex h-14 shrink-0 items-center gap-3 border-b border-line bg-surface/80 px-4 backdrop-blur sm:px-6">
          <button className="rounded-lg p-1.5 text-muted hover:bg-sunken lg:hidden" onClick={() => setDrawer(!drawer)} aria-label="Menu">{drawer ? <X className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}</button>
          <button onClick={() => setSearch(true)} className="flex h-9 w-full max-w-md items-center gap-2 rounded-lg border border-line bg-sunken/70 px-3 text-sm text-muted transition hover:border-accent/50">
            <Search className="h-4 w-4" /> <span className="flex-1 truncate text-left">Search clients, matters, documents…</span><span className="kbd hidden sm:inline">⌘K</span>
          </button>
          <div className="ml-auto flex items-center gap-1.5">
            <Menu trigger={<Button variant="primary" icon={<Plus className="h-4 w-4" />}><span className="hidden sm:inline">New</span></Button>}>
              {(close) => (<>
                <MenuItem icon={<Briefcase className="h-4 w-4" />} onClick={() => { close(); quick.matter(); }}>Matter</MenuItem>
                <MenuItem icon={<UserPlus className="h-4 w-4" />} onClick={() => { close(); quick.client(); }}>Client</MenuItem>
                <MenuItem icon={<Gavel className="h-4 w-4" />} onClick={() => { close(); quick.hearing(); }}>Hearing date</MenuItem>
                <MenuItem icon={<UploadCloud className="h-4 w-4" />} onClick={() => { close(); quick.upload(); }}>Upload documents</MenuItem>
                <MenuItem icon={<ReceiptIndianRupee className="h-4 w-4" />} onClick={() => { close(); quick.invoice(); }}>Invoice</MenuItem>
              </>)}
            </Menu>
            <button onClick={toggleTheme} className="rounded-lg p-2 text-muted hover:bg-sunken hover:text-ink" aria-label="Toggle dark mode">
              {theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
            </button>
            <Menu trigger={<button className="rounded-full" aria-label="Account"><Avatar name={user.name} size={32} /></button>}>
              {(close) => (<>
                <div className="border-b border-line px-3 py-2 text-sm"><div className="font-medium">{user.name}</div><div className="text-xs text-muted">@{user.username}</div></div>
                <MenuItem icon={<LogOut className="h-4 w-4" />} onClick={() => { close(); onLogout(); }}>Sign out</MenuItem>
              </>)}
            </Menu>
          </div>
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8"><Outlet /></div>
        </main>
      </div>

      {dragging && (
        <div className="no-print pointer-events-none fixed inset-0 z-[60] flex items-center justify-center bg-brand/70 backdrop-blur-sm">
          <div className="rounded-2xl border-2 border-dashed border-white/70 bg-black/20 px-10 py-8 text-center text-white">
            <UploadCloud className="mx-auto mb-2 h-10 w-10" />
            <div className="text-lg font-semibold">Drop to file these documents</div>
            <div className="text-sm text-white/70">You’ll choose the client in the next step</div>
          </div>
        </div>
      )}
      <CommandPalette open={search} onClose={() => setSearch(false)} />
    </div>
  );
}

type SearchRes = {
  clients: { id: number; name: string; pan?: string; gstin?: string }[];
  matters: { id: number; ref_no: string; title: string; client_name: string; status: string }[];
  documents: { id: number; name: string; category: string; client_id: number; client_name: string }[];
  invoices: { id: number; number: string; total: number; client_name: string }[];
};

function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('');
  const [res, setRes] = useState<SearchRes | null>(null);
  const [busy, setBusy] = useState(false);
  const [cursor, setCursor] = useState(0);
  const nav = useNavigate();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => { if (open) { setQ(''); setRes(null); setCursor(0); setTimeout(() => input.current?.focus(), 20); } }, [open]);
  useEffect(() => {
    if (!open || q.trim().length < 2) { setRes(null); return; }
    setBusy(true);
    const t = setTimeout(() => {
      api.get<SearchRes>(`/api/search${qs({ q: q.trim() })}`).then((r) => { setRes(r); setCursor(0); }).finally(() => setBusy(false));
    }, 180);
    return () => clearTimeout(t);
  }, [q, open]);

  const rows: { icon: React.ReactNode; title: string; sub?: string; to: string }[] = [];
  res?.clients.forEach((c) => rows.push({ icon: <Users className="h-4 w-4" />, title: c.name, sub: [c.pan, c.gstin].filter(Boolean).join(' · ') || 'Client', to: `/clients/${c.id}` }));
  res?.matters.forEach((m) => rows.push({ icon: <Briefcase className="h-4 w-4" />, title: `${m.ref_no} · ${m.title}`, sub: m.client_name, to: `/matters/${m.id}` }));
  res?.documents.forEach((d) => rows.push({ icon: <FileText className="h-4 w-4" />, title: d.name, sub: `${d.category} · ${d.client_name}`, to: `/documents?client=${d.client_id}&open=${d.id}` }));
  res?.invoices.forEach((i) => rows.push({ icon: <ReceiptIndianRupee className="h-4 w-4" />, title: i.number, sub: i.client_name, to: `/billing/${i.id}` }));

  const go = (to: string) => { onClose(); nav(to); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setCursor((c) => Math.min(c + 1, rows.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setCursor((c) => Math.max(c - 1, 0)); }
    if (e.key === 'Enter' && rows[cursor]) go(rows[cursor].to);
    if (e.key === 'Escape') onClose();
  };
  if (!open) return null;
  return (
    <div className="no-print fixed inset-0 z-[65] flex items-start justify-center p-4 pt-[12vh]" role="dialog" aria-modal="true">
      <div className="anim-fade absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className="anim-pop relative w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-surface shadow-pop">
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="h-4 w-4 text-muted" />
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder="Search by name, PAN, GSTIN, notice no., file name…"
            className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted/70" />
          {busy && <Loader2 className="h-4 w-4 animate-spin text-muted" />}
          <span className="kbd">esc</span>
        </div>
        <div className="max-h-[50vh] overflow-y-auto p-1.5">
          {rows.map((r, i) => (
            <button key={i} onMouseEnter={() => setCursor(i)} onClick={() => go(r.to)}
              className={cx('flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left', i === cursor ? 'bg-sunken' : '')}>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sunken text-muted">{r.icon}</span>
              <span className="min-w-0"><span className="block truncate text-sm font-medium">{r.title}</span>{r.sub && <span className="block truncate text-xs text-muted">{r.sub}</span>}</span>
            </button>
          ))}
          {q.trim().length >= 2 && !busy && res && rows.length === 0 && <div className="px-4 py-8 text-center text-sm text-muted">Nothing found for “{q}”.</div>}
          {q.trim().length < 2 && <div className="px-4 py-8 text-center text-sm text-muted">Type at least two characters. Try a client name, a PAN, a DIN or part of a file name.</div>}
        </div>
      </div>
    </div>
  );
}
