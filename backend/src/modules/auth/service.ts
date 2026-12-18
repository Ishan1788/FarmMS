import type Database from "better-sqlite3";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { AppError } from "../../shared/errors.js";
import type { LoginInput } from "./schema.js";
import {
  findSessionUser,
  findPasswordHash,
  findUserByEmail,
  revokeSession,
  saveSession,
  updateLastLogin,
  updatePassword as updatePasswordRepo,
  type PublicUser,
} from "./repo.js";
import { hashPassword, verifyPassword } from "./password.js";

export type { PublicUser } from "./repo.js";

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function login(
  db: Database.Database,
  input: LoginInput,
  ttlDays: number,
): Promise<{ token: string; user: PublicUser }> {
  const user = findUserByEmail(db, input.email);
  const validPassword = user ? await verifyPassword(input.password, user.password_hash) : false;
  if (!user || !user.is_active || !validPassword) {
    throw new AppError(401, "Email or password is incorrect.");
  }

  const now = new Date();
  const nowText = now.toISOString();
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(now.getTime() + ttlDays * 86_400_000).toISOString();
  const tokenHash = hashSessionToken(token);
  db.transaction(() => {
    saveSession(db, {
      id: randomUUID(),
      userId: user.id,
      tokenHash,
      expiresAt,
      createdAt: nowText,
    });
    updateLastLogin(db, user.id, nowText);
  })();

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      displayName: user.display_name,
      role: user.role,
      calendarPref: user.calendar_pref,
    },
  };
}

export function getCurrentUser(db: Database.Database, token: string | undefined): PublicUser | undefined {
  if (!token) return undefined;
  return findSessionUser(db, hashSessionToken(token), new Date().toISOString());
}

export function logout(db: Database.Database, token: string | undefined): void {
  if (token) revokeSession(db, hashSessionToken(token), new Date().toISOString());
}

export async function changeOwnPassword(
  db: Database.Database,
  input: { userId: string; token: string; currentPassword: string; newPassword: string },
): Promise<void> {
  const passwordHash = findPasswordHash(db, input.userId);
  if (!passwordHash || !(await verifyPassword(input.currentPassword, passwordHash))) {
    throw new AppError(400, "Current password is incorrect.");
  }

  const now = new Date().toISOString();
  const newPasswordHash = await hashPassword(input.newPassword);
  db.transaction(() => {
    updatePasswordRepo(db, {
      userId: input.userId,
      passwordHash: newPasswordHash,
      currentTokenHash: hashSessionToken(input.token),
      now,
    });
  })();
}
