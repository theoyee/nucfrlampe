"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  History,
  Image as ImageIcon,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { adminFetch, slugifyClient } from "@/lib/admin-client";
import { useAdminToast } from "@/components/admin/AdminToast";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import EmptyState from "@/components/admin/EmptyState";
import MediaPickerModal from "@/components/admin/MediaPickerModal";
import RevisionDrawer from "@/components/admin/RevisionDrawer";
import StatusBadge from "@/components/admin/StatusBadge";

interface SlideRow {
  id: number;
  slideKey: string;
  kicker: string;
  titleLines: string[];
  copy: string;
  ctaLabel: string;
  ctaHref: string;
  photoUrl: string;
  mobilePhotoUrl: string;
  position: string;
  mobilePosition: string;
  altText: string;
  displayOrder: number;
  status: "draft" | "published" | "scheduled" | "archived";
  isActive: boolean;
}

const EMPTY_FORM = {
  slideKey: "",
  kicker: "",
  titleLinesText: "",
  copy: "",
  ctaLabel: "Learn more",
  ctaHref: "/about/",
  photoUrl: "/union-hero.webp",
  mobilePhotoUrl: "/union-hero-mobile.webp",
  position: "center 30%",
  mobilePosition: "center 20%",
  altText: "",
  displayOrder: 0,
  status: "published" as SlideRow["status"],
  isActive: true,
};

