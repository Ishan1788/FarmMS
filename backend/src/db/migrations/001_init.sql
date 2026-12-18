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
);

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

CREATE INDEX idx_entries_date ON entries(entry_date);
CREATE INDEX idx_entries_kind_date ON entries(kind, entry_date);
CREATE INDEX idx_entries_category_date ON entries(category_id, entry_date);
CREATE INDEX idx_bird_movements_flock_date ON bird_movements(flock_id, movement_date);
CREATE INDEX idx_bird_movements_date_type ON bird_movements(movement_date, movement_type);
CREATE INDEX idx_sales_date ON sales(sale_date);
CREATE INDEX idx_sales_buyer_date ON sales(buyer_id, sale_date);
CREATE INDEX idx_sale_payments_sale ON sale_payments(sale_id);
CREATE INDEX idx_sessions_user_expiry ON sessions(user_id, expires_at);
CREATE INDEX idx_egg_records_date ON daily_egg_records(record_date);

INSERT INTO settings (key, value) VALUES ('eggs_per_tray', '30');
INSERT INTO settings (key, value) VALUES ('farm_name', 'Farm Ledger');
INSERT INTO settings (key, value) VALUES ('next_buyer_number', '1');

INSERT INTO categories (id, kind, name, is_system, sort_order) VALUES
  ('expense-feed', 'EXPENSE', 'Feed', 0, 1),
  ('expense-medicine', 'EXPENSE', 'Medicine and vaccines', 0, 2),
  ('expense-labour', 'EXPENSE', 'Labour and wages', 0, 3),
  ('expense-electricity', 'EXPENSE', 'Electricity', 0, 4),
  ('expense-water', 'EXPENSE', 'Water', 0, 5),
  ('expense-trays', 'EXPENSE', 'Egg crates and trays', 0, 6),
  ('expense-transport', 'EXPENSE', 'Transport', 0, 7),
  ('expense-repairs', 'EXPENSE', 'Repairs and maintenance', 0, 8),
  ('expense-litter', 'EXPENSE', 'Litter and bedding', 0, 9),
  ('expense-misc', 'EXPENSE', 'Miscellaneous', 0, 10),
  ('investment-birds', 'INVESTMENT', 'Birds (chicks or pullets)', 0, 1),
  ('investment-shed', 'INVESTMENT', 'Shed and building', 0, 2),
  ('investment-cages', 'INVESTMENT', 'Cages and equipment', 0, 3),
  ('investment-land', 'INVESTMENT', 'Land and other', 0, 4),
  ('income-eggs', 'INCOME', 'Egg sales', 1, 1),
  ('income-birds', 'INCOME', 'Bird sales', 1, 2),
  ('income-manure', 'INCOME', 'Manure', 0, 3),
  ('income-other', 'INCOME', 'Other income', 0, 4);

INSERT INTO death_reasons (id, name, sort_order) VALUES
  ('death-disease', 'Disease', 1),
  ('death-weather', 'Heat or cold', 2),
  ('death-predator', 'Predator', 3),
  ('death-accident', 'Accident', 4),
  ('death-unknown', 'Unknown', 5);
