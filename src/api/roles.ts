import { api } from "./client";
import type { PermissionCatalog, RoleDetail, RoleListItem } from "@/types";

export async function listRoles() {
  const { data } = await api.get<RoleListItem[]>("/admin/roles");
  return data;
}

export async function getRole(id: string) {
  const { data } = await api.get<RoleDetail>(`/admin/roles/${id}`);
  return data;
}

export async function listPermissions() {
  const { data } = await api.get<PermissionCatalog>("/admin/permissions");
  return data;
}

export async function createRole(payload: {
  slug: string;
  label: string;
  description?: string;
  permissionKeys: string[];
}) {
  const { data } = await api.post<RoleListItem>("/admin/roles", payload);
  return data;
}

export async function updateRole(
  id: string,
  payload: { label?: string; description?: string; permissionKeys?: string[] }
) {
  const { data } = await api.put<RoleListItem>(`/admin/roles/${id}`, payload);
  return data;
}

export async function deleteRole(id: string) {
  const { data } = await api.delete<{ id: string; deleted: boolean }>(`/admin/roles/${id}`);
  return data;
}

export async function assignUserRole(userId: string, roleId: string) {
  const { data } = await api.patch(`/admin/users/${userId}/role`, { roleId });
  return data;
}
