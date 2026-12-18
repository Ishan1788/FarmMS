import { useState } from "react";
import { useAuth } from "@/app/providers";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";

export function DashboardPage() {
  const { user, logout } = useAuth();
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

  return (
    <div className="min-h-screen bg-[#f5f7f3] text-slate-900">
      <header className="sticky top-0 z-10 flex min-h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm md:hidden"
            aria-expanded={menuOpen}
            aria-label="Toggle navigation menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            Menu
          </button>
          <span className="font-semibold tracking-tight">Farm Ledger</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-slate-600 sm:inline">{user?.displayName}</span>
          <Button variant="secondary" className="min-h-10 px-3" onClick={handleLogout}>
            Sign out
          </Button>
        </div>
      </header>
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-screen-2xl">
        <aside
          className={`${menuOpen ? "fixed left-0 top-16 z-20 block h-[calc(100vh-4rem)] shadow-lg" : "hidden"} w-56 shrink-0 border-r border-slate-200 bg-white p-4 md:sticky md:top-16 md:block md:h-[calc(100vh-4rem)] md:shadow-none`}
        >
          <nav aria-label="Main navigation">
            <a href="/" className="block rounded-lg bg-emerald-50 px-3 py-2.5 text-sm font-medium text-emerald-900">
              Dashboard
            </a>
          </nav>
        </aside>
        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mb-6">
            <p className="text-sm text-slate-500">Farm overview</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Dashboard</h1>
          </div>
          {error && (
            <p role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>
          )}
          <Card className="p-3 sm:p-6">
            <EmptyState
              title="Your ledger is ready"
              description="Farm records and totals will appear here as you begin entering data."
            />
          </Card>
        </main>
      </div>
    </div>
  );
}
