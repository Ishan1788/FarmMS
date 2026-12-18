# Layer Farm Ledger: Build Specification v1

Confirmed design for one poultry house with 3,000 birds. Written for an AI coding agent, 16 December 2026. This replaces the earlier PRD where they differ.

## 1. Purpose

A simple web app for the farm owners to record what the farm spends, what it earns, and how many birds are alive, so they can see monthly cost, monthly income, net income and how much of the starting investment has been recovered. The birds are not laying yet; costs come first, egg sales come later.

The main goal is basic expense tracking that owners can extend themselves. Everything else exists to support that.

## 2. Confirmed decisions

- One farm, one house, one opening flock of 3,000 birds that are not yet laying. The laying start date is unknown and is entered later.
- Works well on a phone (daily entry) and on a desktop (reports, finance). Online only; no offline mode.
- Dates are shown in BS with the AD date beside them. A header switch flips the main calendar between BS and AD (BS default, remembered per user). Exports carry both date columns.
- English labels everywhere. Amounts use lakh/crore grouping, for example Rs 1,50,000.
- Feed is an expense on the purchase date. There is no feed stock tracking.
- Investment (birds, shed, cages, land) is kept apart from monthly running costs.
- All expenses are paid in full when entered. There is no payables list.
- Egg sales are in whole trays of 30 only (a tray and a crate are the same thing). No loose eggs.
- Every egg sale picks a buyer. Payments attach to the sale and may come in instalments.
- Overpayment is allowed, flagged on the sale, and counted as bonus income in the month of the sale.
- Deleting is a soft delete with a required reason. There are no created-by or edited-by fields and no audit log.
- Admins have a Download backup button. There is no backup reminder and no restore screen.
- Three roles: Admin, Editor, Viewer. No public sign-up, no forgot-password flow.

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

R2 file storage is not used.

## 5. Data conventions

- IDs are TEXT (UUID or ULID) created by the application.
- Money is INTEGER paisa (NPR x 100). Never use floating-point money.
- Dates are TEXT ISO AD dates (YYYY-MM-DD). BS is computed for display and for BS month and fiscal-year ranges.
- Timestamps are UTC ISO text. The farm time zone is Asia/Kathmandu.
- Quantities (birds, eggs, trays) are whole integers.
- Soft delete: every user-facing record has deleted\_at and delete\_reason. Active records have both NULL. Reports and totals ignore deleted records.
- The server recalculates every total. Never trust a total sent by the client.
- Multi-table writes use a single D1 batch so they all succeed or all fail.

## 6. Roles and permissions

| Action | Admin | Editor | Viewer |
| --- | --- | --- | --- |
| View everything, run and download reports | Yes | Yes | Yes |
| Add and edit entries, birds, eggs, buyers, sales, payments | Yes | Yes | No |
| Delete a record (reason required) | Yes | Yes | No |
| View the Deleted records list | Yes | Yes | Yes |
| Restore a deleted record | Yes | No | No |
| Manage categories and reason lists | Yes | Yes | No |
| Create users, set or reset passwords, change roles, deactivate users | Yes | No | No |
| Download backup | Yes | No | No |
| Change own password | Yes | Yes | Yes |

Rules: at least one active Admin must always exist (block the last Admin from being demoted or deactivated). Users are deactivated, never deleted. Seed the first Admin with a one-off script, then keep sign-up closed.

## 7. Database schema

Starter SQLite DDL. Add the indexes below, then create Drizzle migrations from it.

