# Security

What's actually implemented, and why each choice was made. Not a checklist —
each item exists because of a specific attack it closes.

## Authentication

- **Password storage**: bcrypt, 12 rounds (`modules/auth/auth.service.js`).
  Never store or log plaintext passwords; bcrypt's cost factor makes offline
  brute-forcing of a stolen hash expensive.
- **Session**: JWT in an **httpOnly** cookie (`rp_session`), `sameSite: lax`,
  `secure` in production. httpOnly means client-side JS (including anything
  injected via XSS) cannot read the token — the main reason this beats
  storing a JWT in `localStorage`, which XSS can read trivially.
- **No refresh tokens**: single admin account, 8-hour expiry is enough. See
  `docs/ARCHITECTURE.md` for when this would need to change.

## Authorization

- `requireAuth` middleware gates every `/api/*` route except
  `/api/auth/login` and `/api/docs*`. Financial/customer data (invoice
  amounts, claims, customer names) is never served without a valid session —
  there's no "public read-only dashboard" leak.
- No RBAC: this is a single-admin tool by design (see project decisions).
  Nothing here should be read as "roles were skipped" — they were never in
  scope.

## Input validation

- Every mutating endpoint validates its body/query with **zod** schemas
  (`middleware/validate.js`) before touching the database. Malformed input
  gets a 400 with a structured error, not a stack trace or an SQL error
  leaking table/column names.
- **No raw SQL string interpolation anywhere** — every query in every
  `*.service.js` uses parameterized placeholders (`$1, $2, ...`) via `pg`.
  This is the actual SQL-injection defense; validation is a second layer on
  top of it, not a substitute.
- CSV uploads are parsed and validated row-by-row (`invoices.service.js` /
  `statements.service.js`) before insert — a `dryRun` mode lets a caller see
  validation errors without committing anything.

## Transport & headers

- **helmet** sets standard security headers (CSP, X-Content-Type-Options,
  no X-Powered-By, HSTS, etc.) on every response.
- **CORS** is locked to `CLIENT_ORIGIN` with `credentials: true` — not a
  wildcard `*`. A wildcard origin with credentials is explicitly disallowed
  by browsers for cookie-based auth anyway, but the intent here is explicit:
  only the known frontend origin may call this API with cookies attached.

## Abuse / brute-force protection

- **Rate limiting** (`express-rate-limit`): 300 req/min per IP on all of
  `/api`, and a much stricter 10 attempts / 15 min on `/api/auth/login`
  specifically — the login limiter exists to make credential-stuffing/brute-
  force against the single admin account slow enough to be impractical.

## File uploads

- CSV imports (`csvUpload`) use **memory storage** — the file is parsed and
  discarded, never written to disk, so there's no path-traversal or
  arbitrary-file-write surface from a crafted filename.
- Claim attachments (`attachmentUpload`) use **disk storage with a
  server-generated filename** (`randomUUID() + original extension`) — the
  client-supplied filename is never used as a path component, which is what
  prevents path traversal (`../../etc/passwd`-style names) and filename
  collisions.
- Attachment downloads are served through an **authenticated** route
  (`GET /api/claims/:claimNumber/attachments/:id/download`) that looks the
  file up by DB row, not by taking a path from the request — the uploads
  directory itself is never exposed via `express.static`.

## Auditability

- Every mutating request (resolve, claim update, comment, upload, settings
  change, reconciliation run, dataset generation) is logged to `audit_log`
  with who, what, when, and the request body — fire-and-forget on
  `res.on('finish')` so it can't add latency to or fail the actual request.
  This is what makes "who approved this claim and when" answerable after the
  fact, which matters for anything touching money.

## Error handling

- The centralized error handler (`middleware/errorHandler.js`) returns the
  real error message in development but a generic `"Internal server error"`
  in production for unexpected (non-`AppError`, non-validation) failures —
  stack traces and internal details never reach a client response in
  production.

## Secrets

- `JWT_SECRET`, `ADMIN_PASSWORD`, and `DATABASE_URL` are read from
  environment variables, never hardcoded. `server/.env` is gitignored;
  `server/.env.example` documents the shape without real values. Boot fails
  fast (`config/index.js`) if `DATABASE_URL` or `JWT_SECRET` are missing,
  rather than starting in a half-configured, insecure state.
