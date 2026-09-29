import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { getAuthState, useAuthStore } from "@/app/authStore";
import { queryClient } from "@/app/queryClient";
import type { ApiErrorEnvelope } from "@/types";

/** Host only — this client always appends `/api`. Strip a trailing `/api` if present. */
function resolveApiOrigin(): string {
  const raw = (import.meta.env.VITE_API_URL || "http://localhost:3000").trim();
  return raw.replace(/\/+$/, "").replace(/\/api$/i, "");
}

const apiOrigin = resolveApiOrigin();

export const api = axios.create({
  baseURL: `${apiOrigin}/api`,
  withCredentials: true,
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getAuthState().accessToken;
  if (token) {
    config.headers.set("Authorization", `Bearer ${token}`);
  }
  return config;
});

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const { refreshToken, setTokens, clear } = getAuthState();
  if (!refreshToken) {
    clear();
    return null;
  }
  try {
    const { data } = await axios.post(
      `${apiOrigin}/api/auth/refresh`,
      { refreshToken },
      { withCredentials: true }
    );
    setTokens({
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
    });
    return data.accessToken as string;
  } catch {
    clear();
    return null;
  }
}

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError<ApiErrorEnvelope>) => {
    const original = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };
    const status = error.response?.status;

    // Attempt a single silent refresh on 401 (expired access token).
    if (
      status === 401 &&
      original &&
      !original._retry &&
      !original.url?.includes("/auth/")
    ) {
      original._retry = true;
      refreshPromise = refreshPromise ?? refreshAccessToken();
      const newToken = await refreshPromise;
      refreshPromise = null;
      if (newToken) {
        original.headers.set("Authorization", `Bearer ${newToken}`);
        return api(original);
      }
    }

    return Promise.reject(error);
  }
);

export function extractErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as ApiErrorEnvelope | undefined;
    if (data?.message) return data.message;
    if (Array.isArray(data?.details)) return data.details.join(", ");
    if (typeof data?.details === "string") return data.details;
    return error.message;
  }
  if (error instanceof Error) return error.message;
  return "Something went wrong";
}

/** Clear session locally and optionally navigate (e.g. to /login). */
export async function logout(onNavigate?: () => void) {
  const token = getAuthState().accessToken;
  try {
    if (token) {
      await api.post("/auth/logout");
    }
  } catch {
    // Always clear local session even if the server call fails.
  }
  useAuthStore.getState().clear();
  queryClient.clear();
  if (onNavigate) {
    onNavigate();
  } else {
    window.location.replace("/login");
  }
}
