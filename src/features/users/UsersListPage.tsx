import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { listUsers } from "@/api/users";
import { Topbar } from "@/components/shell/Topbar";
import { MainScroll } from "@/components/shell/AppShell";
import { PageHead } from "@/components/shell/PageHead";
import { CardSkeleton, EmptyState, ErrorState } from "@/components/ui/states";
import { avatarColor, formatNumber, initials } from "@/lib/format";

export function UsersListPage() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const usersQ = useQuery({ queryKey: ["users"], queryFn: listUsers });

  const filtered = (usersQ.data ?? []).filter(
    (u) =>
      !q.trim() ||
      u.name.toLowerCase().includes(q.toLowerCase()) ||
      u.email.toLowerCase().includes(q.toLowerCase())
  );

  return (
    <>
      <Topbar crumbs={[{ label: "People" }, { label: "Users", bold: true }]} showSearch={false} />
      <MainScroll>
        <PageHead title="Users" sub="Everyone exploring the field guide. Manage roles and inspect activity.">
          {usersQ.data && <span className="pill">{formatNumber(usersQ.data.length)} total</span>}
        </PageHead>

        <div className="card pad" style={{ marginBottom: 16 }}>
          <input className="input" style={{ maxWidth: 320 }} placeholder="Search by name or email…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>

        {usersQ.isError ? (
          <ErrorState error={usersQ.error} onRetry={() => usersQ.refetch()} />
        ) : usersQ.isLoading ? (
          <CardSkeleton rows={6} />
        ) : filtered.length === 0 ? (
          <EmptyState title="No users found" message="Try a different search." />
        ) : (
          <div className="card" style={{ overflowX: "auto" }}>
            <table className="tbl">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Home city</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => (
                  <tr key={u.id} style={{ cursor: "pointer" }} onClick={() => navigate(`/users/${u.id}`)}>
                    <td>
                      <div className="row" style={{ gap: 11 }}>
                        {u.profileImage ? (
                          <img className="ava" src={u.profileImage} alt="" />
                        ) : (
                          <div className="ava" style={{ background: avatarColor(u.name) }}>
                            {initials(u.name)}
                          </div>
                        )}
                        <div>
                          <b style={{ fontSize: 13.5 }}>{u.name}</b>
                          <div className="muted" style={{ fontSize: 11.5 }}>
                            {u.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`pill ${u.role === "superadmin" || u.roleSlug === "superadmin" ? "ember" : ""}`} style={{ padding: "2px 9px" }}>
                        {u.roleLabel ?? u.roleSlug ?? u.role}
                      </span>
                    </td>
                    <td>{u.homeCity || "—"}</td>
                    <td className="muted">{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </MainScroll>
    </>
  );
}
