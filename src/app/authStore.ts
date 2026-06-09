import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AuthUser } from "@/types";

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  setSession: (s: {
    user: AuthUser;
    accessToken: string;
    refreshToken: string;
  }) => void;
  setTokens: (t: { accessToken: string; refreshToken?: string | null }) => void;
  setUser: (user: AuthUser) => void;
  clear: () => void;
}

/**
 * The backend returns both an access token and a refresh token in the login
 * body (the refresh token is also set as an httpOnly cookie, but the API does
 * not parse cookies, so the SPA refreshes using the body token). We persist
 * both to survive page reloads — the access token is short lived and the
 * refresh token rotates on every use.
 */
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      setSession: ({ user, accessToken, refreshToken }) =>
        set({ user, accessToken, refreshToken }),
      setTokens: ({ accessToken, refreshToken }) =>
        set((state) => ({
          accessToken,
          refreshToken: refreshToken ?? state.refreshToken,
        })),
      setUser: (user) => set({ user }),
      clear: () => set({ user: null, accessToken: null, refreshToken: null }),
    }),
    { name: "fena-admin-auth" }
  )
);

export const getAuthState = () => useAuthStore.getState();
