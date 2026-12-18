import type Database from "better-sqlite3";

export interface UserRecord {
  id: string;
  email: string;
  display_name: string;
  password_hash: string;
  role: "ADMIN" | "EDITOR" | "VIEWER";
  is_active: number;
  calendar_pref: "BS" | "AD";
}

export interface PublicUser {
  id: string;
  email: string;
  displayName: string;
  role: UserRecord["role"];
  calendarPref: UserRecord["calendar_pref"];
}

export function findUserByEmail(db: Database.Database, email: string): UserRecord | undefined {
  return db.prepare(`
    SELECT id, email, display_name, password_hash, role, is_active, calendar_pref
    FROM users WHERE email = ?
  `).get(email) as UserRecord | undefined;
}

export function findSessionUser(
  db: Database.Database,
  tokenHash: string,
  now: string,
): PublicUser | undefined {
  return db.prepare(`
    SELECT users.id, users.email, users.display_name AS displayName,
      users.role, users.calendar_pref AS calendarPref
    FROM sessions
    JOIN users ON users.id = sessions.user_id
    WHERE sessions.token_hash = ? AND sessions.revoked_at IS NULL
      AND sessions.expires_at > ? AND users.is_active = 1
  `).get(tokenHash, now) as PublicUser | undefined;
}

export function saveSession(
  db: Database.Database,
  session: { id: string; userId: string; tokenHash: string; expiresAt: string; createdAt: string },
): void {
  db.prepare(`
    INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at)
    VALUES (@id, @userId, @tokenHash, @expiresAt, @createdAt)
  `).run(session);
}

export function updateLastLogin(db: Database.Database, userId: string, now: string): void {
  db.prepare("UPDATE users SET last_login_at = ?, updated_at = ? WHERE id = ?").run(now, now, userId);
}

export function findPasswordHash(db: Database.Database, userId: string): string | undefined {
  const row = db.prepare("SELECT password_hash FROM users WHERE id = ?").get(userId) as
    | { password_hash: string }
    | undefined;
  return row?.password_hash;
}

export function updatePassword(
  db: Database.Database,
  input: { userId: string; passwordHash: string; currentTokenHash: string; now: string },
): void {
  db.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?")
    .run(input.passwordHash, input.now, input.userId);
  db.prepare(`
    UPDATE sessions SET revoked_at = ?
    WHERE user_id = ? AND token_hash != ? AND revoked_at IS NULL
  `).run(input.now, input.userId, input.currentTokenHash);
}

export function revokeSession(db: Database.Database, tokenHash: string, now: string): void {
  db.prepare(`
    UPDATE sessions SET revoked_at = ?
    WHERE token_hash = ? AND revoked_at IS NULL
  `).run(now, tokenHash);
}
