import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import { createRole, deleteRole, getRole, listPermissions, updateRole } from "@/api/roles";
import { extractErrorMessage } from "@/api/client";
import { Topbar } from "@/components/shell/Topbar";
import { MainScroll } from "@/components/shell/AppShell";
import { PageHead } from "@/components/shell/PageHead";
import { CardSkeleton, ErrorState } from "@/components/ui/states";
import { useToast } from "@/components/ui/Toast";

function slugify(label: string) {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 32);
}

export function RoleEditorPage() {
  const { id } = useParams();
  const isNew = !id || id === "new";
  const navigate = useNavigate();
  const { toast } = useToast();
  const qc = useQueryClient();

  const roleQ = useQuery({
    queryKey: ["role", id],
    queryFn: () => getRole(id!),
    enabled: !isNew && Boolean(id),
  });
  const permQ = useQuery({ queryKey: ["permissions"], queryFn: listPermissions });

  const [label, setLabel] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [description, setDescription] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [dirty, setDirty] = useState(false);

  const role = roleQ.data;

  useEffect(() => {
    if (role) {
      setLabel(role.label);
      setSlug(role.slug);
      setSlugTouched(true);
      setDescription(role.description ?? "");
      setSelected(new Set(role.permissionKeys));
      setDirty(false);
    }
  }, [role]);

  useEffect(() => {
    if (isNew && label && !slugTouched) setSlug(slugify(label));
  }, [isNew, label, slugTouched]);

  const groups = useMemo(() => permQ.data?.groups ?? {}, [permQ.data]);

  const saveMut = useMutation({
    mutationFn: async () => {
      const keys = Array.from(selected);
      if (isNew) {
        return createRole({ slug, label, description, permissionKeys: keys });
      }
      return updateRole(id!, { label, description, permissionKeys: keys });
    },
    onSuccess: (saved) => {
      toast(isNew ? "Role created" : "Role saved");
      qc.invalidateQueries({ queryKey: ["roles"] });
      qc.invalidateQueries({ queryKey: ["role", saved.id] });
      setDirty(false);
      if (isNew) navigate(`/roles/${saved.id}`, { replace: true });
    },
    onError: (e) => toast(extractErrorMessage(e), "danger"),
  });

  const delMut = useMutation({
    mutationFn: () => deleteRole(id!),
    onSuccess: () => {
      toast("Role deleted");
      qc.invalidateQueries({ queryKey: ["roles"] });
      navigate("/roles");
    },
    onError: (e) => toast(extractErrorMessage(e), "danger"),
  });

  function toggleKey(key: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
    setDirty(true);
  }

  function toggleGroup(keys: string[], on: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      keys.forEach((k) => (on ? next.add(k) : next.delete(k)));
      return next;
    });
    setDirty(true);
  }

  const slugLocked = !isNew && role?.isSystem;
  const canDelete = !isNew && role && !role.isSystem && role.userCount === 0;

  return (
    <>
      <Topbar
        crumbs={[
          { label: "People" },
          { label: "Roles" },
          { label: isNew ? "New role" : role?.label ?? "Role", bold: true },
        ]}
        showSearch={false}
      >
        {dirty && (
          <span className="pill warn">
            <span className="dot" /> Unsaved changes
          </span>
        )}
        <button className="btn sm" onClick={() => navigate("/roles")}>
          Discard
        </button>
        <button
          className="btn primary sm"
          disabled={!label.trim() || !slug.trim() || saveMut.isPending}
          onClick={() => saveMut.mutate()}
        >
          {saveMut.isPending ? "Saving…" : "Save role"}
        </button>
      </Topbar>
      <MainScroll>
        {!isNew && roleQ.isError ? (
          <ErrorState error={roleQ.error} onRetry={() => roleQ.refetch()} />
        ) : !isNew && roleQ.isLoading ? (
          <CardSkeleton rows={8} />
        ) : (
          <>
            <PageHead
              title={isNew ? "Create role" : role?.label ?? "Edit role"}
              sub="Assign a permission set. Permissions are fixed in code — only role assignments change here."
            />

            <div className="grid" style={{ gridTemplateColumns: "1fr 1.4fr", alignItems: "start", gap: 16 }}>
              <div className="col" style={{ gap: 16 }}>
                <div className="card pad">
                  <div className="field" style={{ marginBottom: 14 }}>
                    <label>Label</label>
                    <input
                      className="input"
                      value={label}
                      onChange={(e) => {
                        setLabel(e.target.value);
                        setDirty(true);
                      }}
                      placeholder="City Editor"
                    />
                  </div>
                  <div className="field" style={{ marginBottom: 14 }}>
                    <label>Slug</label>
                    <input
                      className="input"
                      value={slug}
                      disabled={slugLocked}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setSlug(e.target.value.toLowerCase());
                        setDirty(true);
                      }}
                      placeholder="city_editor"
                      style={{ fontFamily: "var(--mono)" }}
                    />
                    {slugLocked && (
                      <p className="muted" style={{ fontSize: 11.5, marginTop: 6 }}>
                        System role slugs cannot be changed.
                      </p>
                    )}
                  </div>
                  <div className="field">
                    <label>Description</label>
                    <textarea
                      className="input"
                      rows={3}
                      value={description}
                      onChange={(e) => {
                        setDescription(e.target.value);
                        setDirty(true);
                      }}
                      placeholder="Optional — what this role is for"
                    />
                  </div>
                </div>

                {!isNew && role && role.recentUsers.length > 0 && (
                  <div className="card pad">
                    <h3 style={{ fontSize: 15, marginBottom: 10 }}>Recent assignees</h3>
                    <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                      {role.recentUsers.map((u) => (
                        <li key={u.id} style={{ padding: "6px 0", borderBottom: "1px solid var(--border)" }}>
                          <Link to={`/users/${u.id}`} style={{ fontWeight: 600, fontSize: 13 }}>
                            {u.name}
                          </Link>
                          <div className="muted" style={{ fontSize: 11.5 }}>
                            {u.email}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {canDelete && (
                  <div className="card pad" style={{ borderColor: "var(--danger-border, #e8c4c4)" }}>
                    <h3 style={{ fontSize: 15, marginBottom: 6, color: "var(--danger, #b44)" }}>Danger zone</h3>
                    <p className="muted" style={{ fontSize: 12.5, marginBottom: 12 }}>
                      Permanently delete this custom role. Only possible when no users are assigned.
                    </p>
                    <button
                      className="btn danger sm"
                      disabled={delMut.isPending}
                      onClick={() => {
                        if (window.confirm(`Delete role "${role?.label}"?`)) delMut.mutate();
                      }}
                    >
                      Delete role
                    </button>
                  </div>
                )}
              </div>

              <div className="card pad">
                <h3 style={{ fontSize: 15, marginBottom: 4 }}>Permissions</h3>
                <p className="muted" style={{ fontSize: 12.5, marginBottom: 16 }}>
                  {selected.size} selected · catalog is code-defined
                </p>

                {permQ.isLoading ? (
                  <CardSkeleton rows={4} />
                ) : (
                  Object.entries(groups).map(([group, items]) => {
                    const keys = items.map((i) => i.key);
                    const allOn = keys.every((k) => selected.has(k));
                    const someOn = keys.some((k) => selected.has(k));
                    return (
                      <div key={group} style={{ marginBottom: 20 }}>
                        <div className="row" style={{ justifyContent: "space-between", marginBottom: 8 }}>
                          <b style={{ fontSize: 13 }}>{group}</b>
                          <button
                            type="button"
                            className="btn sm"
                            onClick={() => toggleGroup(keys, !allOn)}
                          >
                            {allOn ? "Clear group" : someOn ? "Select all" : "Select all"}
                          </button>
                        </div>
                        <div className="col" style={{ gap: 8 }}>
                          {items.map((p) => (
                            <label
                              key={p.key}
                              className="row"
                              style={{ gap: 10, cursor: "pointer", fontSize: 13 }}
                            >
                              <input
                                type="checkbox"
                                checked={selected.has(p.key)}
                                onChange={() => toggleKey(p.key)}
                              />
                              <span>
                                {p.label}
                                <code
                                  style={{
                                    display: "block",
                                    fontFamily: "var(--mono)",
                                    fontSize: 10.5,
                                    color: "var(--muted)",
                                    marginTop: 2,
                                  }}
                                >
                                  {p.key}
                                </code>
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </>
        )}
      </MainScroll>
    </>
  );
}
