import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./providers";
import { DashboardPage } from "@/features/dashboard/pages/DashboardPage";
import { LoginPage } from "@/features/auth/pages/LoginPage";
import { SettingsPage } from "@/features/settings/pages/SettingsPage";
import { UsersPage } from "@/features/users/pages/UsersPage";

function AppRoutes() {
  const { user, loading, startupError, retry } = useAuth();

  if (loading) {
    return <main className="grid min-h-screen place-items-center text-sm text-slate-600">Loading Farm Ledger…</main>;
  }
  if (startupError) {
    return (
      <main className="grid min-h-screen place-items-center p-6">
        <section className="max-w-md rounded-xl border border-red-200 bg-white p-6 text-center shadow-sm">
          <h1 className="font-semibold text-slate-900">Farm Ledger is unavailable</h1>
          <p className="mt-2 text-sm text-slate-600">{startupError}</p>
          <button className="mt-4 rounded-lg bg-emerald-800 px-4 py-2 text-sm text-white" onClick={retry}>
            Try again
          </button>
        </section>
      </main>
    );
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={<Navigate to="/" replace />} />
      <Route path="/" element={<DashboardPage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route
        path="/settings/users"
        element={user.role === "ADMIN" ? <UsersPage /> : <Navigate to="/settings" replace />}
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
