import type Database from "better-sqlite3";
import { randomUUID } from "node:crypto";
import { AppError } from "../../shared/errors.js";
import { hashPassword } from "../auth/password.js";
import { hashSessionToken } from "../auth/service.js";
import {
  countActiveAdmins,
  countUsers,
  createAdminUser,
  createUser as insertUser,
  findManagedUser,
  listUsers,
  updateCalendarPreference,
  updateManagedUser as updateManagedUserRepo,
  type UserListItem,
} from "./repo.js";

export { listUsers };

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

export async function createManagedUser(
  db: Database.Database,
  input: { email: string; displayName: string; password: string; role: UserListItem["role"] },
): Promise<void> {
  const passwordHash = await hashPassword(input.password);
  const createdAt = new Date().toISOString();
  try {
    insertUser(db, {
      id: randomUUID(),
      email: input.email.trim().toLowerCase(),
      displayName: input.displayName.trim(),
      passwordHash,
      role: input.role,
      createdAt,
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes("UNIQUE constraint failed: users.email")) {
      throw new AppError(409, "A user with this email already exists.");
    }
    throw error;
  }
}

export async function updateManagedUser(
  db: Database.Database,
  id: string,
  input: {
    displayName?: string;
    role?: UserListItem["role"];
    isActive?: boolean;
    password?: string;
  },
  currentSessionToken?: string,
): Promise<void> {
  const passwordHash = input.password ? await hashPassword(input.password) : null;
  db.transaction(() => {
    const current = findManagedUser(db, id);
    if (!current) throw new AppError(404, "User not found.");

    const nextRole = input.role ?? current.role;
    const nextIsActive = input.isActive ?? current.is_active === 1;
    if (
      current.role === "ADMIN" &&
      current.is_active === 1 &&
      (nextRole !== "ADMIN" || !nextIsActive) &&
      countActiveAdmins(db) <= 1
    ) {
      throw new AppError(409, "The last active Admin cannot be demoted or deactivated.");
    }

    const updatedAt = new Date().toISOString();
    updateManagedUserRepo(db, {
      id,
      displayName: input.displayName?.trim() || null,
      role: input.role ?? null,
      isActive: input.isActive === undefined ? null : Number(input.isActive),
      passwordHash,
      currentTokenHash: currentSessionToken ? hashSessionToken(currentSessionToken) : null,
      updatedAt,
    });
  })();
}

export function saveCalendarPreference(
  db: Database.Database,
  id: string,
  preference: "BS" | "AD",
): void {
  updateCalendarPreference(db, id, preference, new Date().toISOString());
}
