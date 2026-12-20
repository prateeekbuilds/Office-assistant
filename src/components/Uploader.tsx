import React, { useCallback, useEffect, useRef, useState } from 'react';
import { UploadCloud, FileText, X, CheckCircle2, AlertCircle, Loader2, Copy } from 'lucide-react';
import { api, toast } from '../api';
import type { Doc } from '../types';
import { Modal, Button, Field, Input, Select, Badge, cx } from './ui';
import { ClientSelect, MatterSelect } from './forms';
import { DOC_CATEGORIES, guessCategory, guessFy } from '../../shared/rules.js';
import { fileSize } from '../lib/format';

type Staged = { id: number; file: File; category: string; fy: string; state: 'ready' | 'uploading' | 'done' | 'error'; message?: string; duplicate?: boolean };
let seq = 0;

const stage = (f: File): Staged => ({ id: ++seq, file: f, category: guessCategory(f.name), fy: guessFy(f.name, new Date().toISOString().slice(0, 10)), state: 'ready' });

export function UploadModal({ open, onClose, clientId, matterId, initialFiles }: { open: boolean; onClose: () => void; clientId?: number; matterId?: number; initialFiles?: File[] }) {
  const [client, setClient] = useState('');
  const [matter, setMatter] = useState('');
  const [tags, setTags] = useState('');
  const [items, setItems] = useState<Staged[]>([]);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setClient(clientId ? String(clientId) : '');
    setMatter(matterId ? String(matterId) : '');
    setTags('');
    setItems((initialFiles || []).map(stage));
    setBusy(false);
  }, [open, clientId, matterId, initialFiles]);

  const add = useCallback((files: FileList | File[]) => setItems((cur) => [...cur, ...Array.from(files).map(stage)]), []);
  const patch = (id: number, p: Partial<Staged>) => setItems((cur) => cur.map((i) => (i.id === id ? { ...i, ...p } : i)));

  const pending = items.filter((i) => i.state === 'ready' || i.state === 'error');

  const upload = async () => {
    setBusy(true);
    let ok = 0, dupes = 0;
    for (const it of pending) {
      patch(it.id, { state: 'uploading', message: undefined });
      const fd = new FormData();
      fd.append('client_id', client);
      if (matter) fd.append('matter_id', matter);
      fd.append('category', it.category);
      if (it.fy) fd.append('fy', it.fy);
      if (tags.trim()) fd.append('tags', tags.trim());
      fd.append('files', it.file);
      try {
        const res = await api.post<Doc[]>('/api/documents', fd);
        const dup = !!res[0]?.duplicate_of;
        if (dup) dupes += 1;
        ok += 1;
        patch(it.id, { state: 'done', duplicate: dup });
      } catch (e) {
        patch(it.id, { state: 'error', message: (e as Error).message });
      }
    }
    setBusy(false);
    if (ok) toast.ok(`${ok} file${ok > 1 ? 's' : ''} filed${dupes ? ` — ${dupes} looks like a duplicate of an existing file` : ''}`);
    setItems((cur) => {
      if (cur.every((i) => i.state === 'done')) setTimeout(onClose, 600);
      return cur;
    });
  };

  return (
    <Modal open={open} onClose={busy ? () => {} : onClose} size="lg" title="Upload documents"
      subtitle="Files are sorted automatically by name — check the category before filing."
      footer={<>
        <Button onClick={onClose} disabled={busy}>{items.length && items.every((i) => i.state === 'done') ? 'Close' : 'Cancel'}</Button>
        <Button variant="primary" loading={busy} disabled={!client || !pending.length} onClick={upload}>
          File {pending.length || ''} document{pending.length === 1 ? '' : 's'}
        </Button>
      </>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Client *"><ClientSelect value={client} onChange={(v) => { setClient(v); setMatter(''); }} disabled={!!clientId} /></Field>
        <Field label="Matter (optional)"><MatterSelect clientId={client} value={matter} onChange={setMatter} /></Field>
      </div>

      <div
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); if (e.dataTransfer.files.length) add(e.dataTransfer.files); }}
        onClick={() => input.current?.click()}
        className={cx('mt-4 flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed px-4 py-8 text-center transition',
          over ? 'border-accent bg-accent/5' : 'border-line hover:border-accent/60 hover:bg-sunken/50')}>
        <UploadCloud className="h-7 w-7 text-accent" />
        <div className="text-sm font-medium">Drop files here, or click to browse</div>
        <div className="text-xs text-muted">PDF, Word, Excel, images — up to 100 MB each</div>
        <input ref={input} type="file" multiple hidden onChange={(e) => { if (e.target.files) add(e.target.files); e.target.value = ''; }} />
      </div>

      {items.length > 0 && (
        <ul className="mt-4 divide-y divide-line rounded-xl border border-line">
          {items.map((it) => (
            <li key={it.id} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
              <FileText className="h-5 w-5 shrink-0 text-muted" />
              <div className="min-w-0 flex-1 basis-40">
                <div className="truncate text-sm font-medium" title={it.file.name}>{it.file.name}</div>
                <div className="text-xs text-muted">{fileSize(it.file.size)}{it.message && <span className="ml-2 text-bad">{it.message}</span>}</div>
              </div>
              {it.state === 'done' ? (
                <span className="flex items-center gap-1.5 text-xs text-ok"><CheckCircle2 className="h-4 w-4" /> Filed {it.duplicate && <Badge tone="warn"><Copy className="h-3 w-3" /> duplicate?</Badge>}</span>
              ) : it.state === 'uploading' ? (
                <Loader2 className="h-4 w-4 animate-spin text-muted" />
              ) : (
                <>
                  <Select className="!w-40 !py-1.5 text-xs" value={it.category} onChange={(e) => patch(it.id, { category: e.target.value })}>
                    {DOC_CATEGORIES.map((c: string) => <option key={c}>{c}</option>)}
                  </Select>
                  <Input className="!w-24 !py-1.5 text-xs" value={it.fy} placeholder="FY" onChange={(e) => patch(it.id, { fy: e.target.value })} aria-label="Financial year" />
                  {it.state === 'error' && <AlertCircle className="h-4 w-4 text-bad" />}
                  <button className="rounded p-1 text-muted hover:bg-sunken hover:text-ink" aria-label="Remove" onClick={() => setItems((c) => c.filter((x) => x.id !== it.id))}><X className="h-4 w-4" /></button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {items.length > 0 && <div className="mt-4"><Field label="Tags for all files (optional)"><Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="e.g. scn, itc, reconciliation" /></Field></div>}
    </Modal>
  );
}