export default function AdminHomepagePage() {
  const { notify } = useAdminToast();
  const [items, setItems] = useState<SlideRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [pickerTarget, setPickerTarget] = useState<"desktop" | "mobile" | null>(
    null,
  );
  const [deleteTarget, setDeleteTarget] = useState<SlideRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [revTarget, setRevTarget] = useState<SlideRow | null>(null);

  const loadSlides = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetch<{ items: SlideRow[] }>(
        "/api/admin/homepage-slides/",
      );
      setItems(res.items || []);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to load slides.", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadSlides();
  }, [loadSlides]);

  function openNew() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, displayOrder: items.length + 1 });
    setEditorOpen(true);
  }

  function openEdit(row: SlideRow) {
    setEditingId(row.id);
    setForm({
      slideKey: row.slideKey,
      kicker: row.kicker,
      titleLinesText: row.titleLines.join("\n"),
      copy: row.copy,
      ctaLabel: row.ctaLabel,
      ctaHref: row.ctaHref,
      photoUrl: row.photoUrl,
      mobilePhotoUrl: row.mobilePhotoUrl,
      position: row.position,
      mobilePosition: row.mobilePosition,
      altText: row.altText,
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
      const titleLines = form.titleLinesText
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      const payload = {
        slideKey: form.slideKey.trim() || slugifyClient(form.kicker),
        kicker: form.kicker.trim(),
        titleLines,
        copy: form.copy.trim(),
        ctaLabel: form.ctaLabel.trim(),
        ctaHref: form.ctaHref.trim(),
        photoUrl: form.photoUrl.trim(),
        mobilePhotoUrl: form.mobilePhotoUrl.trim(),
        position: form.position.trim() || "center 30%",
        mobilePosition: form.mobilePosition.trim() || "center 20%",
        altText: form.altText.trim(),
        displayOrder: Number(form.displayOrder) || 0,
        status: form.status,
        isActive: form.isActive,
      };
      if (editingId) {
        await adminFetch(`/api/admin/homepage-slides/${editingId}/`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        notify("Hero slide updated.");
      } else {
        await adminFetch("/api/admin/homepage-slides/", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        notify("Hero slide created.");
      }
      setEditorOpen(false);
      await loadSlides();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to save slide.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminFetch(`/api/admin/homepage-slides/${deleteTarget.id}/`, {
        method: "DELETE",
      });
      notify("Slide archived.");
      setDeleteTarget(null);
      await loadSlides();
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
            Homepage Management
          </h2>
          <p className="text-sm text-muted">
            Manage hero banner slides, headlines, focal framing, and calls to action.
            Featured news stories are toggled in{" "}
            <Link href="/admin/newsroom/" className="font-semibold text-union hover:underline">
              Newsroom
            </Link>
            .
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex min-h-10 items-center gap-2 rounded-control bg-union px-4 py-2 text-sm font-semibold text-white hover:bg-forest"
        >
          <Plus className="h-4 w-4" />
          Add Hero Slide
        </button>
      </div>

      {loading ? (
        <div className="h-56 animate-pulse rounded-card border border-rule bg-white" />
      ) : items.length === 0 ? (
        <EmptyState
          title="No hero slides found"
          description="Add homepage hero slides to showcase union priorities."
        />
      ) : (
        <div className="space-y-3">
          {items.map((row) => (
            <div
              key={row.id}
              className="flex flex-col gap-4 rounded-card border border-rule bg-white p-4 sm:flex-row sm:items-center"
            >
              <img
                src={row.photoUrl}
                alt={row.altText}
                className="h-24 w-full shrink-0 rounded-control border border-rule object-cover sm:w-44"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-union">
                    {row.kicker}
                  </span>
                  <StatusBadge status={row.status} />
                  <span className="text-[11px] text-muted">Order #{row.displayOrder}</span>
                </div>
                <h3 className="mt-1 font-display text-lg font-bold text-forest">
                  {row.titleLines.join(" ")}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs text-muted">{row.copy}</p>
                <p className="mt-1 text-[11px] text-muted">
                  CTA: <strong>{row.ctaLabel}</strong> → {row.ctaHref}
                </p>
              </div>
              <div className="flex items-center gap-1 self-end sm:self-center">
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
            className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-card border border-rule bg-white shadow-card"
          >
            <div className="flex items-center justify-between border-b border-rule px-6 py-4">
              <h3 className="font-display text-lg font-semibold text-forest">
                {editingId ? "Edit Hero Slide" : "New Hero Slide"}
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
                    Kicker Label
                  </label>
                  <input
                    required
                    value={form.kicker}
                    onChange={(e) => {
                      const kicker = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        kicker,
                        slideKey: editingId ? prev.slideKey : slugifyClient(kicker),
                      }));
                    }}
                    className="w-full rounded-control border border-rule px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    Slide Key (slug)
                  </label>
                  <input
                    required
                    value={form.slideKey}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        slideKey: slugifyClient(e.target.value),
                      }))
                    }
                    className="w-full rounded-control border border-rule px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-forest">
                  Headline Lines (1–3 lines, one per line)
                </label>
                <textarea
                  required
                  rows={2}
                  value={form.titleLinesText}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, titleLinesText: e.target.value }))
                  }
                  className="w-full rounded-control border border-rule px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-forest">
                  Supporting Copy
                </label>
                <textarea
                  required
                  rows={2}
                  value={form.copy}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, copy: e.target.value }))
                  }
                  className="w-full rounded-control border border-rule px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    CTA Button Label
                  </label>
                  <input
                    required
                    value={form.ctaLabel}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, ctaLabel: e.target.value }))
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
                        status: e.target.value as SlideRow["status"],
                      }))
                    }
                    className="w-full rounded-control border border-rule bg-white px-3 py-2 text-sm"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    CTA Destination Path or URL
                  </label>
                  <input
                    required
                    value={form.ctaHref}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, ctaHref: e.target.value }))
                    }
                    className="w-full rounded-control border border-rule px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    Image Alt Text
                  </label>
                  <input
                    required
                    value={form.altText}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, altText: e.target.value }))
                    }
                    className="w-full rounded-control border border-rule px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    Desktop Image URL
                  </label>
                  <div className="flex gap-2">
                    <input
                      required
                      value={form.photoUrl}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, photoUrl: e.target.value }))
                      }
                      className="flex-1 rounded-control border border-rule px-3 py-2 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setPickerTarget("desktop")}
                      className="inline-flex shrink-0 items-center gap-1 rounded-control border border-rule bg-white px-2.5 text-xs font-semibold text-forest hover:bg-mist"
                    >
                      <ImageIcon className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    Mobile Image URL
                  </label>
                  <div className="flex gap-2">
                    <input
                      required
                      value={form.mobilePhotoUrl}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          mobilePhotoUrl: e.target.value,
                        }))
                      }
                      className="flex-1 rounded-control border border-rule px-3 py-2 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setPickerTarget("mobile")}
                      className="inline-flex shrink-0 items-center gap-1 rounded-control border border-rule bg-white px-2.5 text-xs font-semibold text-forest hover:bg-mist"
                    >
                      <ImageIcon className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    Desktop Focal Position
                  </label>
                  <input
                    value={form.position}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, position: e.target.value }))
                    }
                    className="w-full rounded-control border border-rule px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    Mobile Focal Position
                  </label>
                  <input
                    value={form.mobilePosition}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        mobilePosition: e.target.value,
                      }))
                    }
                    className="w-full rounded-control border border-rule px-3 py-2 text-sm"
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
                {saving ? "Saving..." : "Save Slide"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      <MediaPickerModal
        open={pickerTarget !== null}
        acceptType="image"
        onClose={() => setPickerTarget(null)}
        onSelect={(asset) => {
          if (pickerTarget === "desktop") {
            setForm((prev) => ({ ...prev, photoUrl: asset.url }));
          } else if (pickerTarget === "mobile") {
            setForm((prev) => ({ ...prev, mobilePhotoUrl: asset.url }));
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Archive hero slide?"
        description={`"${deleteTarget?.kicker || ""}" will be removed from the homepage carousel.`}
        confirmLabel="Archive"
        destructive
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />

      <RevisionDrawer
        open={Boolean(revTarget)}
        entityType="homepage_slide"
        entityId={revTarget?.id ?? null}
        title={revTarget?.kicker || ""}
        onClose={() => setRevTarget(null)}
        onRestored={loadSlides}
      />
    </div>
  );
}
