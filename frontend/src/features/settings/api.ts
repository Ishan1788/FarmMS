import { apiRequest } from "@/api/client";
import type { EntryKind, SettingsLists } from "./types";

export function changePassword(input: { currentPassword: string; newPassword: string }): Promise<void> {
  return apiRequest<void>("/api/v1/auth/change-password", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function getSettingsLists(): Promise<SettingsLists> {
  return apiRequest<SettingsLists>("/api/v1/settings");
}

export function createCategory(input: { kind: EntryKind; name: string }): Promise<void> {
  return apiRequest<void>("/api/v1/settings/categories", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateCategory(
  id: string,
  input: { name?: string; isActive?: boolean },
): Promise<void> {
  return apiRequest<void>(`/api/v1/settings/categories/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function createDeathReason(input: { name: string }): Promise<void> {
  return apiRequest<void>("/api/v1/settings/death-reasons", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateDeathReason(
  id: string,
  input: { name?: string; isActive?: boolean },
): Promise<void> {
  return apiRequest<void>(`/api/v1/settings/death-reasons/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}
