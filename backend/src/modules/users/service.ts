import type Database from "better-sqlite3";
import { randomUUID } from "node:crypto";
import { AppError } from "../../shared/errors.js";
import { hashPassword } from "../auth/password.js";
import { countUsers, createAdminUser } from "./repo.js";

export async function createInitialAdmin(
  db: Database.Database,
  input: { email: string; displayName: string; password: string },
): Promise<void> {
  if (countUsers(db) > 0) {
    throw new AppError(409, "An account already exists; the initial Admin can only be created once.");
  }

  const passwordHash = await hashPassword(input.password);
  try {
    db.transaction(() => {
      if (countUsers(db) > 0) {
        throw new AppError(409, "An account already exists; the initial Admin can only be created once.");
      }
      const createdAt = new Date().toISOString();
      createAdminUser(db, {
        id: randomUUID(),
        email: input.email.trim().toLowerCase(),
        displayName: input.displayName.trim(),
        passwordHash,
        createdAt,
      });
    })();
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (error instanceof Error && error.message.includes("UNIQUE constraint failed: users.email")) {
      throw new AppError(409, "A user with this email already exists.");
    }
    throw error;
  }
}
