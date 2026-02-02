import React, { createContext, useContext, useMemo, useState } from "react";
import { api, tokenStorage } from "../api/client";
import type { AuthResponse, UserProfile } from "./types";

interface AuthContextValue {
  user: UserProfile | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);

  const login = async (email: string, password: string) => {
    const response = await api.post<AuthResponse>("/courier/auth/login", { email, password });
    tokenStorage.setAccess(response.data.access);
    tokenStorage.setRefresh(response.data.refresh);
    setUser(response.data.user);
  };

  const logout = () => {
    tokenStorage.clear();
    setUser(null);
  };

  const value = useMemo(() => ({ user, login, logout }), [user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
