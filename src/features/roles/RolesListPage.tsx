import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { deleteRole, listRoles } from "@/api/roles";
import { extractErrorMessage } from "@/api/client";
import { Topbar } from "@/components/shell/Topbar";
import { MainScroll } from "@/components/shell/AppShell";
import { PageHead } from "@/components/shell/PageHead";
import { CardSkeleton, EmptyState, ErrorState } from "@/components/ui/states";
import { useToast } from "@/components/ui/Toast";
import { formatNumber } from "@/lib/format";
import { hasPermission } from "@/lib/permissions";
import { useAuthStore } from "@/app/authStore";

export function RolesListPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const canManage = hasPermission(user, "roles.manage");

  const rolesQ = useQuery({ queryKey: ["roles"], queryFn: listRoles, enabled: canManage });

  const delMut = useMutation({
    mutationFn: deleteRole,
    onSuccess: () => {
      toast("Role deleted");
      qc.invalidateQueries({ queryKey: ["roles"] });
    },
    onError: (e) => toast(extractErrorMessage(e), "danger"),
  });

  if (!canManage) {
    return (
      <>
        <Topbar crumbs={[{ label: "People" }, { label: "Roles", bold: true }]} showSearch={false} />
        <MainScroll>
          <PageHead title="Roles" sub="You don't have permission to manage roles." />
        </MainScroll>
      </>
    );
  }

  return (
    <>
      <Topbar crumbs={[{ label: "People" }, { label: "Roles", bold: true }]} showSearch={false}>
        <button className="btn primary sm" onClick={() => navigate("/roles/new")}>
          + New role
        </button>
      </Topbar>
      <MainScroll>
        <PageHead
          title="Roles & permissions"
          sub="Define who can access the console and what they can do — no deploy required."
        >
          {rolesQ.data && <span className="pill">{formatNumber(rolesQ.data.length)} roles</span>}
        </PageHead>

        {rolesQ.isError ? (
          <ErrorState error={rolesQ.error} onRetry={() => rolesQ.refetch()} />
        ) : rolesQ.isLoading ? (
          <CardSkeleton rows={6} />
        ) : !rolesQ.data?.length ? (
          <EmptyState title="No roles yet" message="Create a custom role to get started." />
        ) : (
          <div className="card" style={{ overflowX: "auto" }}>
            <table className="tbl">
              <thead>
                <tr>
                  <th>Role</th>
                  <th>Slug</th>
                  <th>Users</th>
                  <th>Permissions</th>
                  <th style={{ width: 140 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rolesQ.data.map((r) => {
                  const canDelete = !r.isSystem && r.userCount === 0;
                  return (
                    <tr key={r.id}>
                      <td>
                        <div>
                          <b style={{ fontSize: 13.5 }}>{r.label}</b>
                          {r.isSystem && (
                            <span className="pill" style={{ marginLeft: 8, padding: "1px 7px", fontSize: 10 }}>
                              system
                            </span>
                          )}
                          {r.description && (
                            <div className="muted" style={{ fontSize: 11.5, marginTop: 2 }}>
                              {r.description}
                            </div>
                          )}
                        </div>
                      </td>
                      <td>
                        <code style={{ fontFamily: "var(--mono)", fontSize: 12 }}>{r.slug}</code>
                      </td>
                      <td>{r.userCount}</td>
                      <td>{r.permissionCount}</td>
                      <td>
                        <div className="row" style={{ gap: 8 }}>
                          <button className="btn sm" onClick={() => navigate(`/roles/${r.id}`)}>
                            Edit
                          </button>
                          <button
                            className="btn sm danger"
                            disabled={!canDelete || delMut.isPending}
                            title={
                              r.isSystem
                                ? "System roles cannot be deleted"
                                : r.userCount > 0
                                  ? "Remove users from this role first"
                                  : "Delete role"
                            }
                            onClick={() => {
                              if (window.confirm(`Delete role "${r.label}"?`)) delMut.mutate(r.id);
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </MainScroll>
    </>
  );
}
