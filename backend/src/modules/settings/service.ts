import type Database from "better-sqlite3";
import { randomUUID } from "node:crypto";
import { AppError } from "../../shared/errors.js";
import {
  findCategory,
  findDeathReason,
  insertCategory,
  insertDeathReason,
  listCategories,
  listDeathReasons,
  updateCategory,
  updateDeathReason,
  type Category,
  type DeathReason,
} from "./repo.js";

export const PAYMENT_METHODS = [
  { value: "CASH", label: "Cash" },
  { value: "BANK", label: "Bank" },
  { value: "WALLET", label: "Wallet" },
  { value: "OTHER", label: "Other" },
] as const;

export function getSettingsLists(db: Database.Database) {
  return {
    categories: listCategories(db),
    deathReasons: listDeathReasons(db),
    paymentMethods: PAYMENT_METHODS,
  };
}

export function addCategory(
  db: Database.Database,
  input: { kind: Category["kind"]; name: string },
): void {
  try {
    insertCategory(db, { id: randomUUID(), ...input, name: input.name.trim() });
  } catch (error) {
    if (error instanceof Error && error.message.includes("UNIQUE constraint failed: categories.kind, categories.name")) {
      throw new AppError(409, "A category with this name already exists for that type.");
    }
    throw error;
  }
}

export function editCategory(
  db: Database.Database,
  id: string,
  input: { name?: string; isActive?: boolean },
): void {
  const category = findCategory(db, id);
  if (!category) throw new AppError(404, "Category not found.");
  if (category.isSystem) throw new AppError(409, "System income categories cannot be changed or hidden.");

  try {
    updateCategory(db, {
      id,
      name: input.name?.trim() || null,
      isActive: input.isActive === undefined ? null : Number(input.isActive),
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes("UNIQUE constraint failed: categories.kind, categories.name")) {
      throw new AppError(409, "A category with this name already exists for that type.");
    }
    throw error;
  }
}

export function addDeathReason(db: Database.Database, name: string): void {
  try {
    insertDeathReason(db, { id: randomUUID(), name: name.trim() });
  } catch (error) {
    if (error instanceof Error && error.message.includes("UNIQUE constraint failed: death_reasons.name")) {
      throw new AppError(409, "A death reason with this name already exists.");
    }
    throw error;
  }
}

export function editDeathReason(
  db: Database.Database,
  id: string,
  input: { name?: string; isActive?: boolean },
): void {
  if (!findDeathReason(db, id)) throw new AppError(404, "Death reason not found.");
  try {
    updateDeathReason(db, {
      id,
      name: input.name?.trim() || null,
      isActive: input.isActive === undefined ? null : Number(input.isActive),
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes("UNIQUE constraint failed: death_reasons.name")) {
      throw new AppError(409, "A death reason with this name already exists.");
    }
    throw error;
  }
}
