"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { FileText, History, Pencil, Plus, Trash2, X } from "lucide-react";
import { adminFetch } from "@/lib/admin-client";
import { useAdminToast } from "@/components/admin/AdminToast";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import EmptyState from "@/components/admin/EmptyState";
import MediaPickerModal from "@/components/admin/MediaPickerModal";
import RevisionDrawer from "@/components/admin/RevisionDrawer";
import StatusBadge from "@/components/admin/StatusBadge";

interface ResourceRow {
  id: number;
  title: string;
  documentType: string;
  category: string;
  description: string;
  fileUrl: string | null;
  fileName: string | null;
  mediaAssetId: number | null;
  publishedLabel: string | null;
  status: "draft" | "published" | "scheduled" | "archived";
}

const EMPTY_FORM = {
  title: "",
  documentType: "Circular",
  category: "General",
  description: "",
  fileUrl: "",
  fileName: "",
  mediaAssetId: null as number | null,
  publishedLabel: "",
  status: "draft" as ResourceRow["status"],
};

export default function AdminResourcesPage() {
  const { notify } = useAdminToast();
  const [items, setItems] = useState<ResourceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ResourceRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [revTarget, setRevTarget] = useState<ResourceRow | null>(null);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetch<{ items: ResourceRow[] }>("/api/admin/resources/");
      setItems(res.items || []);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to load resources.", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  function openNew() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setEditorOpen(true);
  }

  function openEdit(row: ResourceRow) {
    setEditingId(row.id);
    setForm({
      title: row.title,
      documentType: row.documentType,
      category: row.category,
      description: row.description,
      fileUrl: row.fileUrl || "",
      fileName: row.fileName || "",
      mediaAssetId: row.mediaAssetId,
      publishedLabel: row.publishedLabel || "",
      status: row.status,
    });
    setEditorOpen(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        fileUrl: form.fileUrl.trim() || null,
        fileName: form.fileName.trim() || null,
        publishedLabel: form.publishedLabel.trim() || null,
      };
      if (editingId) {
        await adminFetch(`/api/admin/resources/${editingId}/`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        notify("Resource updated.");
      } else {
        await adminFetch("/api/admin/resources/", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        notify("Resource created.");
      }
      setEditorOpen(false);
      await loadItems();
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
      await adminFetch(`/api/admin/resources/${deleteTarget.id}/`, {
        method: "DELETE",
      });
      notify("Resource archived.");
      setDeleteTarget(null);
      await loadItems();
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
          <h2 className="font-display text-xl font-bold text-forest">
            Resources & Documents
          </h2>
          <p className="text-sm text-muted">
            Publish official circulars, agreements, forms, and publications.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex min-h-10 items-center gap-2 rounded-control bg-union px-4 py-2 text-sm font-semibold text-white hover:bg-forest"
        >
          <Plus className="h-4 w-4" />
          Add Resource
        </button>
      </div>

      {loading ? (
        <div className="h-48 animate-pulse rounded-card border border-rule bg-white" />
      ) : items.length === 0 ? (
        <EmptyState
          title="No resources yet"
          description="Add official circulars, constitutions, or downloadable guides."
        />
      ) : (
        <div className="overflow-hidden rounded-card border border-rule bg-white">
          <table className="w-full min-w-[660px] text-left text-sm">
            <thead className="border-b border-rule bg-paper text-xs font-semibold uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3">Document</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Date Label</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {items.map((row) => (
                <tr key={row.id} className="hover:bg-paper/50">
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-forest">{row.title}</p>
                    <p className="text-xs text-muted">
                      {row.fileUrl ? "File attached" : "No file attached yet"}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-muted">{row.documentType}</td>
                  <td className="px-4 py-3.5 text-xs text-muted">
                    {row.publishedLabel || "—"}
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
                {editingId ? "Edit Resource" : "Add Resource"}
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
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-forest">
                  Title
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, title: e.target.value }))
                  }
                  className="w-full rounded-control border border-rule px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    Document Type
                  </label>
                  <input
                    required
                    value={form.documentType}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, documentType: e.target.value }))
                    }
                    className="w-full rounded-control border border-rule px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    Category
                  </label>
                  <input
                    value={form.category}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, category: e.target.value }))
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
                        status: e.target.value as ResourceRow["status"],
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
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-forest">
                  File URL or Library Upload
                </label>
                <div className="flex gap-2">
                  <input
                    value={form.fileUrl}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, fileUrl: e.target.value }))
                    }
                    placeholder="https://... (optional)"
                    className="flex-1 rounded-control border border-rule px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-control border border-rule bg-white px-3 text-xs font-semibold text-forest hover:bg-mist"
                  >
                    <FileText className="h-4 w-4" />
                    Library
                  </button>
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-forest">
                  Display Date Label
                </label>
                <input
                  value={form.publishedLabel}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, publishedLabel: e.target.value }))
                  }
                  placeholder="e.g. Q2 2026"
                  className="w-full rounded-control border border-rule px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-forest">
                  Description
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
                {saving ? "Saving..." : "Save Resource"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      <MediaPickerModal
        open={pickerOpen}
        acceptType="document"
        onClose={() => setPickerOpen(false)}
        onSelect={(asset) =>
          setForm((prev) => ({
            ...prev,
            fileUrl: asset.url,
            fileName: asset.title || prev.fileName,
            mediaAssetId: asset.id ?? null,
          }))
        }
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Archive resource?"
        description={`"${deleteTarget?.title || ""}" will be removed from public listings.`}
        confirmLabel="Archive"
        destructive
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />

      <RevisionDrawer
        open={Boolean(revTarget)}
        entityType="resource"
        entityId={revTarget?.id ?? null}
        title={revTarget?.title || ""}
        onClose={() => setRevTarget(null)}
        onRestored={loadItems}
      />
    </div>
  );
}
