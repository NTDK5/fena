import { api } from "./client";
import type { LoginResponse, MeProfile } from "@/types";

export async function login(email: string, password: string) {
  const { data } = await api.post<LoginResponse>("/auth/login", {
    email,
    password,
  });
  return data;
}

export async function getMe() {
  const { data } = await api.get<MeProfile>("/user/me");
  return data;
}
