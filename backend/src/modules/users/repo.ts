import type Database from "better-sqlite3";

export interface NewUser {
  id: string;
  email: string;
  displayName: string;
  passwordHash: string;
  createdAt: string;
}

export interface UserListItem {
  id: string;
  email: string;
  displayName: string;
  role: "ADMIN" | "EDITOR" | "VIEWER";
  isActive: boolean;
  calendarPref: "BS" | "AD";
  createdAt: string;
  lastLoginAt: string | null;
}

export interface ManagedUser {
  id: string;
  role: "ADMIN" | "EDITOR" | "VIEWER";
  is_active: number;
}

export function countUsers(db: Database.Database): number {
  const result = db.prepare("SELECT COUNT(*) AS count FROM users").get() as { count: number };
  return result.count;
}

export function countActiveAdmins(db: Database.Database): number {
  const result = db.prepare(`
    SELECT COUNT(*) AS count FROM users WHERE role = 'ADMIN' AND is_active = 1
  `).get() as { count: number };
  return result.count;
}

export function createAdminUser(db: Database.Database, user: NewUser): void {
  db.prepare(`
    INSERT INTO users (id, email, display_name, password_hash, role, created_at, updated_at)
    VALUES (@id, @email, @displayName, @passwordHash, 'ADMIN', @createdAt, @createdAt)
  `).run(user);
}

export function createUser(
  db: Database.Database,
  user: NewUser & { role: UserListItem["role"] },
): void {
  db.prepare(`
    INSERT INTO users (id, email, display_name, password_hash, role, created_at, updated_at)
    VALUES (@id, @email, @displayName, @passwordHash, @role, @createdAt, @createdAt)
  `).run(user);
}

export function listUsers(db: Database.Database): UserListItem[] {
  const rows = db.prepare(`
    SELECT id, email, display_name AS displayName, role, is_active AS isActive,
      calendar_pref AS calendarPref, created_at AS createdAt, last_login_at AS lastLoginAt
    FROM users ORDER BY display_name COLLATE NOCASE, email COLLATE NOCASE
  `).all() as Array<Omit<UserListItem, "isActive"> & { isActive: number }>;
  return rows.map((row) => ({ ...row, isActive: row.isActive === 1 }));
}

export function findManagedUser(db: Database.Database, id: string): ManagedUser | undefined {
  return db.prepare("SELECT id, role, is_active FROM users WHERE id = ?").get(id) as
    | ManagedUser
    | undefined;
}

export function updateManagedUser(
  db: Database.Database,
  input: {
    id: string;
    displayName: string | null;
    role: UserListItem["role"] | null;
    isActive: number | null;
    passwordHash: string | null;
    currentTokenHash: string | null;
    updatedAt: string;
  },
): void {
  const { currentTokenHash, ...userFields } = input;
  db.prepare(`
    UPDATE users SET
      display_name = COALESCE(@displayName, display_name),
      role = COALESCE(@role, role),
      is_active = COALESCE(@isActive, is_active),
      password_hash = COALESCE(@passwordHash, password_hash),
      updated_at = @updatedAt
    WHERE id = @id
  `).run(userFields);
  if (input.isActive === 0) {
    db.prepare("UPDATE sessions SET revoked_at = @updatedAt WHERE user_id = @id AND revoked_at IS NULL")
      .run(userFields);
  } else if (input.passwordHash) {
    if (currentTokenHash) {
      db.prepare(`
        UPDATE sessions SET revoked_at = @updatedAt
        WHERE user_id = @id AND token_hash != @currentTokenHash AND revoked_at IS NULL
      `).run({ ...userFields, currentTokenHash });
    } else {
      db.prepare("UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL")
        .run(input.updatedAt, input.id);
    }
  }
}

export function updateCalendarPreference(
  db: Database.Database,
  id: string,
  preference: "BS" | "AD",
  updatedAt: string,
): void {
  db.prepare("UPDATE users SET calendar_pref = ?, updated_at = ? WHERE id = ?")
    .run(preference, updatedAt, id);
}
