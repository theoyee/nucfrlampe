"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Image as ImageIcon, Pencil, Plus, Trash2, X } from "lucide-react";
import { adminFetch } from "@/lib/admin-client";
import { useAdminToast } from "@/components/admin/AdminToast";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import EmptyState from "@/components/admin/EmptyState";
import MediaPickerModal from "@/components/admin/MediaPickerModal";
import StatusBadge from "@/components/admin/StatusBadge";

interface GalleryRow {
  id: number;
  title: string;
  caption: string;
  category: string;
  imageUrl: string;
  mediaAssetId: number | null;
  displayOrder: number;
  status: "draft" | "published" | "scheduled" | "archived";
}

const EMPTY_FORM = {
  title: "",
  caption: "",
  category: "General",
  imageUrl: "/union-hero.webp",
  mediaAssetId: null as number | null,
  displayOrder: 0,
  status: "draft" as GalleryRow["status"],
};

export default function AdminGalleryPage() {
  const { notify } = useAdminToast();
  const [items, setItems] = useState<GalleryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<GalleryRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetch<{ items: GalleryRow[] }>("/api/admin/gallery/");
      setItems(res.items || []);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to load gallery.", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  function openNew() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, displayOrder: items.length + 1 });
    setEditorOpen(true);
  }

  function openEdit(row: GalleryRow) {
    setEditingId(row.id);
    setForm({
      title: row.title,
      caption: row.caption,
      category: row.category,
      imageUrl: row.imageUrl,
      mediaAssetId: row.mediaAssetId,
      displayOrder: row.displayOrder,
      status: row.status,
    });
    setEditorOpen(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, displayOrder: Number(form.displayOrder) || 0 };
      if (editingId) {
        await adminFetch(`/api/admin/gallery/${editingId}/`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        notify("Gallery item updated.");
      } else {
        await adminFetch("/api/admin/gallery/", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        notify("Gallery item added.");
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
      await adminFetch(`/api/admin/gallery/${deleteTarget.id}/`, {
        method: "DELETE",
      });
      notify("Gallery item archived.");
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
          <h2 className="font-display text-xl font-bold text-forest">Gallery</h2>
          <p className="text-sm text-muted">
            Curate official union photographs, captions, and event highlights.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex min-h-10 items-center gap-2 rounded-control bg-union px-4 py-2 text-sm font-semibold text-white hover:bg-forest"
        >
          <Plus className="h-4 w-4" />
          Add Image
        </button>
      </div>

      {loading ? (
        <div className="h-56 animate-pulse rounded-card border border-rule bg-white" />
      ) : items.length === 0 ? (
        <EmptyState
          title="No gallery images yet"
          description="Add photographs from congresses, trainings, and workplace visits."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((row) => (
            <div
              key={row.id}
              className="overflow-hidden rounded-card border border-rule bg-white"
            >
              <div className="aspect-[16/10] w-full bg-paper">
                <img
                  src={row.imageUrl}
                  alt={row.title}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="truncate text-sm font-semibold text-forest">
                    {row.title}
                  </h3>
                  <StatusBadge status={row.status} />
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-muted">
                  {row.caption || row.category}
                </p>
                <div className="mt-3 flex items-center justify-between border-t border-rule pt-3">
                  <span className="text-[11px] text-muted">
                    {row.category} · #{row.displayOrder}
                  </span>
                  <div className="flex items-center gap-1">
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
            className="flex w-full max-w-lg flex-col overflow-hidden rounded-card border border-rule bg-white shadow-card"
          >
            <div className="flex items-center justify-between border-b border-rule px-6 py-4">
              <h3 className="font-display text-lg font-semibold text-forest">
                {editingId ? "Edit Gallery Item" : "Add Gallery Item"}
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="rounded p-1 text-muted hover:bg-paper"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4 p-6">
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
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-forest">
                  Image URL
                </label>
                <div className="flex gap-2">
                  <input
                    required
                    value={form.imageUrl}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, imageUrl: e.target.value }))
                    }
                    className="flex-1 rounded-control border border-rule px-3 py-2 text-sm"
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
              <div className="grid grid-cols-3 gap-3">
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
                    Order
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
                        status: e.target.value as GalleryRow["status"],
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
                  Caption
                </label>
                <textarea
                  rows={2}
                  value={form.caption}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, caption: e.target.value }))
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
                {saving ? "Saving..." : "Save Image"}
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
            imageUrl: asset.url,
            mediaAssetId: asset.id ?? null,
          }))
        }
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Archive gallery item?"
        description={`"${deleteTarget?.title || ""}" will be removed from the gallery.`}
        confirmLabel="Archive"
        destructive
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
