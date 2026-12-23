"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Ban,
  Check,
  Copy,
  MailPlus,
  Shield,
  UserCheck,
  X,
} from "lucide-react";
import { adminFetch, formatDateTime, formatRelativeDate } from "@/lib/admin-client";
import { useAdminToast } from "@/components/admin/AdminToast";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import StatusBadge from "@/components/admin/StatusBadge";

interface RoleOption {
  id: number;
  slug: string;
  name: string;
  description: string;
  authorityLevel: number;
}

interface PermissionOption {
  id: number;
  key: string;
  module: string;
  label: string;
}

interface AdminUserRow {
  id: number;
  name: string;
  email: string;
  status: "active" | "suspended" | "invited";
  lastLoginAt: string | null;
  createdAt: string;
  roles: { id: number; slug: string; name: string; authorityLevel: number }[];
  permissionOverrides: { permissionKey: string; granted: boolean }[];
}

interface InvitationRow {
  id: number;
  name: string;
  email: string;
  roleId: number;
  roleName: string;
  status: "pending" | "accepted" | "revoked" | "expired";
  expiresAt: string;
  createdAt: string;
}

export default function AdminUsersPage() {
  const { notify } = useAdminToast();
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [permissions, setPermissions] = useState<PermissionOption[]>([]);
  const [invitations, setInvitations] = useState<InvitationRow[]>([]);
  const [tab, setTab] = useState<"users" | "invitations">("users");
  const [loading, setLoading] = useState(true);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteForm, setInviteForm] = useState({
    name: "",
    email: "",
    roleId: "",
    expiresInHours: 48,
  });
  const [inviting, setInviting] = useState(false);
  const [lastInviteResult, setLastInviteResult] = useState<{
    emailSent: boolean;
    emailReason?: string;
    inviteUrl?: string;
    email: string;
  } | null>(null);

  const [editUser, setEditUser] = useState<AdminUserRow | null>(null);
  const [editRoleIds, setEditRoleIds] = useState<number[]>([]);
  const [savingAccess, setSavingAccess] = useState(false);

  const [revokeTarget, setRevokeTarget] = useState<InvitationRow | null>(null);
  const [revoking, setRevoking] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetch<{
        users: AdminUserRow[];
        roles: RoleOption[];
        permissions: PermissionOption[];
        invitations: InvitationRow[];
      }>("/api/admin/users/");
      setUsers(res.users || []);
      setRoles(res.roles || []);
      setPermissions(res.permissions || []);
      setInvitations(res.invitations || []);
      if (!inviteForm.roleId && res.roles.length > 0) {
        const defaultRole =
          res.roles.find((r) => r.slug === "editor") || res.roles[res.roles.length - 1];
        setInviteForm((prev) => ({ ...prev, roleId: String(defaultRole.id) }));
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to load users.", "error");
    } finally {
      setLoading(false);
    }
  }, [notify, inviteForm.roleId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleInvite(e: FormEvent) {
    e.preventDefault();
    setInviting(true);
    setLastInviteResult(null);
    try {
      const res = await adminFetch<{
        emailSent: boolean;
        emailReason?: string;
        inviteUrl?: string;
      }>("/api/admin/invitations/", {
        method: "POST",
        body: JSON.stringify({
          name: inviteForm.name.trim(),
          email: inviteForm.email.trim(),
          roleId: Number(inviteForm.roleId),
          expiresInHours: Number(inviteForm.expiresInHours) || 48,
        }),
      });
      setLastInviteResult({
        emailSent: res.emailSent,
        emailReason: res.emailReason,
        inviteUrl: res.inviteUrl,
        email: inviteForm.email.trim(),
      });
      notify(
        res.emailSent
          ? "Invitation sent by email."
          : "Invitation created. Share the one-time link securely.",
        res.emailSent ? "success" : "info",
      );
      setInviteForm((prev) => ({ ...prev, name: "", email: "" }));
      setTab("invitations");
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Invitation failed.", "error");
    } finally {
      setInviting(false);
    }
  }

  async function handleToggleSuspend(user: AdminUserRow) {
    const nextStatus = user.status === "suspended" ? "active" : "suspended";
    try {
      await adminFetch(`/api/admin/users/${user.id}/`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      notify(
        nextStatus === "suspended"
          ? `${user.name} suspended and active sessions closed.`
          : `${user.name} reactivated.`,
      );
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Update failed.", "error");
    }
  }

  async function handleSaveRoles(e: FormEvent) {
    e.preventDefault();
    if (!editUser) return;
    setSavingAccess(true);
    try {
      await adminFetch(`/api/admin/users/${editUser.id}/`, {
        method: "PATCH",
        body: JSON.stringify({ roleIds: editRoleIds }),
      });
      notify("User roles updated.");
      setEditUser(null);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Update failed.", "error");
    } finally {
      setSavingAccess(false);
    }
  }

  async function handleRevokeInvite() {
    if (!revokeTarget) return;
    setRevoking(true);
    try {
      await adminFetch(`/api/admin/invitations/${revokeTarget.id}/`, {
        method: "DELETE",
      });
      notify("Invitation revoked.");
      setRevokeTarget(null);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Revoke failed.", "error");
    } finally {
      setRevoking(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-forest">
            Users & Invitations
          </h2>
          <p className="text-sm text-muted">
            Invite authorised officials, manage role assignments, and control account status.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setLastInviteResult(null);
            setInviteOpen(true);
          }}
          className="inline-flex min-h-10 items-center gap-2 rounded-control bg-union px-4 py-2 text-sm font-semibold text-white hover:bg-forest"
        >
          <MailPlus className="h-4 w-4" />
          Invite User
        </button>
      </div>

      {lastInviteResult && !lastInviteResult.emailSent && lastInviteResult.inviteUrl ? (
        <div className="rounded-card border border-[#c78b1b]/35 bg-[#fef8eb] p-4 text-xs leading-5 text-[#754d00]">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">
                One-time invitation link for {lastInviteResult.email}
              </p>
              <p className="mt-0.5">
                {lastInviteResult.emailReason ||
                  "Email delivery is not configured, so share this single-use link directly with the recipient."}
              </p>
              <div className="mt-2.5 flex items-center gap-2">
                <input
                  readOnly
                  value={lastInviteResult.inviteUrl}
                  className="min-w-0 flex-1 rounded-control border border-[#c78b1b]/40 bg-white px-3 py-1.5 font-mono text-[11px] text-ink"
                />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(lastInviteResult.inviteUrl || "");
                    notify("Invitation link copied.");
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-control bg-forest px-3 py-1.5 text-xs font-semibold text-white hover:bg-union"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setTab("users")}
          className={`rounded-control px-4 py-2 text-xs font-semibold ${
            tab === "users"
              ? "bg-union text-white"
              : "border border-rule bg-white text-forest hover:bg-mist"
          }`}
        >
          Administrators ({users.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("invitations")}
          className={`rounded-control px-4 py-2 text-xs font-semibold ${
            tab === "invitations"
              ? "bg-union text-white"
              : "border border-rule bg-white text-forest hover:bg-mist"
          }`}
        >
          Invitations ({invitations.length})
        </button>
      </div>

      {loading ? (
        <div className="h-56 animate-pulse rounded-card border border-rule bg-white" />
      ) : tab === "users" ? (
        <div className="overflow-hidden rounded-card border border-rule bg-white">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="border-b border-rule bg-paper text-xs font-semibold uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3">Official</th>
                <th className="px-4 py-3">Roles</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Last Sign-in</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-paper/50">
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-forest">{u.name}</p>
                    <p className="text-xs text-muted">{u.email}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      {u.roles.map((r) => (
                        <span
                          key={r.id}
                          className="inline-flex items-center rounded border border-rule bg-paper px-2 py-0.5 text-[11px] font-semibold text-forest"
                        >
                          {r.name}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={u.status} />
                  </td>
                  <td className="px-4 py-3.5 text-xs text-muted">
                    {formatRelativeDate(u.lastLoginAt)}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditUser(u);
                          setEditRoleIds(u.roles.map((r) => r.id));
                        }}
                        className="inline-flex items-center gap-1 rounded-control border border-rule bg-white px-2.5 py-1 text-xs font-semibold text-forest hover:bg-mist"
                      >
                        <Shield className="h-3.5 w-3.5" />
                        Roles
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleSuspend(u)}
                        className={`inline-flex items-center gap-1 rounded-control border px-2.5 py-1 text-xs font-semibold ${
                          u.status === "suspended"
                            ? "border-union/30 bg-mist text-union"
                            : "border-rule bg-white text-muted hover:border-urgent hover:text-urgent"
                        }`}
                      >
                        {u.status === "suspended" ? (
                          <>
                            <UserCheck className="h-3.5 w-3.5" />
                            Activate
                          </>
                        ) : (
                          <>
                            <Ban className="h-3.5 w-3.5" />
                            Suspend
                          </>
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-hidden rounded-card border border-rule bg-white">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-rule bg-paper text-xs font-semibold uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3">Invitee</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Expires</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {invitations.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-sm text-muted">
                    No invitations sent yet.
                  </td>
                </tr>
              ) : (
                invitations.map((inv) => (
                  <tr key={inv.id} className="hover:bg-paper/50">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-forest">{inv.name}</p>
                      <p className="text-xs text-muted">{inv.email}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-ink">
                      {inv.roleName}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={inv.status} />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-muted">
                      {formatDateTime(inv.expiresAt)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {inv.status === "pending" ? (
                        <button
                          type="button"
                          onClick={() => setRevokeTarget(inv)}
                          className="rounded-control border border-rule px-2.5 py-1 text-xs font-semibold text-urgent hover:border-urgent hover:bg-[#fdf2f2]"
                        >
                          Revoke
                        </button>
                      ) : (
                        <span className="text-xs text-muted">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {inviteOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-forest/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleInvite}
            className="w-full max-w-md rounded-card border border-rule bg-white shadow-card"
          >
            <div className="flex items-center justify-between border-b border-rule px-6 py-4">
              <h3 className="font-display text-lg font-semibold text-forest">
                Invite Administrator
              </h3>
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="rounded p-1 text-muted hover:bg-paper"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4 p-6">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-forest">
                  Full Name
                </label>
                <input
                  required
                  value={inviteForm.name}
                  onChange={(e) =>
                    setInviteForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  className="w-full rounded-control border border-rule px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-forest">
                  Email Address
                </label>
                <input
                  required
                  type="email"
                  value={inviteForm.email}
                  onChange={(e) =>
                    setInviteForm((prev) => ({ ...prev, email: e.target.value }))
                  }
                  className="w-full rounded-control border border-rule px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    Assigned Role
                  </label>
                  <select
                    required
                    value={inviteForm.roleId}
                    onChange={(e) =>
                      setInviteForm((prev) => ({ ...prev, roleId: e.target.value }))
                    }
                    className="w-full rounded-control border border-rule bg-white px-3 py-2 text-sm"
                  >
                    {roles.map((r) => (
                      <option key={r.id} value={String(r.id)}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    Expiry (hours)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={168}
                    value={inviteForm.expiresInHours}
                    onChange={(e) =>
                      setInviteForm((prev) => ({
                        ...prev,
                        expiresInHours: Number(e.target.value),
                      }))
                    }
                    className="w-full rounded-control border border-rule px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <p className="text-[11px] leading-4 text-muted">
                Invitation tokens are single-use and stored hashed. Recipients
                cannot elevate their assigned role. ({permissions.length} permission
                controls configured across roles.)
              </p>
            </div>
            <div className="flex items-center justify-end gap-2.5 border-t border-rule bg-paper px-6 py-4">
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="inline-flex min-h-10 items-center rounded-control border border-rule bg-white px-4 text-sm font-semibold text-forest"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={inviting}
                className="inline-flex min-h-10 items-center rounded-control bg-union px-5 text-sm font-semibold text-white hover:bg-forest disabled:opacity-60"
              >
                {inviting ? "Sending..." : "Create Invitation"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {editUser ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-forest/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveRoles}
            className="w-full max-w-md rounded-card border border-rule bg-white shadow-card"
          >
            <div className="flex items-center justify-between border-b border-rule px-6 py-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-forest">
                  Manage Roles
                </h3>
                <p className="text-xs text-muted">{editUser.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditUser(null)}
                className="rounded p-1 text-muted hover:bg-paper"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-2 p-6">
              {roles.map((r) => {
                const checked = editRoleIds.includes(r.id);
                return (
                  <label
                    key={r.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-control border p-3 ${
                      checked ? "border-union bg-mist/60" : "border-rule bg-white"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setEditRoleIds((prev) =>
                          prev.includes(r.id)
                            ? prev.filter((id) => id !== r.id)
                            : [...prev, r.id],
                        )
                      }
                      className="mt-1 h-4 w-4 rounded border-rule text-union"
                    />
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-forest">{r.name}</p>
                      <p className="text-xs text-muted">{r.description}</p>
                    </div>
                    {checked ? <Check className="h-4 w-4 text-union" /> : null}
                  </label>
                );
              })}
            </div>
            <div className="flex items-center justify-end gap-2.5 border-t border-rule bg-paper px-6 py-4">
              <button
                type="button"
                onClick={() => setEditUser(null)}
                className="inline-flex min-h-10 items-center rounded-control border border-rule bg-white px-4 text-sm font-semibold text-forest"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingAccess || editRoleIds.length === 0}
                className="inline-flex min-h-10 items-center rounded-control bg-union px-5 text-sm font-semibold text-white hover:bg-forest disabled:opacity-60"
              >
                {savingAccess ? "Saving..." : "Save Roles"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        title="Revoke pending invitation?"
        description={`The invitation link sent to ${revokeTarget?.email || ""} will immediately stop working.`}
        confirmLabel="Revoke Invitation"
        destructive
        loading={revoking}
        onCancel={() => setRevokeTarget(null)}
        onConfirm={handleRevokeInvite}
      />
    </div>
  );
}
