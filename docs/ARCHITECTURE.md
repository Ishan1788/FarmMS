# Architecture

Farm Ledger runs entirely on the local computer. In development, Vite serves the React app and proxies `/api` requests to the Express API. In production, Express serves the built frontend and API from one local process.

An API request flows through Origin validation for state-changing requests, JSON parsing, request validation, authentication/role middleware, a route handler, a service containing business rules, and a repository that owns SQL. SQLite is opened with foreign keys and WAL enabled. Numbered SQL migrations are applied once and tracked in `schema_migrations`.

Passwords are hashed with Node.js `scrypt`. Login creates a random session token; only its SHA-256 hash is stored in SQLite. The raw token is sent in an HttpOnly, SameSite=Lax cookie. The database and backup files stay under `backend/data/` and are excluded from Git.
