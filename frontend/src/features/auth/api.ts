import { apiRequest } from "@/api/client";
import type { CalendarPreference } from "@/lib/bsDate";
import type { User } from "./types";

interface UserResponse {
  user: User;
}

export async function getCurrentUser(): Promise<User> {
  return (await apiRequest<UserResponse>("/api/v1/auth/me")).user;
}

export async function signIn(email: string, password: string): Promise<User> {
  return (
    await apiRequest<UserResponse>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    })
  ).user;
}

export function signOut(): Promise<void> {
  return apiRequest<void>("/api/v1/auth/logout", { method: "POST" });
}

export async function saveCalendarPreference(calendarPref: CalendarPreference): Promise<void> {
  await apiRequest<{ calendarPref: CalendarPreference }>("/api/v1/users/me/calendar-preference", {
    method: "PATCH",
    body: JSON.stringify({ calendarPref }),
  });
}
