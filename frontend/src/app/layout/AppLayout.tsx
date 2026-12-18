import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/app/providers";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { formatDate } from "@/lib/format";
import { getTodayAdDate, type CalendarPreference } from "@/lib/bsDate";

export function AppLayout({
  title,
  eyebrow,
  children,
}: {
  title: string;
  eyebrow?: string;
  children: ReactNode;
}) {
  const { user, logout, setCalendarPreference } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogout() {
    setError(null);
    try {
      await logout();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not sign out.");
    }
  }

  async function handleCalendarChange(preference: CalendarPreference) {
    setError(null);
    try {
      await setCalendarPreference(preference);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save your calendar preference.");
    }
  }

  return (
    <div className="min-h-screen bg-[#f5f7f3] text-slate-900">
      <header className="sticky top-0 z-10 flex min-h-16 items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm md:hidden"
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            aria-label="Toggle navigation menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            Menu
          </button>
          <span className="font-semibold tracking-tight">Farm Ledger</span>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="hidden text-xs text-slate-500 lg:inline">
            {user ? formatDate(getTodayAdDate(), user.calendarPref) : ""}
          </span>
          {user && (
            <Select
              id="calendar-preference"
              label="Calendar"
              value={user.calendarPref}
              onChange={(event) => {
                const preference = event.target.value;
                if (preference === "BS" || preference === "AD") void handleCalendarChange(preference);
              }}
              className="min-h-9 px-2 py-1 text-sm"
            >
              <option value="BS">BS</option>
              <option value="AD">AD</option>
            </Select>
          )}
          <span className="hidden text-sm text-slate-600 sm:inline">{user?.displayName}</span>
          <Button variant="secondary" className="min-h-10 px-3" onClick={handleLogout}>
            Sign out
          </Button>
        </div>
      </header>
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-screen-2xl">
        <aside
          id="primary-navigation"
          className={`${menuOpen ? "fixed left-0 top-16 z-20 block h-[calc(100vh-4rem)] shadow-lg" : "hidden"} w-56 shrink-0 border-r border-slate-200 bg-white p-4 md:sticky md:top-16 md:block md:h-[calc(100vh-4rem)] md:shadow-none`}
        >
          <nav aria-label="Main navigation" className="grid gap-1">
            <Link
              to="/"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-900"
            >
              Dashboard
            </Link>
            <Link
              to="/settings"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-900"
            >
              Settings
            </Link>
            {user?.role === "ADMIN" && (
              <Link
                to="/settings/users"
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-900"
              >
                Users
              </Link>
            )}
          </nav>
        </aside>
        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mb-6">
            {eyebrow && <p className="text-sm text-slate-500">{eyebrow}</p>}
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">{title}</h1>
          </div>
          {error && (
            <p role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
              {error}
            </p>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
