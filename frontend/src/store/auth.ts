import { create } from "zustand";
import type { Role } from "../types";

type AuthUser = { id: string; email: string; role: Role };

type AuthState = {
  user: AuthUser | null;
  token: string | null;
  setSession: (user: AuthUser, token: string) => void;
  logout: () => void;
};

const storedToken = localStorage.getItem("sentinelx_access_token");
const storedUser = localStorage.getItem("sentinelx_user");

export const useAuth = create<AuthState>((set) => ({
  user: storedUser ? JSON.parse(storedUser) : null,
  token: storedToken,
  setSession: (user, token) => {
    localStorage.setItem("sentinelx_access_token", token);
    localStorage.setItem("sentinelx_user", JSON.stringify(user));
    set({ user, token });
  },
  logout: () => {
    localStorage.removeItem("sentinelx_access_token");
    localStorage.removeItem("sentinelx_user");
    set({ user: null, token: null });
  }
}));
