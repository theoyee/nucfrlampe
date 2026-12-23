"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Lock, Plus, Save, X } from "lucide-react";
import { adminFetch, slugifyClient } from "@/lib/admin-client";
import { useAdminToast } from "@/components/admin/AdminToast";

interface RoleRow {
  id: number;
  slug: string;
  name: string;
  description: string;
  authorityLevel: number;
  isSystem: boolean;
  permissionKeys: string[];
  userCount: number;
}

interface PermissionRow {
  id: number;
  key: string;
  module: string;
  label: string;
  description: string;
}

export default function AdminRolesPage() {
  const { notify } = useAdminToast();
  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [permissions, setPermissions] = useState<PermissionRow[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [draftKeys, setDraftKeys] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [newRole, setNewRole] = useState({
    name: "",
    slug: "",
    description: "",
    authorityLevel: 30,
  });

  const loadRoles = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetch<{
        roles: RoleRow[];
        permissions: PermissionRow[];
      }>("/api/admin/roles/");
      setRoles(res.roles || []);
      setPermissions(res.permissions || []);
      if (res.roles.length > 0 && selectedId === null) {
        const first = res.roles.find((r) => r.slug !== "super_admin") || res.roles[0];
        setSelectedId(first.id);
        setDraftKeys(first.permissionKeys);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to load roles.", "error");
    } finally {
      setLoading(false);
    }
  }, [notify, selectedId]);

  useEffect(() => {
    loadRoles();
  }, [loadRoles]);

  const selectedRole = useMemo(
    () => roles.find((r) => r.id === selectedId) || null,
    [roles, selectedId],
  );

  const groupedPermissions = useMemo(() => {
    const map = new Map<string, PermissionRow[]>();
    for (const p of permissions) {
      const list = map.get(p.module) ?? [];
      list.push(p);
      map.set(p.module, list);
    }
    return Array.from(map.entries());
  }, [permissions]);

  function selectRole(role: RoleRow) {
    setSelectedId(role.id);
    setDraftKeys(role.permissionKeys);
  }

  async function handleSaveMatrix() {
    if (!selectedRole || selectedRole.slug === "super_admin") return;
    setSaving(true);
    try {
      await adminFetch(`/api/admin/roles/${selectedRole.id}/`, {
        method: "PATCH",
        body: JSON.stringify({ permissionKeys: draftKeys }),
      });
      notify(`Permissions saved for ${selectedRole.name}.`);
      setRoles((prev) =>
        prev.map((r) =>
          r.id === selectedRole.id ? { ...r, permissionKeys: draftKeys } : r,
        ),
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : "Save failed.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateRole(e: FormEvent) {
    e.preventDefault();
    try {
      await adminFetch("/api/admin/roles/", {
        method: "POST",
        body: JSON.stringify({
          name: newRole.name.trim(),
          slug: newRole.slug.trim() || slugifyClient(newRole.name),
          description: newRole.description.trim(),
          authorityLevel: Number(newRole.authorityLevel) || 30,
          permissionKeys: [],
        }),
      });
      notify("Custom role created.");
      setCreateOpen(false);
      setNewRole({ name: "", slug: "", description: "", authorityLevel: 30 });
      await loadRoles();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Create failed.", "error");
    }
  }

  if (loading) {
    return <div className="h-72 animate-pulse rounded-card border border-rule bg-white" />;
  }

  const isLocked = selectedRole?.slug === "super_admin";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-forest">
            Roles & Permissions
          </h2>
          <p className="text-sm text-muted">
            Configure granular module access enforced on every dashboard route and API.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex min-h-10 items-center gap-2 rounded-control bg-union px-4 py-2 text-sm font-semibold text-white hover:bg-forest"
        >
          <Plus className="h-4 w-4" />
          Create Custom Role
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-2 lg:col-span-4">
          {roles.map((role) => {
            const active = role.id === selectedId;
            return (
              <button
                key={role.id}
                type="button"
                onClick={() => selectRole(role)}
                className={`w-full rounded-card border p-4 text-left transition-colors ${
                  active
                    ? "border-union bg-mist/70"
                    : "border-rule bg-white hover:border-union/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-base font-semibold text-forest">
                    {role.name}
                  </span>
                  <span className="rounded bg-paper px-2 py-0.5 text-[11px] font-semibold text-muted">
                    Level {role.authorityLevel}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-5 text-muted">
                  {role.description}
                </p>
                <p className="mt-2 text-[11px] font-semibold text-union">
                  {role.permissionKeys.length} permissions · {role.userCount} user(s)
                </p>
              </button>
            );
          })}
        </div>

        <div className="rounded-card border border-rule bg-white lg:col-span-8">
          {selectedRole ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule px-5 py-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-forest">
                    {selectedRole.name} Permissions
                  </h3>
                  <p className="text-xs text-muted">
                    {isLocked
                      ? "Super Admin retains permanent full access across all modules."
                      : "Toggle individual permissions and save to apply immediately."}
                  </p>
                </div>
                {isLocked ? (
                  <span className="inline-flex items-center gap-1.5 rounded-control border border-rule bg-paper px-3 py-1.5 text-xs font-semibold text-muted">
                    <Lock className="h-3.5 w-3.5" />
                    Protected
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveMatrix}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-control bg-union px-4 text-xs font-semibold text-white hover:bg-forest disabled:opacity-60"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {saving ? "Saving..." : "Save Permissions"}
                  </button>
                )}
              </div>

              <div className="divide-y divide-rule">
                {groupedPermissions.map(([moduleName, list]) => (
                  <div key={moduleName} className="p-5">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-union">
                      {moduleName.replace(/_/g, " ")}
                    </p>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {list.map((perm) => {
                        const checked =
                          isLocked || draftKeys.includes(perm.key);
                        return (
                          <label
                            key={perm.key}
                            className={`flex items-start gap-2.5 rounded-control border p-3 ${
                              isLocked
                                ? "border-rule bg-paper/50"
                                : checked
                                  ? "cursor-pointer border-union/40 bg-mist/40"
                                  : "cursor-pointer border-rule bg-white hover:bg-paper"
                            }`}
                          >
                            <input
                              type="checkbox"
                              disabled={isLocked}
                              checked={checked}
                              onChange={() =>
                                setDraftKeys((prev) =>
                                  prev.includes(perm.key)
                                    ? prev.filter((k) => k !== perm.key)
                                    : [...prev, perm.key],
                                )
                              }
                              className="mt-0.5 h-4 w-4 rounded border-rule text-union"
                            />
                            <div>
                              <p className="text-xs font-semibold text-forest">
                                {perm.label}
                              </p>
                              <p className="text-[11px] leading-4 text-muted">
                                {perm.description}
                              </p>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : null}
        </div>
      </div>

      {createOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-forest/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCreateRole}
            className="w-full max-w-md rounded-card border border-rule bg-white shadow-card"
          >
            <div className="flex items-center justify-between border-b border-rule px-6 py-4">
              <h3 className="font-display text-lg font-semibold text-forest">
                Create Custom Role
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded p-1 text-muted hover:bg-paper"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4 p-6">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-forest">
                  Role Name
                </label>
                <input
                  required
                  value={newRole.name}
                  onChange={(e) =>
                    setNewRole((prev) => ({
                      ...prev,
                      name: e.target.value,
                      slug: slugifyClient(e.target.value),
                    }))
                  }
                  className="w-full rounded-control border border-rule px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    Slug
                  </label>
                  <input
                    required
                    value={newRole.slug}
                    onChange={(e) =>
                      setNewRole((prev) => ({
                        ...prev,
                        slug: slugifyClient(e.target.value),
                      }))
                    }
                    className="w-full rounded-control border border-rule px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    Authority (1–90)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={newRole.authorityLevel}
                    onChange={(e) =>
                      setNewRole((prev) => ({
                        ...prev,
                        authorityLevel: Number(e.target.value),
                      }))
                    }
                    className="w-full rounded-control border border-rule px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-forest">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={newRole.description}
                  onChange={(e) =>
                    setNewRole((prev) => ({ ...prev, description: e.target.value }))
                  }
                  className="w-full rounded-control border border-rule px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 border-t border-rule bg-paper px-6 py-4">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="inline-flex min-h-10 items-center rounded-control border border-rule bg-white px-4 text-sm font-semibold text-forest"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex min-h-10 items-center rounded-control bg-union px-5 text-sm font-semibold text-white hover:bg-forest"
              >
                Create Role
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
