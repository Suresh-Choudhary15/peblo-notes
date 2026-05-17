import { createContext, useContext, useState, useCallback } from "react";
import { authApi, tokenStore } from "../utils/api";

const AuthContext = createContext(null);

function getInitialUser() {
  const stored = localStorage.getItem("peblo_user");
  if (stored && tokenStore.exists()) {
    try { return JSON.parse(stored); } catch { /* invalid JSON */ }
  }
  return null;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getInitialUser);
  const [loading, setLoading] = useState(false);

  const login = useCallback(async (email, password) => {
    const data = await authApi.login({ email, password });
    tokenStore.save(data.token);
    localStorage.setItem("peblo_user", JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  }, []);

  const signup = useCallback(async (name, email, password) => {
    const data = await authApi.signup({ name, email, password });
    tokenStore.save(data.token);
    localStorage.setItem("peblo_user", JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    tokenStore.clear();
    localStorage.removeItem("peblo_user");
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
