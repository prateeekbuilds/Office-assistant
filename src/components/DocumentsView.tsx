import React, { useEffect, useMemo, useState } from 'react';
import { Download, FileText, FileImage, FileSpreadsheet, File as FileIcon, Search, Trash2, RotateCcw, UploadCloud, MoreHorizontal, Eye, Layers, Save, Briefcase } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api, attempt, confirmDialog, qs, useData } from '../api';
import type { Doc } from '../types';
import { Badge, Button, Drawer, Empty, Field, Input, Menu, MenuItem, Segmented, Select, Spinner, Textarea, cx } from './ui';
import { MatterSelect } from './forms';
import { useQuick } from './quick';
import { DOC_CATEGORIES } from '../../shared/rules.js';
import { fileSize, fmtDate } from '../lib/format';

export function FileGlyph({ doc, className = 'h-5 w-5' }: { doc: { name: string; mime?: string | null }; className?: string }) {
  const m = doc.mime || '';
  const ext = doc.name.split('.').pop()?.toLowerCase() || '';
  if (m.startsWith('image/')) return <FileImage className={cx(className, 'text-info')} />;
  if (['xls', 'xlsx', 'csv'].includes(ext)) return <FileSpreadsheet className={cx(className, 'text-ok')} />;
  if (m === 'application/pdf' || ext === 'pdf') return <FileText className={cx(className, 'text-bad')} />;
  if (['doc', 'docx'].includes(ext)) return <FileText className={cx(className, 'text-info')} />;
  return <FileIcon className={cx(className, 'text-muted')} />;
}

type Group = 'none' | 'fy' | 'category';

