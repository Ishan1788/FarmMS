# Farm Ledger

Farm Ledger is a local-only ledger for one egg-laying farm. The app, API, database, and backups run on your own computer; no hosting or cloud services are used.

The confirmed business requirements are in [Scope.md](./Scope.md). The selected local stack and phase checklist are in [docs/PLAN.md](./docs/PLAN.md).

## Requirements

- Node.js 22 or newer
- npm

## First-time setup

From the project root:

```powershell
npm install
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm run create-admin
```

The create-admin command prompts for the first Admin email and password. Use a password with at least 12 characters. It can only create the initial account once.

Phase 1 adds Admin user/role management, self-service password changes, per-user BS/AD calendar preferences, and the editable category and death-reason lists. Payment methods are fixed choices.

## Run in development

```powershell
npm run dev
```

Open <http://127.0.0.1:5173>. Vite proxies local API requests to Express on port 3001.

## Run as one local process

```powershell
npm start
```

This builds the frontend and backend, then serves the full app at <http://127.0.0.1:3001>.

## Database and backups

The default SQLite database is `backend/data/farm.db`. It is created and migrated automatically when the backend starts. To create a consistent SQLite backup after the app has initialized the database:

```powershell
npm run backup
```

Backups are written to `backend/data/backups/`. Database and backup files, `.env`, and dependencies are excluded from Git. Keep backup copies somewhere safe; the application does not upload data anywhere.

Configuration is in `.env`: `PORT` defaults to `3001`, `HOST` to `127.0.0.1`, and `DB_PATH` to `backend/data/farm.db`. Set `HOST=0.0.0.0` only if you want devices on your local Wi-Fi to access the app.

## Checks

```powershell
npm run typecheck
npm test
npm run build
```

## Folder map

- `backend/src/modules/` — API feature modules; routes handle HTTP, services hold business rules, and repositories own SQL.
- `backend/src/db/` — SQLite connection, numbered SQL migrations, and migration runner.
- `backend/scripts/` — initial Admin creation and safe local backup.
- `frontend/src/features/` — user-facing feature modules added phase by phase.
- `frontend/src/components/ui/` and `frontend/src/lib/` — shared UI and helpers.
- `docs/` — specification source, architecture, and phase checklist.
