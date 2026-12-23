"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { History, Image as ImageIcon, Pencil, Plus, Trash2, X } from "lucide-react";
import { adminFetch } from "@/lib/admin-client";
import { useAdminToast } from "@/components/admin/AdminToast";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import EmptyState from "@/components/admin/EmptyState";
import MediaPickerModal from "@/components/admin/MediaPickerModal";
import RevisionDrawer from "@/components/admin/RevisionDrawer";
import StatusBadge from "@/components/admin/StatusBadge";

interface LeadershipRow {
  id: number;
  name: string;
  position: string;
  department: string | null;
  biography: string;
  photoUrl: string;
  photoAssetId: number | null;
  socialFacebook: string | null;
  socialX: string | null;
  socialLinkedIn: string | null;
  displayOrder: number;
  status: "draft" | "published" | "scheduled" | "archived";
  isActive: boolean;
}

const EMPTY_FORM = {
  name: "",
  position: "",
  department: "",
  biography: "",
  photoUrl: "/president.jpeg",
  photoAssetId: null as number | null,
  socialFacebook: "",
  socialX: "",
  socialLinkedIn: "",
  displayOrder: 0,
  status: "draft" as LeadershipRow["status"],
  isActive: true,
};

export default function AdminLeadershipPage() {
  const { notify } = useAdminToast();
  const [items, setItems] = useState<LeadershipRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<LeadershipRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [revTarget, setRevTarget] = useState<LeadershipRow | null>(null);

  const loadProfiles = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetch<{ items: LeadershipRow[] }>(
        "/api/admin/leadership/",
      );
      setItems(res.items || []);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to load leadership.", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadProfiles();
  }, [loadProfiles]);

  function openNew() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, displayOrder: items.length + 1 });
    setEditorOpen(true);
  }

  function openEdit(row: LeadershipRow) {
    setEditingId(row.id);
    setForm({
      name: row.name,
      position: row.position,
      department: row.department || "",
      biography: row.biography,
      photoUrl: row.photoUrl,
      photoAssetId: row.photoAssetId,
      socialFacebook: row.socialFacebook || "",
      socialX: row.socialX || "",
      socialLinkedIn: row.socialLinkedIn || "",
      displayOrder: row.displayOrder,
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
        department: form.department.trim() || null,
        socialFacebook: form.socialFacebook.trim() || null,
        socialX: form.socialX.trim() || null,
        socialLinkedIn: form.socialLinkedIn.trim() || null,
        displayOrder: Number(form.displayOrder) || 0,
      };
      if (editingId) {
        await adminFetch(`/api/admin/leadership/${editingId}/`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        notify("Leadership profile updated.");
      } else {
        await adminFetch("/api/admin/leadership/", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        notify("Leadership profile added.");
      }
      setEditorOpen(false);
      await loadProfiles();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Save failed.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminFetch(`/api/admin/leadership/${deleteTarget.id}/`, {
        method: "DELETE",
      });
      notify("Profile archived.");
      setDeleteTarget(null);
      await loadProfiles();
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
          <h2 className="font-display text-xl font-bold text-forest">Leadership</h2>
          <p className="text-sm text-muted">
            Manage national officers, biographies, portraits, and display order.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex min-h-10 items-center gap-2 rounded-control bg-union px-4 py-2 text-sm font-semibold text-white hover:bg-forest"
        >
          <Plus className="h-4 w-4" />
          Add Profile
        </button>
      </div>

      {loading ? (
        <div className="h-56 animate-pulse rounded-card border border-rule bg-white" />
      ) : items.length === 0 ? (
        <EmptyState
          title="No leadership profiles"
          description="Add official union leadership profiles to display on the public Leadership page."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {items.map((row) => (
            <div
              key={row.id}
              className="flex gap-4 rounded-card border border-rule bg-white p-5"
            >
              <img
                src={row.photoUrl}
                alt={row.name}
                className="h-24 w-20 shrink-0 rounded-control border border-rule object-cover object-top"
              />
              <div className="flex min-w-0 flex-1 flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wider text-union">
                        {row.position}
                      </p>
                      <h3 className="truncate font-display text-base font-bold text-forest">
                        {row.name}
                      </h3>
                    </div>
                    <StatusBadge status={row.status} />
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-muted">
                    {row.biography}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-[11px] font-medium text-muted">
                    Order #{row.displayOrder}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setRevTarget(row)}
                      className="rounded p-1.5 text-muted hover:bg-mist hover:text-union"
                      title="Revisions"
                    >
                      <History className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(row)}
                      className="rounded p-1.5 text-muted hover:bg-mist hover:text-union"
                      title="Edit"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(row)}
                      className="rounded p-1.5 text-muted hover:bg-[#fdf2f2] hover:text-urgent"
                      title="Archive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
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
            className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-card border border-rule bg-white shadow-card"
          >
            <div className="flex items-center justify-between border-b border-rule px-6 py-4">
              <h3 className="font-display text-lg font-semibold text-forest">
                {editingId ? "Edit Leadership Profile" : "Add Leadership Profile"}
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
                    Full Name
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    className="w-full rounded-control border border-rule px-3 py-2 text-sm focus:border-union focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    Position / Title
                  </label>
                  <input
                    required
                    value={form.position}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, position: e.target.value }))
                    }
                    className="w-full rounded-control border border-rule px-3 py-2 text-sm focus:border-union focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    Department (optional)
                  </label>
                  <input
                    value={form.department}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, department: e.target.value }))
                    }
                    className="w-full rounded-control border border-rule px-3 py-2 text-sm focus:border-union focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.displayOrder}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        displayOrder: Number(e.target.value),
                      }))
                    }
                    className="w-full rounded-control border border-rule px-3 py-2 text-sm focus:border-union focus:outline-none"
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
                        status: e.target.value as LeadershipRow["status"],
                      }))
                    }
                    className="w-full rounded-control border border-rule bg-white px-3 py-2 text-sm focus:border-union focus:outline-none"
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-forest">
                  Portrait Image
                </label>
                <div className="flex gap-2">
                  <input
                    required
                    value={form.photoUrl}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, photoUrl: e.target.value }))
                    }
                    className="flex-1 rounded-control border border-rule px-3 py-2 text-sm focus:border-union focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-control border border-rule bg-white px-3 text-xs font-semibold text-forest hover:bg-mist"
                  >
                    <ImageIcon className="h-4 w-4" />
                    Library
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-forest">
                  Official Biography
                </label>
                <textarea
                  required
                  rows={4}
                  value={form.biography}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, biography: e.target.value }))
                  }
                  className="w-full rounded-control border border-rule px-3 py-2 text-sm focus:border-union focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-forest">
                    Facebook URL
                  </label>
                  <input
                    value={form.socialFacebook}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        socialFacebook: e.target.value,
                      }))
                    }
                    placeholder="https://..."
                    className="w-full rounded-control border border-rule px-3 py-2 text-xs focus:border-union focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-forest">
                    X URL
                  </label>
                  <input
                    value={form.socialX}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, socialX: e.target.value }))
                    }
                    placeholder="https://..."
                    className="w-full rounded-control border border-rule px-3 py-2 text-xs focus:border-union focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-forest">
                    LinkedIn URL
                  </label>
                  <input
                    value={form.socialLinkedIn}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        socialLinkedIn: e.target.value,
                      }))
                    }
                    placeholder="https://..."
                    className="w-full rounded-control border border-rule px-3 py-2 text-xs focus:border-union focus:outline-none"
                  />
                </div>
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
                {saving ? "Saving..." : "Save Profile"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      <MediaPickerModal
        open={pickerOpen}
        acceptType="image"
        onClose={() => setPickerOpen(false)}
        onSelect={(asset) =>
          setForm((prev) => ({
            ...prev,
            photoUrl: asset.url,
            photoAssetId: asset.id ?? null,
          }))
        }
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Archive leadership profile?"
        description={`"${deleteTarget?.name || ""}" will be removed from the public Leadership page.`}
        confirmLabel="Archive"
        destructive
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />

      <RevisionDrawer
        open={Boolean(revTarget)}
        entityType="leadership"
        entityId={revTarget?.id ?? null}
        title={revTarget?.name || ""}
        onClose={() => setRevTarget(null)}
        onRestored={loadProfiles}
      />
    </div>
  );
}