```sql
PRAGMA foreign_keys = ON;

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('ADMIN','EDITOR','VIEWER')),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
  calendar_pref TEXT NOT NULL DEFAULT 'BS' CHECK (calendar_pref IN ('BS','AD')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  last_login_at TEXT
);

CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  revoked_at TEXT
);

CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
); -- eggs_per_tray = 30, farm_name, next_buyer_number

CREATE TABLE categories (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('EXPENSE','INVESTMENT','INCOME')),
  name TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
  is_system INTEGER NOT NULL DEFAULT 0 CHECK (is_system IN (0,1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  UNIQUE (kind, name)
);

CREATE TABLE death_reasons (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE entries (
  id TEXT PRIMARY KEY,
  entry_date TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('EXPENSE','INVESTMENT','INCOME')),
  category_id TEXT NOT NULL REFERENCES categories(id),
  amount_paisa INTEGER NOT NULL CHECK (amount_paisa > 0),
  payment_method TEXT CHECK (payment_method IN ('CASH','BANK','WALLET','OTHER')),
  note TEXT,
  source_type TEXT CHECK (source_type IN ('BIRD_SALE')),
  source_id TEXT,
  deleted_at TEXT,
  delete_reason TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE flocks (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  breed TEXT,
  arrival_date TEXT NOT NULL,
  age_weeks_at_arrival INTEGER CHECK (age_weeks_at_arrival IS NULL OR age_weeks_at_arrival >= 0),
  started_laying_date TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE bird_movements (
  id TEXT PRIMARY KEY,
  flock_id TEXT NOT NULL REFERENCES flocks(id),
  movement_date TEXT NOT NULL,
  movement_type TEXT NOT NULL CHECK (movement_type IN ('OPENING','ARRIVAL','DEATH','CULL','SOLD')),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  death_reason_id TEXT REFERENCES death_reasons(id),
  sale_amount_paisa INTEGER CHECK (sale_amount_paisa IS NULL OR sale_amount_paisa >= 0),
  buyer_note TEXT,
  entry_id TEXT REFERENCES entries(id),
  note TEXT,
  deleted_at TEXT,
  delete_reason TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE daily_egg_records (
  id TEXT PRIMARY KEY,
  record_date TEXT NOT NULL,
  eggs_collected INTEGER NOT NULL CHECK (eggs_collected >= 0),
  eggs_broken INTEGER NOT NULL DEFAULT 0 CHECK (eggs_broken >= 0),
  note TEXT,
  deleted_at TEXT,
  delete_reason TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (eggs_broken <= eggs_collected)
);
CREATE UNIQUE INDEX uq_egg_day_active ON daily_egg_records(record_date) WHERE deleted_at IS NULL;

CREATE TABLE buyers (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  business_name TEXT,
  phone TEXT,
  address TEXT,
  notes TEXT,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE sales (
  id TEXT PRIMARY KEY,
  sale_date TEXT NOT NULL,
  buyer_id TEXT NOT NULL REFERENCES buyers(id),
  trays INTEGER NOT NULL CHECK (trays > 0),
  price_per_tray_paisa INTEGER NOT NULL CHECK (price_per_tray_paisa >= 0),
  total_paisa INTEGER NOT NULL CHECK (total_paisa >= 0),
  note TEXT,
  deleted_at TEXT,
  delete_reason TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE sale_payments (
  id TEXT PRIMARY KEY,
  sale_id TEXT NOT NULL REFERENCES sales(id),
  payment_date TEXT NOT NULL,
  amount_paisa INTEGER NOT NULL CHECK (amount_paisa > 0),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('CASH','BANK','WALLET','OTHER')),
  note TEXT,
  deleted_at TEXT,
  delete_reason TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
```

Indexes: entries(entry\_date), entries(kind, entry\_date), entries(category\_id, entry\_date); bird\_movements(flock\_id, movement\_date), bird\_movements(movement\_date, movement\_type); sales(sale\_date), sales(buyer\_id, sale\_date); sale\_payments(sale\_id); sessions(user\_id, expires\_at); daily\_egg\_records(record\_date).

### Starting data (all editable and hideable)

- Expense categories: Feed; Medicine and vaccines; Labour and wages; Electricity; Water; Egg crates and trays; Transport; Repairs and maintenance; Litter and bedding; Miscellaneous.
- Investment categories: Birds (chicks or pullets); Shed and building; Cages and equipment; Land and other.
- Income categories: Egg sales and Bird sales (system, automatic, cannot be renamed or hidden); Manure; Other income.
- Death reasons: Disease; Heat or cold; Predator; Accident; Unknown.
- Settings: eggs\_per\_tray = 30.