export function DocumentsView({ clientId, matterId, openId, compact }: { clientId?: number; matterId?: number; openId?: number; compact?: boolean }) {
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('all');
  const [fy, setFy] = useState('all');
  const [group, setGroup] = useState<Group>(compact ? 'none' : 'fy');
  const [trash, setTrash] = useState(false);
  const [sel, setSel] = useState<Set<number>>(new Set());
  const [preview, setPreview] = useState<number | null>(openId ?? null);
  const [over, setOver] = useState(false);
  const quick = useQuick();

  const url = `/api/documents${qs({ client_id: clientId, matter_id: matterId, trash: trash ? '1' : '' })}`;
  const { data, loading } = useData<Doc[]>(url);
  useEffect(() => { setSel(new Set()); }, [clientId, matterId, trash]);
  useEffect(() => { if (openId) setPreview(openId); }, [openId]);

  const docs = data || [];
  const fys = useMemo(() => Array.from(new Set(docs.map((d) => d.fy).filter(Boolean) as string[])).sort().reverse(), [docs]);
  const catCounts = useMemo(() => { const m: Record<string, number> = {}; docs.forEach((d) => { m[d.category] = (m[d.category] || 0) + 1; }); return m; }, [docs]);

  const filtered = docs.filter((d) => {
    if (category !== 'all' && d.category !== category) return false;
    if (fy !== 'all' && d.fy !== fy) return false;
    if (q) {
      const hay = `${d.name} ${d.tags || ''} ${d.notes || ''} ${d.client_name || ''} ${d.matter_title || ''}`.toLowerCase();
      if (!q.toLowerCase().split(/\s+/).every((w) => hay.includes(w))) return false;
    }
    return true;
  });

  const groups = useMemo(() => {
    if (group === 'none') return [{ key: '', label: '', items: filtered }];
    const m = new Map<string, Doc[]>();
    filtered.forEach((d) => { const k = (group === 'fy' ? d.fy : d.category) || (group === 'fy' ? 'No year' : 'Other'); m.set(k, [...(m.get(k) || []), d]); });
    const keys = Array.from(m.keys()).sort((a, b) => (group === 'fy' ? b.localeCompare(a) : a.localeCompare(b)));
    return keys.map((k) => ({ key: k, label: group === 'fy' ? (k === 'No year' ? k : `FY ${k}`) : k, items: m.get(k)! }));
  }, [filtered, group]);

  const toggle = (id: number) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const allSelected = filtered.length > 0 && filtered.every((d) => sel.has(d.id));

  const bulk = (action: string, extra: object = {}, msg?: string) =>
    attempt(() => api.post('/api/documents/bulk', { ids: Array.from(sel), action, ...extra }), msg).then(() => setSel(new Set()));

  const trashOne = async (d: Doc) => { await attempt(() => api.del(`/api/documents/${d.id}`), 'Moved to bin'); };
  const purge = async (d: Doc) => {
    if (await confirmDialog(`Permanently delete “${d.name}”?`, { detail: 'The file is removed from disk and cannot be recovered.', danger: true, confirmLabel: 'Delete forever' }))
      attempt(() => api.del(`/api/documents/${d.id}?purge=1`), 'Deleted');
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation(); setOver(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length) quick.upload({ clientId, matterId, files });
  };

  return (
    <div data-dropzone onDragOver={(e) => { if (Array.from(e.dataTransfer.types).includes('Files')) { e.preventDefault(); setOver(true); } }} onDragLeave={() => setOver(false)} onDrop={onDrop}
      className={cx('relative rounded-xl transition', over && 'ring-2 ring-accent ring-offset-2 ring-offset-bg')}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input className="!pl-9" placeholder="Search file name, tag, note…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {fys.length > 0 && (
          <Select className="!w-36" value={fy} onChange={(e) => setFy(e.target.value)} aria-label="Financial year">
            <option value="all">All years</option>{fys.map((f) => <option key={f} value={f}>FY {f}</option>)}
          </Select>
        )}
        {!compact && <Segmented<Group> value={group} onChange={setGroup} options={[{ key: 'fy', label: 'By year' }, { key: 'category', label: 'By type' }, { key: 'none', label: 'Flat' }]} />}
        <Segmented<'files' | 'bin'> value={trash ? 'bin' : 'files'} onChange={(v) => setTrash(v === 'bin')} options={[{ key: 'files', label: 'Files' }, { key: 'bin', label: 'Bin' }]} />
        {!trash && <Button variant="primary" icon={<UploadCloud className="h-4 w-4" />} onClick={() => quick.upload({ clientId, matterId })}>Upload</Button>}
      </div>

      {!trash && docs.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-1.5">
          <Chip active={category === 'all'} onClick={() => setCategory('all')}>All <i className="not-italic opacity-60">{docs.length}</i></Chip>
          {DOC_CATEGORIES.filter((c: string) => catCounts[c]).map((c: string) => <Chip key={c} active={category === c} onClick={() => setCategory(c)}>{c} <i className="not-italic opacity-60">{catCounts[c]}</i></Chip>)}
        </div>
      )}

      {sel.size > 0 && (
        <div className="anim-pop sticky top-0 z-10 mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-accent/40 bg-surface px-3 py-2 shadow-pop">
          <b className="text-sm">{sel.size} selected</b>
          {trash ? (
            <Button size="sm" icon={<RotateCcw className="h-3.5 w-3.5" />} onClick={() => bulk('restore', {}, 'Restored')}>Restore</Button>
          ) : (<>
            <Select className="!w-40 !py-1 text-xs" value="" onChange={(e) => e.target.value && bulk('category', { category: e.target.value }, 'Category updated')}>
              <option value="">Change category…</option>{DOC_CATEGORIES.map((c: string) => <option key={c}>{c}</option>)}
            </Select>
            <Button size="sm" variant="danger" icon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => bulk('trash', {}, 'Moved to bin')}>Move to bin</Button>
          </>)}
          <Button size="sm" variant="ghost" onClick={() => setSel(new Set())}>Clear</Button>
        </div>
      )}

      <div className="card overflow-hidden">
        {loading && !data ? <Spinner /> : filtered.length === 0 ? (
          docs.length === 0 ? (
            <Empty icon={<UploadCloud className="h-6 w-6" />} title={trash ? 'The bin is empty' : 'No documents here yet'}
              hint={trash ? 'Deleted files stay here until you remove them for good.' : 'Drag files onto this page, or use Upload. They are sorted by name automatically.'}
              action={!trash && <Button variant="primary" onClick={() => quick.upload({ clientId, matterId })}>Upload documents</Button>} />
          ) : <Empty title="No documents match these filters" action={<Button size="sm" onClick={() => { setQ(''); setCategory('all'); setFy('all'); }}>Clear filters</Button>} />
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-line bg-sunken/50"><tr>
              <th className="w-10 px-4 py-2.5"><input type="checkbox" className="h-4 w-4 accent-[rgb(var(--accent))]" checked={allSelected} onChange={() => setSel(allSelected ? new Set() : new Set(filtered.map((d) => d.id)))} aria-label="Select all" /></th>
              <th className="th">Name</th>
              <th className="th hidden md:table-cell">Type</th>
              <th className="th hidden lg:table-cell">Matter</th>
              <th className="th hidden sm:table-cell text-right">Size</th>
              <th className="th hidden sm:table-cell">Added</th>
              <th className="w-12" />
            </tr></thead>
            {groups.map((g) => (
              <tbody key={g.key} className="divide-y divide-line">
                {g.label && <tr className="bg-sunken/40"><td colSpan={7} className="px-4 py-1.5 text-xs font-semibold text-muted"><Layers className="mr-1.5 inline h-3.5 w-3.5" />{g.label} <span className="font-normal">· {g.items.length}</span></td></tr>}
                {g.items.map((d) => (
                  <tr key={d.id} className={cx('transition hover:bg-sunken/40', sel.has(d.id) && 'bg-accent/5')}>
                    <td className="px-4 py-2.5"><input type="checkbox" className="h-4 w-4 accent-[rgb(var(--accent))]" checked={sel.has(d.id)} onChange={() => toggle(d.id)} aria-label={`Select ${d.name}`} /></td>
                    <td className="max-w-[320px] px-4 py-2.5">
                      <button className="flex w-full items-center gap-2.5 text-left" onClick={() => setPreview(d.id)}>
                        <FileGlyph doc={d} />
                        <span className="min-w-0"><span className="block truncate font-medium hover:underline">{d.name}</span>
                          <span className="block truncate text-xs text-muted">{!clientId && d.client_name}{d.tags ? `${!clientId ? ' · ' : ''}${d.tags}` : ''}{!clientId || d.tags ? '' : ''}</span></span>
                      </button>
                    </td>
                    <td className="hidden px-4 py-2.5 md:table-cell"><Badge tone="muted">{d.category}</Badge></td>
                    <td className="hidden px-4 py-2.5 lg:table-cell">{d.matter_ref ? <Link className="text-xs text-muted hover:text-ink hover:underline" to={`/matters/${d.matter_id}`}>{d.matter_ref}</Link> : <span className="text-xs text-muted">—</span>}</td>
                    <td className="hidden px-4 py-2.5 text-right text-xs tabular-nums text-muted sm:table-cell">{fileSize(d.size)}</td>
                    <td className="hidden px-4 py-2.5 text-xs text-muted sm:table-cell">{fmtDate(d.uploaded_at.slice(0, 10))}</td>
                    <td className="px-2 py-2.5 text-right">
                      <Menu trigger={<button className="rounded-lg p-1.5 text-muted hover:bg-sunken hover:text-ink" aria-label="Actions"><MoreHorizontal className="h-4 w-4" /></button>}>
                        {(close) => (<>
                          {!trash && <MenuItem icon={<Eye className="h-4 w-4" />} onClick={() => { close(); setPreview(d.id); }}>Preview &amp; details</MenuItem>}
                          <a href={`/api/documents/${d.id}/file?download=1`} className="flex w-full items-center gap-2.5 px-3 py-2 text-sm hover:bg-sunken" onClick={close}><Download className="h-4 w-4 text-muted" />Download</a>
                          {trash ? (<>
                            <MenuItem icon={<RotateCcw className="h-4 w-4" />} onClick={() => { close(); attempt(() => api.post(`/api/documents/${d.id}/restore`), 'Restored'); }}>Restore</MenuItem>
                            <MenuItem danger icon={<Trash2 className="h-4 w-4" />} onClick={() => { close(); purge(d); }}>Delete forever</MenuItem>
                          </>) : <MenuItem danger icon={<Trash2 className="h-4 w-4" />} onClick={() => { close(); trashOne(d); }}>Move to bin</MenuItem>}
                        </>)}
                      </Menu>
                    </td>
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        )}
      </div>
      <DocPreview doc={docs.find((d) => d.id === preview) || null} onClose={() => setPreview(null)} />
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button onClick={onClick} className={cx('rounded-full border px-3 py-1 text-xs font-medium transition', active ? 'border-accent bg-accent/10 text-ink' : 'border-line bg-surface text-muted hover:text-ink')}>{children}</button>;
}

export function DocPreview({ doc, onClose }: { doc: Doc | null; onClose: () => void }) {
  const [form, setForm] = useState({ name: '', category: 'Other', fy: '', tags: '', notes: '', matter_id: '' });
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (doc) { setForm({ name: doc.name, category: doc.category, fy: doc.fy || '', tags: doc.tags || '', notes: doc.notes || '', matter_id: doc.matter_id ? String(doc.matter_id) : '' }); setDirty(false); }
  }, [doc?.id, doc?.name, doc?.category]);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => { setForm((f) => ({ ...f, [k]: e.target.value })); setDirty(true); };
  if (!doc) return <Drawer open={false} onClose={onClose} title="" children={null} />;
  const inline = doc.mime === 'application/pdf' || (doc.mime || '').startsWith('image/') || doc.mime === 'text/plain';
  const src = `/api/documents/${doc.id}/file`;
  const save = () => attempt(() => api.put(`/api/documents/${doc.id}`, { ...form, matter_id: form.matter_id ? Number(form.matter_id) : null }), 'Saved').then(() => setDirty(false));

  return (
    <Drawer open onClose={onClose} title={doc.name} width="max-w-4xl">
      <div className="grid h-full lg:grid-cols-[1fr_300px]">
        <div className="min-h-[320px] border-b border-line bg-sunken lg:border-b-0 lg:border-r">
          {inline ? (
            doc.mime?.startsWith('image/') ? <div className="flex h-full items-center justify-center p-4"><img src={src} alt={doc.name} className="max-h-full max-w-full rounded-lg shadow-card" /></div>
              : <iframe title={doc.name} src={src} className="h-full min-h-[480px] w-full" />
          ) : (
            <Empty icon={<FileGlyph doc={doc} className="h-7 w-7" />} title="No inline preview for this file type" hint="Download it to open in Word, Excel or another app."
              action={<a className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand px-3.5 text-sm font-medium text-brand-ink" href={`${src}?download=1`}><Download className="h-4 w-4" />Download</a>} />
          )}
        </div>
        <div className="space-y-4 p-4">
          <div className="text-xs text-muted"><b className="text-ink">{doc.client_name}</b> · {fileSize(doc.size)} · added {fmtDate(doc.uploaded_at.slice(0, 10))}</div>
          <Field label="File name"><Input value={form.name} onChange={set('name')} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Category"><Select value={form.category} onChange={set('category')}>{DOC_CATEGORIES.map((c: string) => <option key={c}>{c}</option>)}</Select></Field>
            <Field label="Year"><Input value={form.fy} onChange={set('fy')} placeholder="2024-25" /></Field>
          </div>
          <Field label="Linked matter"><MatterSelect clientId={String(doc.client_id)} value={form.matter_id} onChange={(v) => { setForm((f) => ({ ...f, matter_id: v })); setDirty(true); }} /></Field>
          <Field label="Tags"><Input value={form.tags} onChange={set('tags')} placeholder="comma separated" /></Field>
          <Field label="Notes"><Textarea value={form.notes} onChange={set('notes')} /></Field>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" icon={<Save className="h-4 w-4" />} disabled={!dirty} onClick={save}>Save</Button>
            <a className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 text-sm font-medium hover:bg-sunken" href={`${src}?download=1`}><Download className="h-4 w-4" />Download</a>
            {doc.matter_id && <Link to={`/matters/${doc.matter_id}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 text-sm font-medium hover:bg-sunken"><Briefcase className="h-4 w-4" />Matter</Link>}
          </div>
        </div>
      </div>
    </Drawer>
  );
}
