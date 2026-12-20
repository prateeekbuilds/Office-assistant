// Integration tests: boots the real Express app against a throw-away data directory.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nyaydesk-test-'));
process.env.NYAY_DATA_DIR = dataDir;

let server, base, cookie = '';
const { createApp } = await import('../server/index.js');
const { gstinChecksum } = await import('../shared/rules.js');

async function api(method, url, body, headers = {}) {
  const isForm = body instanceof FormData;
  const res = await fetch(base + url, {
    method,
    headers: { ...(body && !isForm ? { 'content-type': 'application/json' } : {}), ...(cookie ? { cookie } : {}), ...headers },
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  });
  const set = res.headers.get('set-cookie');
  if (set) cookie = set.split(';')[0];
  const text = await res.text();
  let json; try { json = JSON.parse(text); } catch { json = text; }
  return { status: res.status, json, headers: res.headers };
}

before(async () => {
  await new Promise((resolve) => { server = createApp().listen(0, '127.0.0.1', resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });

test('API is locked until the first user is created and signed in', async () => {
  assert.equal((await api('GET', '/api/clients')).status, 401);
  const s = await api('GET', '/api/auth/status');
  assert.equal(s.json.needsSetup, true);
  assert.equal((await api('POST', '/api/auth/setup', { name: 'Adv. Test', username: 'adv', password: 'short' })).status, 400);
  const ok = await api('POST', '/api/auth/setup', { name: 'Adv. Test', username: 'adv', password: 'longenough1', officeName: 'Test Chambers' });
  assert.equal(ok.status, 201);
  assert.equal((await api('POST', '/api/auth/setup', { name: 'x', username: 'y', password: 'longenough1' })).status, 403);
  assert.equal((await api('GET', '/api/clients')).status, 200);
});

test('clients: GSTIN is validated (checksum) and PAN/state are derived', async () => {
  const bad = await api('POST', '/api/clients', { name: 'Bad Co', gstin: '27AAAFR1234F1ZZ' });
  assert.equal(bad.status, 400);
  const first14 = '27AAAFR1234F1Z';
  const gstin = first14 + gstinChecksum(first14);
  const ok = await api('POST', '/api/clients', { name: 'Good Co', gstin, gst_scheme: 'Regular – Monthly' });
  assert.equal(ok.status, 201);
  assert.equal(ok.json.pan, 'AAAFR1234F');
  assert.equal(ok.json.state_code, '27');
  assert.equal(ok.json.entity_type, 'Partnership Firm / LLP');
});

let clientId, matterId;
test('matters: create with checklist, status change writes a timeline event', async () => {
  clientId = (await api('POST', '/api/clients', { name: 'Matter Client' })).json.id;
  const m = await api('POST', '/api/matters', { client_id: clientId, title: 'SCN test', category: 'GST', due_date: '2030-01-10', checklist: ['Copy of SCN', 'Books'] });
  assert.equal(m.status, 201);
  assert.match(m.json.ref_no, /^M-\d{4}-\d{3}$/);
  matterId = m.json.id;
  assert.equal(m.json.checklist_total, 2);
  await api('PUT', `/api/matters/${matterId}`, { status: 'drafting' });
  const detail = await api('GET', `/api/matters/${matterId}`);
  assert.ok(detail.json.events.some((e) => e.title.includes('Drafting')));
  assert.equal((await api('PUT', `/api/matters/${matterId}`, { status: 'nonsense' })).status, 400);
});

test('hearings and tasks', async () => {
  const h = await api('POST', '/api/hearings', { matter_id: matterId, hearing_date: '2030-01-05', hearing_time: '11:00', purpose: 'PH' });
  assert.equal(h.status, 201);
  assert.equal(h.json.client_name, 'Matter Client');
  const t = await api('POST', '/api/tasks', { matter_id: matterId, title: 'Draft reply', due_date: '2030-01-03' });
  const done = await api('PUT', `/api/tasks/${t.json.id}`, { done: true });
  assert.equal(done.json.done, 1);
  assert.ok(done.json.done_at);
});

test('documents: upload, categorise from file name, download, dedupe warning, bin & purge', async () => {
  const form = () => {
    const f = new FormData();
    f.append('client_id', String(clientId));
    f.append('matter_id', String(matterId));
    f.append('files', new Blob(['%PDF-1.4 fake'], { type: 'application/pdf' }), 'SCN DRC-01 FY 2021-22.pdf');
    return f;
  };
  const up = await api('POST', '/api/documents', form());
  assert.equal(up.status, 201);
  const doc = up.json[0];
  assert.equal(doc.category, 'Notice');
  assert.equal(doc.fy, '2021-22');
  const dl = await fetch(`${base}/api/documents/${doc.id}/file`, { headers: { cookie } });
  assert.equal(dl.status, 200);
  assert.equal(dl.headers.get('content-type'), 'application/pdf');
  const again = await api('POST', '/api/documents', form());
  assert.equal(again.json[0].duplicate_of, doc.id);
  const bad = new FormData();
  bad.append('client_id', String(clientId));
  bad.append('files', new Blob(['x']), 'virus.exe');
  assert.equal((await api('POST', '/api/documents', bad)).status, 400);
  assert.equal((await api('DELETE', `/api/documents/${doc.id}?purge=1`)).status, 409); // must be binned first
  await api('DELETE', `/api/documents/${doc.id}`);
  assert.equal((await api('GET', '/api/documents?trash=1')).json.length, 1);
  assert.equal((await api('DELETE', `/api/documents/${doc.id}?purge=1`)).status, 200);
});

test('invoices: totals, payments and overpayment guard', async () => {
  const inv = await api('POST', '/api/invoices', { client_id: clientId, matter_id: matterId, issue_date: '2030-01-01', due_date: '2030-01-15', tax_rate: 18, items: [{ desc: 'Drafting', amount: 10000 }, { desc: 'Appearance', amount: 5000 }] });
  assert.equal(inv.status, 201);
  assert.equal(inv.json.total, 17700);
  assert.match(inv.json.number, /^INV\/2029-30\/001$/);
  assert.equal((await api('POST', `/api/invoices/${inv.json.id}/payments`, { amount: 99999, paid_date: '2030-01-02' })).status, 400);
  await api('POST', `/api/invoices/${inv.json.id}/payments`, { amount: 7700, paid_date: '2030-01-02', mode: 'UPI' });
  const got = await api('GET', `/api/invoices/${inv.json.id}`);
  assert.equal(got.json.balance, 10000);
  assert.equal(got.json.state, 'partial');
});

test('filings upsert and dashboard summary', async () => {
  const body = { client_id: clientId, return_type: 'GSTR-3B', period: '2030-01', due_date: '2030-02-20', status: 'filed', arn: 'AA123' };
  await api('PUT', '/api/filings', body);
  const again = await api('PUT', '/api/filings', { ...body, arn: 'AA999' });
  assert.equal(again.json.arn, 'AA999');
  assert.equal((await api('GET', '/api/filings')).json.length, 1);
  const dash = await api('GET', '/api/dashboard');
  assert.equal(dash.status, 200);
  assert.equal(dash.json.counts.open_matters, 1);
  assert.ok(dash.json.counts.outstanding > 0);
});

test('search finds clients, matters and respects short queries', async () => {
  assert.equal((await api('GET', '/api/search?q=Matter')).json.clients.length, 1);
  assert.equal((await api('GET', '/api/search?q=SCN')).json.matters.length, 1);
  assert.deepEqual((await api('GET', '/api/search?q=a')).json.clients, []);
});
