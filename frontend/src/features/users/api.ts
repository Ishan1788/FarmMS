import { apiRequest } from "@/api/client";
import type { UserRole, ManagedUser } from "./types";

export function getUsers(): Promise<{ users: ManagedUser[] }> {
  return apiRequest<{ users: ManagedUser[] }>("/api/v1/users");
}

export function createUser(input: {
  email: string;
  displayName: string;
  password: string;
  role: UserRole;
}): Promise<void> {
  return apiRequest<void>("/api/v1/users", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateUser(
  id: string,
  input: { displayName?: string; role?: UserRole; isActive?: boolean; password?: string },
): Promise<void> {
  return apiRequest<void>(`/api/v1/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}
