## 1. Purpose

A simple web app for the farm owners to record what the farm spends, what it earns, and how many birds are alive, so they can see monthly cost, monthly income, net income and how much of the starting investment has been recovered. The birds are not laying yet; costs come first, egg sales come later.

The main goal is basic expense tracking that owners can extend themselves. Everything else exists to support that.
## 3. Out of scope for v1

Feed stock and feed costing, egg grades and egg stock, loose eggs, supplier credit, offline mode, receipt or photo uploads, audit logs with before/after values, a restore screen, Nepali-language screens, multiple houses or farms, native mobile apps.

## 4. Technology

| Part | Choice |
| --- | --- |
| Frontend | React + Vite + TypeScript |
| UI | Tailwind CSS + shadcn/ui; responsive, tested at 390 px (phone) and 1366x768 (desktop) |
| Charts | Recharts |
| API | Hono on Cloudflare Pages Functions |
| Database | Cloudflare D1 (SQLite) with Drizzle ORM and versioned migrations |
| Validation | Zod, shared between forms and API |
| Auth | Email + password, server-side sessions in an HttpOnly, Secure, SameSite=Lax cookie; login rate limit; CSRF protection |
| BS/AD dates | An npm converter such as @remotemerge/nepali-date-converter (supports 1975 to 2099 BS). Store AD in the database; convert for display |
| Reports | Excel/CSV and PDF generated in the browser (ExcelJS or SheetJS, and jsPDF with autotable) |
| Hosting | Cloudflare Pages on the free subdomain |