## 8. Business rules and calculations

### Money

- Income for a period = egg sale totals (by sale date) + overpayment bonuses (by the sale's date) + INCOME entries (including bird sales, manure, other) by entry date.
- Expenses for a period = active EXPENSE entries by entry date.
- Net income = income - expenses. Investment is excluded from both.
- Total investment = sum of active INVESTMENT entries.
- Investment recovered = cumulative net income since start / total investment, shown as an amount and a percentage. Show total dues beside it, because unpaid sales are counted as income.
- Because income is counted by sale date, a month's figures can change after the month ends when a late payment or correction is recorded. Report PDFs print the date and time they were generated.

### Egg sales and payments

- total\_paisa = trays x price\_per\_tray\_paisa, calculated on the server.
- paid = sum of active payments on the sale. remaining = max(0, total - paid). overpaid\_by = max(0, paid - total).
- Status: UNPAID if paid = 0; PARTIAL if 0 < paid < total; PAID if paid >= total. If overpaid\_by > 0, show PAID plus an Overpaid by Rs X flag on the sale and on the buyer history.
- Overpayment bonus = overpaid\_by. It is not stored. It is computed in queries and attributed to the sale date, so correcting or deleting a payment updates it automatically.
- Payments are added to one sale at a time, in any number of instalments. A payment date cannot be before the sale date.
- Editing a sale (trays, price, buyer, date) is allowed for Editors. Lowering the total below the amount already paid simply creates an overpayment flag.
- Deleting a sale hides its payments from all totals. Restoring the sale brings them back. A payment cannot be restored while its sale is deleted.
- Buyers get an auto-generated, permanent code (B-001, B-002, and so on), assigned in the same batch that creates the buyer (use the next\_buyer\_number setting). Codes are never reused. Buyers can be set inactive but not deleted. Inactive buyers cannot be picked for new sales.
- Dues for a buyer = sum of remaining over their active sales.

### Birds

- Live birds = OPENING + ARRIVAL - DEATH - CULL - SOLD over active movements. It is always calculated and never typed in.
- Block any movement, edit or delete that would make the live count negative on any date.
- Setup creates one flock and one OPENING movement, prefilled with 3,000 and editable before saving.
- A SOLD movement carries sale\_amount\_paisa and an optional buyer\_note. In one batch it also creates an INCOME entry in the Bird sales category, linked through entry\_id and source\_id. Editing or deleting the movement updates or soft-deletes that entry. Restoring restores both.
- DEATH movements may carry a reason from death\_reasons. A day with no deaths needs no entry.
- The laying start date is set later on the flock. Flock age in weeks is calculated from arrival date plus age\_weeks\_at\_arrival.

### Eggs

- One daily record per date: eggs collected and eggs broken (broken cannot exceed collected). Optional note.
- No egg stock number is shown. Reports show collected, broken and trays sold side by side for the period.

### Expenses and investment

- Entries are always fully paid. Fields: date, category, amount, optional payment method, note.
- Entries can be back-dated to any date, including before today's date and before the birds arrived, so past spending can be entered. Offer a quick-add form that stays open for adding many past entries in a row.
- INVESTMENT categories use the same form with kind = INVESTMENT.

### Dates and periods

- Period presets, on the dashboard and every report: This month, Last month, This fiscal year (Shrawan to Ashadh), Since start, and a custom range. Presets follow the selected calendar (BS or AD). BS month and fiscal-year boundaries come from the converter library and are converted to AD ranges for queries.
- Every displayed date shows the main calendar with the other beside it, for example 2083-08-30 (2026-12-15).

## 9. Screens

1. Dashboard (home): current month income, expenses, net income; investment recovered with dues beside it; live birds; money owed by buyers; a monthly income vs expense chart.
2. Today (phone-first): large inputs for deaths (count and reason), eggs collected, eggs broken. Date prefilled to today.
3. Expenses: list, filter by date and category, add and edit, soft delete with reason.
4. Investment: same pattern as Expenses.
5. Income: manure and other income, plus read-only bird sale income links.
6. Birds: flock record, movement history, add deaths, culls, arrivals and sales.
7. Eggs: daily records table and trend.
8. Buyers: list with code, name, phone and dues; buyer page with profile, every sale (date, trays, price, total, paid, remaining, status) and every payment, with the current balance at the top.
9. Sales: list with status filter; new sale; sale page with payments.
10. Reports: the five reports below with preset periods and downloads.
11. Deleted records: all soft-deleted records with reason and date, with Restore for Admins.
12. Settings: categories, death reasons, tray size, calendar preference, own password, and for Admins, users and Download backup.

Layout: sidebar on desktop, menu on phone. Tables paginate; load 25 to 100 rows at a time.

## 10. Reports

Each report can be downloaded as PDF and as Excel or CSV. Every PDF shows the period, the calendar used, and the time it was generated. Excel and CSV include both BS and AD date columns.

1. Monthly summary: income by source, expenses by category, net income, investment total and recovered percentage, dues.
2. Expense list: by category and date range, with subtotals.
3. Sales and dues: sales by buyer with total, paid, remaining and status; overpayments shown.
4. Bird record: opening, arrivals, deaths by reason, culls, sold, live count.
5. Egg record: collected, broken, trays sold by day and by month.

PDF labels are English with numeric dates, so no Nepali font is needed.

## 11. API outline

REST JSON under /api/v1, with the role checked on every route.

- Auth: POST /auth/login, POST /auth/logout, GET /auth/me, POST /auth/change-password.
- Admin: GET and POST /users, PATCH /users/:id (role, active, set password), GET /backup/export.
- Setup: GET and PATCH /settings, GET, POST and PATCH /categories, GET, POST and PATCH /death-reasons.
- Money: GET and POST /entries, PATCH /entries/:id, POST /entries/:id/delete (reason required).
- Birds: GET and POST /flocks, PATCH /flocks/:id, GET and POST /bird-movements, PATCH /bird-movements/:id, POST /bird-movements/:id/delete.
- Eggs: GET and POST /egg-records, PATCH /egg-records/:id, POST /egg-records/:id/delete.
- Sales: GET and POST /buyers, PATCH /buyers/:id, GET /buyers/:id/history; GET and POST /sales, PATCH /sales/:id, POST /sales/:id/delete; POST /sales/:id/payments, PATCH and POST delete on /payments/:id.
- Deleted records: GET /deleted, POST /deleted/:type/:id/restore (Admin).
- Reports: GET /reports/dashboard, /reports/monthly, /reports/expenses, /reports/sales, /reports/birds, /reports/eggs, each taking a from and to AD date.

Use Zod on every request. Return field-level validation errors. Use an idempotency key on sale and payment creation to stop double submits.

## 12. Build plan and prompts for the coding agent

### Phase 1: costs, birds and monthly report (use before laying starts)

1.1 Foundation. Prompt: Scaffold a React + Vite + TypeScript app with Tailwind and shadcn/ui, a Hono API under Cloudflare Pages Functions, D1 with Drizzle and migrations from section 7 (users, sessions, settings, categories, death\_reasons, entries, flocks, bird\_movements). Add a seed script that creates the first Admin from environment secrets and loads the starting data. No public sign-up.

1.2 Auth and roles. Prompt: Implement login, logout, sessions, login rate limit, CSRF protection, change own password, and the Admin users screen (create user, set password, change role, deactivate) with the last-Admin guard and the permission table in section 6. Test that password hashing fits the free-tier CPU limit and tune it if it does not.

1.3 Dates. Prompt: Add a BS/AD date module using a Nepali date converter. Provide date pickers, display with both calendars, the header calendar switch saved to users.calendar\_pref, BS month and Shrawan to Ashadh fiscal-year range helpers, and unit tests around month and year boundaries.

1.4 Expenses and investment. Prompt: Build the Expenses and Investment screens with category management, back-dated entry, soft delete with reason, the Deleted records screen and Admin restore, and lakh/crore currency formatting.

1.5 Flock and deaths. Prompt: Build onboarding (flock plus OPENING 3,000), bird movements (deaths with reason, culls, arrivals, sold with its automatic income entry), live-count calculation with the no-negative rule, and the phone-first Today screen for deaths.

1.6 Dashboard and reports. Prompt: Build the dashboard and the Monthly summary, Expense list and Bird record reports with the five period presets, PDF and Excel/CSV downloads generated in the browser, and the Admin Download backup button (a JSON export of all tables).

### Phase 2: eggs, buyers, sales and payments (before laying starts)

2.1 Eggs. Prompt: Add daily\_egg\_records with its screen and the egg additions to the Today screen.

2.2 Buyers. Prompt: Add buyers with auto-generated permanent codes, profile, inactive flag and the buyer history page.

2.3 Sales and payments. Prompt: Add sales (whole trays x price per tray, server-calculated total) and sale payments with status, remaining amount, overpayment flag and bonus income computed per section 8. Include soft delete and restore rules for sales and payments.

2.4 Finish reports. Prompt: Add the Sales and dues and Egg record reports, include sales and bonus income in the Monthly summary and dashboard, and add investment recovered with dues beside it.

2.5 Hardening. Prompt: Run the test scenarios in section 13, check phone and desktop layouts, review permissions on every route, and write a deployment and backup note.

## 13. Test scenarios

| Scenario | Expected result |
| --- | --- |
| Opening 3,000; deaths 4; culls 1 | Live birds 2,995 |
| Opening 3,000; arrivals 50; deaths 4 | Live birds 3,046 |
| Delete a death record that would let a later sale make the count negative | Blocked with a clear message |
| Feed bought for Rs 35,000 in Magh | Magh expenses include Rs 35,000; no stock figure exists |
| Investment Rs 10,00,000; cumulative net Rs 1,00,000 | Investment recovered shows 10% |
| Sale of 50 trays at Rs 450 | Total Rs 22,500; status UNPAID, remaining Rs 22,500 |
| Pay Rs 10,000 | PARTIAL, remaining Rs 12,500 |
| Pay Rs 12,500 more | PAID, remaining Rs 0 |
| Pay Rs 1,000 more in a later month | PAID with Overpaid by Rs 1,000; the sale month shows Rs 22,500 sale income plus Rs 1,000 bonus income |
| Delete that extra payment with a reason | Bonus disappears; status PAID |
| Delete the whole sale | Sale, payments and bonus leave all totals; appear in Deleted records; Admin restore brings them back |
| Bird sale of 100 birds for Rs 80,000 | Live count drops by 100; Bird sales income entry of Rs 80,000; deleting the movement removes both |
| Entry dated in the previous BS month | Appears in that month's report |
| Last day of Ashadh vs first day of Shrawan | Fall in different fiscal years |
| Demote or deactivate the only Admin | Blocked |
| Viewer calls an edit route | 403 |
| Eggs broken greater than collected | Validation error |
| Second egg record for the same date | Blocked while the first is active |

## 14. Notes for the agent

- Verify early that password hashing, D1 batch writes and PDF generation work within Cloudflare free-tier limits. Re-check the current free-tier limits before launch.
- Use D1 batch for every multi-table write: bird sale plus income entry, buyer plus code counter, restore of linked records.
- Keep queries indexed and paginated; the data volume is small, so do not add caching.
- Overpayment bonus must stay a computed value, never a stored row, so that edits and deletes stay consistent.
- Do not build anything listed in section 3 unless the owners ask.
