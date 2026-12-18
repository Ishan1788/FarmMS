export type UserRole = "ADMIN" | "EDITOR" | "VIEWER";

export interface ManagedUser {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  isActive: boolean;
  calendarPref: "BS" | "AD";
  createdAt: string;
  lastLoginAt: string | null;
}
