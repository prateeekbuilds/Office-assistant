import { useCallback, useEffect, useRef, useState } from 'react';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

let version = 0;
const listeners = new Set<() => void>();
/** Tell every mounted useData() to refetch. Called automatically after any successful write. */
export function invalidate() { version += 1; listeners.forEach((l) => l()); }

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      credentials: 'same-origin',
      headers: body && !isForm ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? (isForm ? (body as FormData) : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Is NyayDesk still running?');
  }
  const text = await res.text();
  let data: any = null;
  try { data = text ? JSON.parse(text) : null; } catch { /* non-JSON */ }
  if (!res.ok) {
    if (res.status === 401) window.dispatchEvent(new Event('nd:unauth'));
    throw new ApiError(res.status, data?.error || res.statusText || 'Request failed');
  }
  if (method !== 'GET') invalidate();
  return data as T;
}

export const api = {
  get: <T,>(url: string) => request<T>('GET', url),
  post: <T,>(url: string, body?: unknown) => request<T>('POST', url, body ?? {}),
  put: <T,>(url: string, body?: unknown) => request<T>('PUT', url, body ?? {}),
  del: <T,>(url: string) => request<T>('DELETE', url),
};

export function qs(params: Record<string, string | number | null | undefined | false>) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '' && v !== false) p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : '';
}

/** Fetch + cache-by-url. Refetches whenever any mutation succeeds (cheap and always consistent). */
export function useData<T>(url: string | null) {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(!!url);
  const seq = useRef(0);

  const load = useCallback(() => {
    if (!url) { setData(undefined); setLoading(false); return; }
    const mine = ++seq.current;
    api.get<T>(url)
      .then((d) => { if (mine === seq.current) { setData(d); setError(null); } })
      .catch((e: Error) => { if (mine === seq.current) setError(e.message); })
      .finally(() => { if (mine === seq.current) setLoading(false); });
  }, [url]);

  useEffect(() => { setLoading(!!url); load(); }, [load, url]);
  useEffect(() => {
    listeners.add(load);
    return () => { listeners.delete(load); };
  }, [load]);

  return { data, error, loading, reload: load };
}

// ---------- tiny global toast + confirm bus ----------
type ToastMsg = { id: number; tone: 'ok' | 'bad' | 'info'; text: string };
const toastSubs = new Set<(t: ToastMsg) => void>();
let toastId = 0;
const push = (tone: ToastMsg['tone'], text: string) => { const t = { id: ++toastId, tone, text }; toastSubs.forEach((s) => s(t)); };
export const toast = {
  ok: (t: string) => push('ok', t),
  err: (t: string) => push('bad', t),
  info: (t: string) => push('info', t),
  subscribe: (fn: (t: ToastMsg) => void) => { toastSubs.add(fn); return () => { toastSubs.delete(fn); }; },
};

type ConfirmReq = { message: string; detail?: string; confirmLabel?: string; danger?: boolean; resolve: (v: boolean) => void };
let confirmHandler: ((r: ConfirmReq) => void) | null = null;
export const setConfirmHandler = (fn: ((r: ConfirmReq) => void) | null) => { confirmHandler = fn; };
export function confirmDialog(message: string, opts: { detail?: string; confirmLabel?: string; danger?: boolean } = {}) {
  return new Promise<boolean>((resolve) => {
    if (!confirmHandler) return resolve(window.confirm(message));
    confirmHandler({ message, resolve, ...opts });
  });
}

/** Run an async action, toast any error. Returns the result or undefined. */
export async function attempt<T>(fn: () => Promise<T>, okMsg?: string): Promise<T | undefined> {
  try {
    const r = await fn();
    if (okMsg) toast.ok(okMsg);
    return r;
  } catch (e) {
    toast.err((e as Error).message);
    return undefined;
  }
}
