# Farm Ledger coding rules

- Keep the app local-only: Node.js/TypeScript, npm workspaces, Express, better-sqlite3, React, and Vite. Do not add hosting, cloud databases, or cloud services.
- Follow `docs/SPEC.md` and the user-approved local stack. Keep changes scoped to the current phase.
- Backend modules use `routes.ts` for HTTP, `service.ts` for business rules, `repo.ts` as the only SQL layer, and `schema.ts` for Zod validation.
- Keep frontend features self-contained; shared UI belongs in `components/ui` and shared helpers in `lib`. Use named exports and the `@/` alias.
- Store money as integer paisa and dates as AD ISO text. Keep business logic pure and cover it with focused tests.
- Use numbered SQL migrations; never edit an applied migration. Keep all multi-table writes transactional.
- Never commit `.env`, secrets, or `backend/data/` database/backup files. Never hard-code passwords.
- Run the relevant tests and typechecks after changes; update README and architecture/plan docs when directly affected.
