import type Database from "better-sqlite3";

export interface Category {
  id: string;
  kind: "EXPENSE" | "INVESTMENT" | "INCOME";
  name: string;
  isActive: boolean;
  isSystem: boolean;
  sortOrder: number;
}

export interface DeathReason {
  id: string;
  name: string;
  isActive: boolean;
  sortOrder: number;
}

interface CategoryRow extends Omit<Category, "isActive" | "isSystem"> {
  isActive: number;
  isSystem: number;
}

interface DeathReasonRow extends Omit<DeathReason, "isActive"> {
  isActive: number;
}

export function listCategories(db: Database.Database): Category[] {
  const rows = db.prepare(`
    SELECT id, kind, name, is_active AS isActive, is_system AS isSystem, sort_order AS sortOrder
    FROM categories ORDER BY kind, sort_order, name COLLATE NOCASE
  `).all() as CategoryRow[];
  return rows.map((row) => ({ ...row, isActive: row.isActive === 1, isSystem: row.isSystem === 1 }));
}

export function findCategory(db: Database.Database, id: string): Category | undefined {
  const row = db.prepare(`
    SELECT id, kind, name, is_active AS isActive, is_system AS isSystem, sort_order AS sortOrder
    FROM categories WHERE id = ?
  `).get(id) as CategoryRow | undefined;
  return row ? { ...row, isActive: row.isActive === 1, isSystem: row.isSystem === 1 } : undefined;
}

export function insertCategory(
  db: Database.Database,
  input: { id: string; kind: Category["kind"]; name: string },
): void {
  db.prepare(`
    INSERT INTO categories (id, kind, name, sort_order)
    VALUES (@id, @kind, @name, COALESCE(
      (SELECT MAX(sort_order) + 1 FROM categories WHERE kind = @kind), 1
    ))
  `).run(input);
}

export function updateCategory(
  db: Database.Database,
  input: { id: string; name: string | null; isActive: number | null },
): void {
  db.prepare(`
    UPDATE categories SET name = COALESCE(@name, name),
      is_active = COALESCE(@isActive, is_active)
    WHERE id = @id
  `).run(input);
}

export function listDeathReasons(db: Database.Database): DeathReason[] {
  const rows = db.prepare(`
    SELECT id, name, is_active AS isActive, sort_order AS sortOrder
    FROM death_reasons ORDER BY sort_order, name COLLATE NOCASE
  `).all() as DeathReasonRow[];
  return rows.map((row) => ({ ...row, isActive: row.isActive === 1 }));
}

export function findDeathReason(db: Database.Database, id: string): DeathReason | undefined {
  const row = db.prepare(`
    SELECT id, name, is_active AS isActive, sort_order AS sortOrder
    FROM death_reasons WHERE id = ?
  `).get(id) as DeathReasonRow | undefined;
  return row ? { ...row, isActive: row.isActive === 1 } : undefined;
}

export function insertDeathReason(
  db: Database.Database,
  input: { id: string; name: string },
): void {
  db.prepare(`
    INSERT INTO death_reasons (id, name, sort_order)
    VALUES (@id, @name, COALESCE((SELECT MAX(sort_order) + 1 FROM death_reasons), 1))
  `).run(input);
}

export function updateDeathReason(
  db: Database.Database,
  input: { id: string; name: string | null; isActive: number | null },
): void {
  db.prepare(`
    UPDATE death_reasons SET name = COALESCE(@name, name),
      is_active = COALESCE(@isActive, is_active)
    WHERE id = @id
  `).run(input);
}
