# ReconFlow — Customer Reconciliation & Claims Platform

Automated invoice-to-payment reconciliation, mismatch resolution, and claims
management. Ingests SAP invoices and customer payment statements, matches
them with a configurable rules engine, classifies discrepancies, and routes
what can't be auto-resolved into a claims workflow with a full audit trail.

## Features

- **Auth**: session login (bcrypt + httpOnly JWT cookie), every API route gated
- **Matching engine**: exact-reference, amount+date-tolerance, and fuzzy-reference
  matching strategies, with severity classification and auto-resolution
- **Configurable rules**: matching thresholds live in a `settings` table, editable
  from the UI — not hardcoded constants
- **Background jobs**: reconciliation runs, CSV imports, and demo-dataset
  generation run async with live progress, not blocking HTTP requests
- **Claims workflow**: explicit state machine (`submitted → under_review →
  approved/rejected/adjustment_created → paid`), enforced server-side
- **Drill-downs**: invoice, mismatch, claim, and customer 360 pages with
  comment threads and claim evidence attachments
- **CSV import** with dry-run validation preview, plus a synthetic dataset
  generator for realistic-scale demo data (thousands of invoices)
- **Dashboards**: KPIs, reconciliation trend, severity breakdown, aging buckets
- **Global search**, aging notifications, CSV export, full audit log
- **API docs** at `/api/docs` (OpenAPI/Swagger)

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | React 19, Vite, React Router, React Query, Recharts |
| Backend | Node/Express (ESM), raw `pg` (no ORM — see `docs/ARCHITECTURE.md`) |
| Database | PostgreSQL, plain-SQL migrations (no ORM migration DSL) |
| Auth | bcrypt + JWT in an httpOnly cookie |
| Docs | OpenAPI via swagger-jsdoc |
| Tests | Jest + Supertest |
| Deploy | Docker Compose (db + server + client) |

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the design and, just as
important, what was deliberately left out and why. See
[`docs/SECURITY.md`](docs/SECURITY.md) for the specific measures taken.

## Project structure

```
server/       Express API — layered by module (see docs/ARCHITECTURE.md)
client/       React frontend (Vite)
sample_data/  Tiny bundled CSV sample (4 invoices, 5 statements) for a quick demo
docs/         Architecture & security notes
```

## Running it

### Option A — Docker Compose (recommended)

```bash
cp .env.example .env    # edit if you want non-default credentials/ports
docker compose up --build
```

- Frontend: http://localhost:8080
- API: http://localhost:5001 (see `.env` for the actual port)

### Option B — local dev (two terminals)

Requires a running Postgres reachable at the URL in `server/.env`.

```bash
# terminal 1
cd server
npm install
cp .env.example .env     # edit DATABASE_URL etc.
npm run migrate
npm start                 # http://localhost:5000

# terminal 2
cd client
npm install
npm run dev                # http://localhost:5173
```

Log in with the admin credentials from `server/.env` (defaults:
`admin@reconciliation.local` / `ChangeMe123!` — change these before showing
this to anyone).

### Loading data

From the **Data & Jobs** page in the app:
- **Load bundled sample data** — the original tiny 4-invoice demo set
- **Generate demo dataset** — thousands of realistic synthetic invoices/statements
- **Run reconciliation** — runs the matching engine as a background job

Or via CLI: `npm run seed:sample` / `npm run seed:large -- --invoices=2000` from `server/`.

## Tests

```bash
cd server && npm test
```

## API docs

With the server running: http://localhost:5000/api/docs

## Sample data included

The bundled `sample_data/` CSVs (4 invoices, 5 statements) reproduce the
original demo scenario: 2 mismatches (₹500 and ₹2000 differences), 2
auto-generated claims. Use **Generate demo dataset** in the UI for a
realistic-scale dataset instead.
"# recon" 
