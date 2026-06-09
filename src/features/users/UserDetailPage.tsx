import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams, Link } from "react-router-dom";
import { getUser } from "@/api/users";
import { assignUserRole, listRoles } from "@/api/roles";
import { extractErrorMessage } from "@/api/client";
import { Topbar } from "@/components/shell/Topbar";
import { MainScroll } from "@/components/shell/AppShell";
import { PageHead } from "@/components/shell/PageHead";
import { CardSkeleton, ErrorState } from "@/components/ui/states";
import { useToast } from "@/components/ui/Toast";
import { avatarColor, initials } from "@/lib/format";
import { hasPermission } from "@/lib/permissions";
import { useAuthStore } from "@/app/authStore";

export function UserDetailPage() {
  const { id } = useParams();
  const { toast } = useToast();
  const qc = useQueryClient();
  const authUser = useAuthStore((s) => s.user);
  const canManage = hasPermission(authUser, "users.manage");

  const userQ = useQuery({ queryKey: ["user", id], queryFn: () => getUser(id!), enabled: Boolean(id) });
  const rolesQ = useQuery({ queryKey: ["roles"], queryFn: listRoles, enabled: canManage });

  const u = userQ.data as
    | {
        id: string;
        name: string;
        email: string;
        role: string;
        roleSlug?: string;
        roleId?: string | null;
        roleLabel?: string;
        username?: string;
        homeCity?: string;
        bio?: string;
        profileImage?: string;
        interests?: string[];
        createdAt?: string;
      }
    | undefined;

  const [roleId, setRoleId] = useState<string>("");
  const [roleDirty, setRoleDirty] = useState(false);

  const effectiveRoleId = roleDirty ? roleId : (u?.roleId ?? roleId);

  const assignMut = useMutation({
    mutationFn: () => assignUserRole(id!, effectiveRoleId),
    onSuccess: () => {
      toast("Role updated");
      setRoleDirty(false);
      qc.invalidateQueries({ queryKey: ["user", id] });
      qc.invalidateQueries({ queryKey: ["users"] });
      qc.invalidateQueries({ queryKey: ["roles"] });
    },
    onError: (e) => toast(extractErrorMessage(e), "danger"),
  });

  const displayRole =
    rolesQ.data?.find((r) => r.id === (u?.roleId ?? effectiveRoleId))?.label ??
    u?.roleLabel ??
    u?.roleSlug ??
    u?.role;

  return (
    <>
      <Topbar crumbs={[{ label: "Users" }, { label: u?.name ?? "User", bold: true }]} showSearch={false} />
      <MainScroll>
        {userQ.isError ? (
          <ErrorState error={userQ.error} onRetry={() => userQ.refetch()} />
        ) : !u ? (
          <CardSkeleton rows={5} />
        ) : (
          <>
            <PageHead title={u.name} sub={u.email} />
            <div className="grid" style={{ gridTemplateColumns: "1fr 1.5fr", alignItems: "start" }}>
              <div className="card pad">
                <div className="row" style={{ gap: 14, marginBottom: 16 }}>
                  {u.profileImage ? (
                    <img className="ava" style={{ width: 56, height: 56 }} src={u.profileImage} alt="" />
                  ) : (
                    <div className="ava" style={{ width: 56, height: 56, fontSize: 20, background: avatarColor(u.name) }}>
                      {initials(u.name)}
                    </div>
                  )}
                  <div>
                    <b style={{ fontSize: 16, display: "block" }}>{u.name}</b>
                    <span className="muted" style={{ fontSize: 12.5 }}>
                      @{u.username || "—"}
                    </span>
                  </div>
                </div>
                <Row label="Role">
                  <span className={`pill ${u.role === "superadmin" || u.roleSlug === "superadmin" ? "ember" : ""}`} style={{ padding: "2px 9px" }}>
                    {displayRole}
                  </span>
                </Row>
                <Row label="Email">{u.email}</Row>
                <Row label="Home city">{u.homeCity || "—"}</Row>
                <Row label="Joined">{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "—"}</Row>
              </div>

              <div className="col" style={{ gap: 16 }}>
                <div className="card pad">
                  <h3 style={{ fontSize: 15, marginBottom: 8 }}>Bio</h3>
                  <p style={{ fontSize: 13.5, lineHeight: 1.6 }}>{u.bio || "No bio yet."}</p>
                  {u.interests?.length ? (
                    <div className="row" style={{ gap: 6, flexWrap: "wrap", marginTop: 12 }}>
                      {u.interests.map((t) => (
                        <span key={t} className="pill" style={{ padding: "2px 9px", fontSize: 11 }}>
                          {t}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
                <div className="card pad">
                  <h3 style={{ fontSize: 15, marginBottom: 6 }}>Role assignment</h3>
                  {canManage ? (
                    <>
                      <p className="muted" style={{ fontSize: 12.5, marginBottom: 12 }}>
                        Assign a dynamic role. Legacy mobile enum syncs automatically.
                      </p>
                      <div className="field" style={{ marginBottom: 12 }}>
                        <label htmlFor="role-select">Role</label>
                        <select
                          id="role-select"
                          className="input"
                          value={effectiveRoleId}
                          onChange={(e) => {
                            setRoleId(e.target.value);
                            setRoleDirty(true);
                          }}
                          disabled={rolesQ.isLoading || assignMut.isPending}
                        >
                          <option value="">Select role…</option>
                          {(rolesQ.data ?? []).map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.label} ({r.slug})
                            </option>
                          ))}
                        </select>
                      </div>
                      <button
                        className="btn primary sm"
                        disabled={!roleDirty || !effectiveRoleId || assignMut.isPending}
                        onClick={() => assignMut.mutate()}
                      >
                        {assignMut.isPending ? "Saving…" : "Save role"}
                      </button>
                    </>
                  ) : (
                    <p className="muted" style={{ fontSize: 12.5 }}>
                      You can view users but not assign roles. Reviews by this user can be triaged in{" "}
                      <Link to="/moderation" style={{ color: "var(--ember-ink)", fontWeight: 600 }}>
                        Moderation
                      </Link>
                      .
                    </p>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </MainScroll>
    </>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="row" style={{ justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
      <span className="muted" style={{ fontSize: 12.5 }}>
        {label}
      </span>
      <span style={{ fontSize: 13 }}>{children}</span>
    </div>
  );
}
