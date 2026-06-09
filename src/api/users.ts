import { api } from "./client";
import type { AdminUser } from "@/types";

export async function listUsers() {
  const { data } = await api.get<AdminUser[]>("/user");
  // Strip sensitive fields the backend may include.
  return data.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    roleSlug: u.roleSlug,
    roleId: u.roleId,
    roleLabel: u.roleLabel,
    username: u.username ?? null,
    profileImage: u.profileImage ?? null,
    homeCity: u.homeCity ?? null,
    createdAt: u.createdAt,
  })) as AdminUser[];
}

export async function getUser(id: string) {
  const { data } = await api.get(`/user/${id}`);
  return data;
}
