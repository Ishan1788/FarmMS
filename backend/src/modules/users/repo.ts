import type Database from "better-sqlite3";

export interface NewUser {
  id: string;
  email: string;
  displayName: string;
  passwordHash: string;
  createdAt: string;
}

export function countUsers(db: Database.Database): number {
  const result = db.prepare("SELECT COUNT(*) AS count FROM users").get() as { count: number };
  return result.count;
}

export function createAdminUser(db: Database.Database, user: NewUser): void {
  db.prepare(`
    INSERT INTO users (id, email, display_name, password_hash, role, created_at, updated_at)
    VALUES (@id, @email, @displayName, @passwordHash, 'ADMIN', @createdAt, @createdAt)
  `).run(user);
}
