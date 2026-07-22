# Architecture

## Overview

```mermaid
flowchart LR
    subgraph Client["React SPA (Vite)"]
        UI[Pages / Components]
        RQ[React Query cache]
        UI --> RQ
    end

    subgraph Server["Express API"]
        MW[helmet · cors · rate-limit · auth]
        Routes[Route modules]
        Jobs[In-process job runner]
        MW --> Routes
        Routes --> Jobs
    end

    DB[(PostgreSQL)]

    Client -- "fetch, credentials: include" --> MW
    Routes -- "parameterized SQL via pg" --> DB
    Jobs -- "progress updates" --> DB
```

Two processes, one database. No message broker, no cache layer, no service mesh —
at this scale (a handful of tables, single-digit-thousands of rows, one server
instance) those would add operational surface without solving a real problem.
See "What was deliberately left out" below for the reasoning, not just the list.

## Backend layout

```
server/src/
  config/         env loading + validation (fails fast on boot if misconfigured)
  db/             connection pool, migration runner
  middleware/     auth, rate limiting, validation, audit logging, error handling
  modules/        one folder per domain: auth, invoices, statements,
                  reconciliation, mismatches, claims, customers, settings,
                  jobs, dataset, ops, search, audit, comments
  docs/           OpenAPI spec generation
  app.js          assembles the Express app (no side effects, importable by tests)
  server.js       boot sequence: wait for DB → migrate → seed admin → listen
```

Each module is `routes.js` (+ `service.js` for anything with real logic). Routes
stay thin — validation, calling the service, shaping the response. Business
logic lives in services so it's unit-testable without spinning up HTTP.

### Why modules, not a single `routes.js`

The original prototype had one 280-line FastAPI file with every endpoint.
That's fine at 10 endpoints; this API has ~40. Splitting by domain means
finding "how claims transition" doesn't require scanning invoice CSV-upload
code first.

### Reconciliation engine

`modules/reconciliation/{matching,classifier,autoResolver}.js` are pure
functions — `(invoice, statements, settings) → result`. No DB access inside
them. `reconciliation.service.js` is the only place that reads/writes
Postgres; it calls the pure functions and persists their output. This split
is what makes `tests/reconcile.test.js` possible without a database at all,
and it's why the matching rules (severity thresholds, date tolerance, auto-
resolve cutoff) could move out of hardcoded constants into the `settings`
table without touching the algorithm.

### Background jobs

Reconciliation runs, CSV imports, and demo-dataset generation can take
seconds to tens of seconds over a few thousand rows — too slow for a
synchronous request/response. `modules/jobs/jobs.service.js` provides
`runJob(type, user, worker)`: it inserts a `jobs` row, returns it immediately
(HTTP 202), and runs `worker` in the background, updating `processed`/`status`
as it goes. The frontend polls `GET /api/jobs/:id` and renders a progress bar.

This is an **in-process** runner, not a queue. It's a `jobs` table plus a
promise, not BullMQ/Redis. That's a deliberate ceiling: it works because the
app runs as one instance and jobs finish in well under a minute. It would
stop being enough if jobs needed to survive a server restart mid-run, or if
there were multiple server instances (a job's "background" work only exists
in the process that created it). The upgrade path is well-known if that
changes — swap `runJob`'s body for enqueueing to a real queue, keep the same
`jobs` table as the status source of truth.

## Frontend layout

```
client/src/
  api/         one file per backend module, thin fetch wrappers
  auth/        session context + route guard
  components/  shared UI (tables, modals, badges, layout, charts wiring)
  pages/       one file per route
  charts/      recharts wrappers
  hooks/       useJobPolling, useTheme
```

React Query owns all server state (caching, refetch, loading/error states) —
there's no separate Redux/Zustand store, because there's no meaningful client
state that isn't either "form input" (local `useState`) or "data from the
API" (React Query's job). Adding a global store here would be state
management for its own sake.

## Data model

`invoices` and `customer_statements` are the two source-of-truth tables (SAP
invoices, customer payment records). `reconciliation_results` is the output
of matching them — one row per invoice, upserted on every run. `claims` are
generated from mismatches and move through an explicit state machine
(`submitted → under_review → approved/rejected/adjustment_created → paid`),
enforced in `claims.service.js`'s `VALID_TRANSITIONS` map plus a DB `CHECK`
constraint as a second line of defense. `comments` and `attachments` attach
to either a mismatch or a claim via `(entity_type, entity_id)`. `audit_log`
records every mutating request. `settings` is a key/value table the matching
engine reads at the start of each run — see Security doc for why this
exists.

## What was deliberately left out, and why

- **No ORM.** Four core tables, ~15 total, mostly straightforward queries.
  Prisma/Sequelize would add a schema DSL, a migration format to learn, and a
  query builder abstraction on top of SQL that's already readable. Raw `pg`
  with parameterized queries is less code and exactly as safe.
- **No microservices.** One deployable API, one frontend, one database. This
  is the entire problem's natural size; splitting it into services would
  multiply deploy/observability surface for zero scaling benefit at this
  volume.
- **No Redis/caching layer.** Every query here is either a simple indexed
  lookup or a small aggregate over thousands of rows — Postgres handles that
  in single-digit milliseconds. Caching without a measured latency problem is
  complexity paid for on spec.
- **No message queue.** Covered above under background jobs.
- **No refresh-token rotation.** Sessions are a single JWT in an httpOnly
  cookie with an 8-hour expiry. Refresh-token rotation solves "revoke access
  without waiting for expiry" and "survive short-lived access tokens at high
  security bar" — neither applies to a single-admin demo platform. Revisit
  if this becomes multi-user with real account lifecycle needs.
