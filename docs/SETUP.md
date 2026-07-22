# Setup & Run

## Option A — Docker (easiest, one command)

Requires Docker Desktop running.

```bash
cp .env.example .env
docker compose up --build
```

Open:
- App: http://localhost:8080
- API: http://localhost:5001

Log in with the credentials from `.env` (defaults: `admin@reconciliation.local` / `ChangeMe123!`).

Stop it with `docker compose down`.

## Option B — Run locally (no Docker), two terminals

Needs a Postgres server reachable from your machine (Docker or native).

**Terminal 1 — backend**
```bash
cd server
npm install
cp .env.example .env        # edit DATABASE_URL to point at your Postgres
npm run migrate             # creates tables
npm run seed:admin          # creates the admin login
npm start                    # http://localhost:5000
```

**Terminal 2 — frontend**
```bash
cd client
npm install
npm run dev                  # http://localhost:5173
```

Open http://localhost:5173 and log in with the admin credentials from `server/.env`.

## Loading data

Once logged in, go to **Data & Jobs** in the sidebar:
- **Load bundled sample data** — tiny 4-invoice demo set
- **Generate demo dataset** — thousands of realistic invoices/statements
- **Run reconciliation** — runs the matching engine over whatever's loaded

## Running tests

```bash
cd server
npm test
```

## Troubleshooting

- **"Missing required env var"** on server start → you didn't copy `.env.example` to `.env`.
- **Can't connect to Postgres** → check `DATABASE_URL` in `server/.env` matches a Postgres instance that's actually running and reachable on that host/port.
- **Login fails** → confirm `ADMIN_EMAIL`/`ADMIN_PASSWORD` in `server/.env`, then run `npm run seed:admin` (in `server/`) to (re)create that user.
