# NyayDesk — practice manager for GST & Income Tax advocates

One place for everything a tax advocate juggles: **clients, notices and appeals (matters), the hearing diary, the document vault, return-filing compliance, billing and draft letters.**

Runs entirely on your own machine — no cloud, no subscription. Data lives in the `data/` folder.

## Quick start

```bash
npm install
npm start          # builds the UI on first run, then opens on http://localhost:4000
```

First visit asks you to create a login. Want to look around first? **Settings → Load sample data** (clear it later with *Delete all*).

## What's inside

| Module | What it does |
|---|---|
| **Matters** | SCNs, ASMT-10, appeals, scrutiny, reassessment, penalty, ITAT/CIT(A) etc. Kanban + list, auto reference (M-2026-001), status timeline, per-type document checklist, **statutory last-date suggestion** from the notice date |
| **Hearing diary** | Month calendar + agenda, matter deadlines on the calendar, adjournments, printable cause list |
| **Documents** | Upload / drag-drop anywhere, auto-categorised (Notice, Reply, Order…) and FY-tagged from the file name, duplicate detection (SHA-256), preview, bulk actions, recycle bin |
| **Clients** | GSTIN/PAN validation with checksum, state / entity auto-derived, all matters, files, fees and returns per client |
| **Compliance** | Monthly GSTR-1 / 3B, QRMP, CMP-08, GSTR-4/9, ITR, tax audit, advance tax tracker with due dates |
| **Billing** | Numbered invoices, GST on fees, part-payments, overdue tracking, print-ready PDF, expenses |
| **Calculators** | Limitation / reply dates, GST late fee & interest, GSTIN / PAN verifier |
| **Drafts & letters** | Vakalatnama, SCN reply skeleton, appeal grounds, adjournment request, engagement letter, document request, hearing reminder — auto-filled from the matter |
| **⌘K search** | Across clients, matters and documents |

## Tech

Node 22.5+ · Express · SQLite (built-in node:sqlite, WAL — no native build) · React 18 + TypeScript + Vite + Tailwind. Domain rules (GSTIN checksum, limitation, due dates) are plain modules in `shared/`, used by both server and UI and unit-tested.

```
server/   API, auth, database, uploads      shared/  domain rules (limitation, compliance, GSTIN…)
src/      React app                          test/ tests/  API + unit tests
scripts/  seed, backup, dev
```

Scripts: `npm run dev` (hot reload) · `npm run build` · `npm test` · `npm run seed` · `npm run backup`

## Security notes

- Binds to `127.0.0.1` only. To share on an office network: `HOST=0.0.0.0 npm start` (use HTTPS/reverse proxy beyond a trusted LAN).
- scrypt-hashed password, signed HttpOnly session cookie, login lock-out after repeated failures, executable uploads blocked.
- Back up by copying `data/` (or `npm run backup`).

## Important

Limitation periods, due dates, late fees and templates are **planning aids**. Always verify against the notice/order and the law in force (extensions and notifications change often).
