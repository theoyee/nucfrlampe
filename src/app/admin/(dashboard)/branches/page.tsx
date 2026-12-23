"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { History, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { adminFetch } from "@/lib/admin-client";
import { useAdminToast } from "@/components/admin/AdminToast";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import EmptyState from "@/components/admin/EmptyState";
import RevisionDrawer from "@/components/admin/RevisionDrawer";
import StatusBadge from "@/components/admin/StatusBadge";

interface BranchRow {
  id: number;
  name: string;
  state: string;
  town: string;
  sectorSlug: string | null;
  address: string;
  phone: string | null;
  email: string | null;
  description: string;
  status: "draft" | "published" | "scheduled" | "archived";
  isActive: boolean;
}

const EMPTY_FORM = {
  name: "",
  state: "",
  town: "",
  sectorSlug: "",
  address: "",
  phone: "",
  email: "",
  description: "",
  status: "draft" as BranchRow["status"],
  isActive: true,
};

export default function AdminBranchesPage() {
  const { notify } = useAdminToast();
  const [items, setItems] = useState<BranchRow[]>([]);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<BranchRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [revTarget, setRevTarget] = useState<BranchRow | null>(null);

  const loadBranches = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ status: statusFilter });
      if (q.trim()) params.set("q", q.trim());
      const res = await adminFetch<{ items: BranchRow[] }>(
        `/api/admin/branches/?${params.toString()}`,
      );
      setItems(res.items || []);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to load branches.", "error");
    } finally {
      setLoading(false);
    }
  }, [q, statusFilter, notify]);

  useEffect(() => {
    loadBranches();
  }, [loadBranches]);

  function openNew() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setEditorOpen(true);
  }

  function openEdit(row: BranchRow) {
    setEditingId(row.id);
    setForm({
      name: row.name,
      state: row.state,
      town: row.town,
      sectorSlug: row.sectorSlug || "",
      address: row.address,
      phone: row.phone || "",
      email: row.email || "",
      description: row.description,
      status: row.status,
      isActive: row.isActive,
    });
    setEditorOpen(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        sectorSlug: form.sectorSlug.trim() || null,
        phone: form.phone.trim() || null,
        email: form.email.trim() || null,
      };
      if (editingId) {
        await adminFetch(`/api/admin/branches/${editingId}/`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        notify("Branch updated.");
      } else {
        await adminFetch("/api/admin/branches/", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        notify("Branch added.");
      }
      setEditorOpen(false);
      await loadBranches();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to save branch.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminFetch(`/api/admin/branches/${deleteTarget.id}/`, {
        method: "DELETE",
      });
      notify("Branch archived.");
      setDeleteTarget(null);
      await loadBranches();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Delete failed.", "error");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-forest">Branches</h2>
          <p className="text-sm text-muted">
            Publish verified union branch records to power the public Branch Finder.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex min-h-10 items-center gap-2 rounded-control bg-union px-4 py-2 text-sm font-semibold text-white hover:bg-forest"
        >
          <Plus className="h-4 w-4" />
          Add Branch
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-card border border-rule bg-white p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, state, or town..."
            className="w-full rounded-control border border-rule bg-white py-2 pr-3 pl-9 text-sm focus:border-union focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-control border border-rule bg-white px-3 py-2 text-sm"
        >
          <option value="all">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {loading ? (
        <div className="h-48 animate-pulse rounded-card border border-rule bg-white" />
      ) : items.length === 0 ? (
        <EmptyState
          title="No branch records yet"
          description="Only verified branches added and published here will appear in the public Branch Finder."
          action={
            <button
              type="button"
              onClick={openNew}
              className="inline-flex min-h-10 items-center gap-2 rounded-control bg-union px-4 py-2 text-sm font-semibold text-white hover:bg-forest"
            >
              <Plus className="h-4 w-4" />
              Add Branch Record
            </button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-card border border-rule bg-white">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-rule bg-paper text-xs font-semibold uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3">Branch</th>
                <th className="px-4 py-3">State / Town</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {items.map((row) => (
                <tr key={row.id} className="hover:bg-paper/50">
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-forest">{row.name}</p>
                    <p className="text-xs text-muted">{row.address || "—"}</p>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-muted">
                    {row.state}
                    {row.town ? `, ${row.town}` : ""}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-muted">
                    {[row.phone, row.email].filter(Boolean).join(" · ") || "—"}
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setRevTarget(row)}
                        className="rounded p-1.5 text-muted hover:bg-mist hover:text-union"
                      >
                        <History className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(row)}
                        className="rounded p-1.5 text-muted hover:bg-mist hover:text-union"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(row)}
                        className="rounded p-1.5 text-muted hover:bg-[#fdf2f2] hover:text-urgent"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editorOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-forest/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSave}
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-card border border-rule bg-white shadow-card"
          >
            <div className="flex items-center justify-between border-b border-rule px-6 py-4">
              <h3 className="font-display text-lg font-semibold text-forest">
                {editingId ? "Edit Branch" : "Add Branch"}
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="rounded p-1 text-muted hover:bg-paper"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    Branch Name
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    className="w-full rounded-control border border-rule px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        status: e.target.value as BranchRow["status"],
                      }))
                    }
                    className="w-full rounded-control border border-rule bg-white px-3 py-2 text-sm"
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    State
                  </label>
                  <input
                    required
                    value={form.state}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, state: e.target.value }))
                    }
                    className="w-full rounded-control border border-rule px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    Town / Industrial Area
                  </label>
                  <input
                    value={form.town}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, town: e.target.value }))
                    }
                    className="w-full rounded-control border border-rule px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-forest">
                  Address
                </label>
                <input
                  value={form.address}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, address: e.target.value }))
                  }
                  className="w-full rounded-control border border-rule px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    Phone (optional)
                  </label>
                  <input
                    value={form.phone}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    className="w-full rounded-control border border-rule px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    Email (optional)
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, email: e.target.value }))
                    }
                    className="w-full rounded-control border border-rule px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-forest">
                  Notes / Description
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                  className="w-full rounded-control border border-rule px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 border-t border-rule bg-paper px-6 py-4">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="inline-flex min-h-10 items-center rounded-control border border-rule bg-white px-4 text-sm font-semibold text-forest"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-10 items-center rounded-control bg-union px-5 text-sm font-semibold text-white hover:bg-forest disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Branch"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Archive branch record?"
        description={`"${deleteTarget?.name || ""}" will be removed from the public Branch Finder.`}
        confirmLabel="Archive"
        destructive
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />

      <RevisionDrawer
        open={Boolean(revTarget)}
        entityType="branch"
        entityId={revTarget?.id ?? null}
        title={revTarget?.name || ""}
        onClose={() => setRevTarget(null)}
        onRestored={loadBranches}
      />
    </div>
  );
}
