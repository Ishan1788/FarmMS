# Architecture

Farm Ledger runs entirely on the local computer. In development, Vite serves the React app and proxies `/api` requests to the Express API. In production, Express serves the built frontend and API from one local process.

An API request flows through Origin validation for state-changing requests, JSON parsing, request validation, authentication/role middleware, a route handler, a service containing business rules, and a repository that owns SQL. User administration is Admin-only; categories and death-reason lists can be changed by Admins and Editors, while authenticated users can read them. SQLite is opened with foreign keys and WAL enabled. Numbered SQL migrations are applied once and tracked in `schema_migrations`.

Passwords are hashed with Node.js `scrypt`. Login creates a random session token; only its SHA-256 hash is stored in SQLite. The raw token is sent in an HttpOnly, SameSite=Lax cookie. The database and backup files stay under `backend/data/` and are excluded from Git.

The browser converts dates between BS and AD with the Nepali date converter. API and database dates remain AD ISO strings. Each user's BS/AD preference is stored on the user record; Nepali month and Shrawan-to-Ashadh fiscal-year boundaries are converted to AD before querying.
