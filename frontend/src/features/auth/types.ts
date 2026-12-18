export interface User {
  id: string;
  email: string;
  displayName: string;
  role: "ADMIN" | "EDITOR" | "VIEWER";
  calendarPref: "BS" | "AD";
}
