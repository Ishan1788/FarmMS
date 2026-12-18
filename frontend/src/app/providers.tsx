import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { ApiError } from "@/api/client";
import { getCurrentUser, saveCalendarPreference, signIn, signOut } from "@/features/auth/api";
import type { User } from "@/features/auth/types";
import type { CalendarPreference } from "@/lib/bsDate";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  startupError: string | null;
  login(email: string, password: string): Promise<void>;
  logout(): Promise<void>;
  setCalendarPreference(preference: CalendarPreference): Promise<void>;
  retry(): void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [startupError, setStartupError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setStartupError(null);
    getCurrentUser()
      .then((currentUser) => {
        if (active) setUser(currentUser);
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof ApiError && error.status === 401) {
          setUser(null);
          return;
        }
        setStartupError(error instanceof Error ? error.message : "Could not connect to Farm Ledger.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  const login = useCallback(async (email: string, password: string) => {
    setUser(await signIn(email, password));
  }, []);

  const logout = useCallback(async () => {
    await signOut();
    setUser(null);
  }, []);

  const setCalendarPreference = useCallback(async (preference: CalendarPreference) => {
    await saveCalendarPreference(preference);
    setUser((current) => current ? { ...current, calendarPref: preference } : current);
  }, []);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  const value = useMemo(
    () => ({ user, loading, startupError, login, logout, setCalendarPreference, retry }),
    [user, loading, startupError, login, logout, setCalendarPreference, retry],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider.");
  return context;
}
