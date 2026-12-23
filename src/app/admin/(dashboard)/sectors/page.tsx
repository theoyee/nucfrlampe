"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { History, Pencil, Plus, Trash2, X } from "lucide-react";
import { adminFetch, slugifyClient } from "@/lib/admin-client";
import { useAdminToast } from "@/components/admin/AdminToast";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import EmptyState from "@/components/admin/EmptyState";
import RevisionDrawer from "@/components/admin/RevisionDrawer";
import StatusBadge from "@/components/admin/StatusBadge";

interface Company {
  name: string;
  location: string;
  products: string;
  website?: string;
}

interface SectorRow {
  id: number;
  slug: string;
  name: string;
  icon: "flask" | "shoe" | "rubber" | "leather" | "layers";
  description: string;
  overview: string;
  activities: string[];
  companies: Company[];
  displayOrder: number;
  status: "draft" | "published" | "scheduled" | "archived";
  isActive: boolean;
}

const EMPTY_FORM = {
  name: "",
  slug: "",
  icon: "layers" as SectorRow["icon"],
  description: "",
  overview: "",
  activitiesText: "",
  companies: [] as Company[],
  displayOrder: 0,
  status: "published" as SectorRow["status"],
  isActive: true,
};

export default function AdminSectorsPage() {
  const { notify } = useAdminToast();
  const [items, setItems] = useState<SectorRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SectorRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [revTarget, setRevTarget] = useState<SectorRow | null>(null);

  const loadSectors = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetch<{ items: SectorRow[] }>("/api/admin/sectors/");
      setItems(res.items || []);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to load sectors.", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadSectors();
  }, [loadSectors]);

  function openNew() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, displayOrder: items.length + 1 });
    setEditorOpen(true);
  }

  function openEdit(row: SectorRow) {
    setEditingId(row.id);
    setForm({
      name: row.name,
      slug: row.slug,
      icon: row.icon,
      description: row.description,
      overview: row.overview,
      activitiesText: row.activities.join("\n"),
      companies: row.companies.map((c) => ({ ...c })),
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
        name: form.name.trim(),
        slug: form.slug.trim() || slugifyClient(form.name),
        icon: form.icon,
        description: form.description.trim(),
        overview: form.overview.trim(),
        activities: form.activitiesText
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean),
        companies: form.companies.filter((c) => c.name.trim() && c.location.trim()),
        displayOrder: Number(form.displayOrder) || 0,
        status: form.status,
        isActive: form.isActive,
      };
      if (editingId) {
        await adminFetch(`/api/admin/sectors/${editingId}/`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        notify("Industry sector updated.");
      } else {
        await adminFetch("/api/admin/sectors/", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        notify("Industry sector created.");
      }
      setEditorOpen(false);
      await loadSectors();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to save sector.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminFetch(`/api/admin/sectors/${deleteTarget.id}/`, {
        method: "DELETE",
      });
      notify("Industry sector archived.");
      setDeleteTarget(null);
      await loadSectors();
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
            Industry Sectors
          </h2>
          <p className="text-sm text-muted">
            Manage sector descriptions, activities, and organised company listings.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex min-h-10 items-center gap-2 rounded-control bg-union px-4 py-2 text-sm font-semibold text-white hover:bg-forest"
        >
          <Plus className="h-4 w-4" />
          Add Sector
        </button>
      </div>

      {loading ? (
        <div className="h-56 animate-pulse rounded-card border border-rule bg-white" />
      ) : items.length === 0 ? (
        <EmptyState
          title="No industry sectors"
          description="Create industry sector pages with overviews and employer directories."
        />
      ) : (
        <div className="overflow-hidden rounded-card border border-rule bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-rule bg-paper text-xs font-semibold uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3">Sector</th>
                <th className="px-4 py-3">Activities</th>
                <th className="px-4 py-3">Companies</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {items.map((row) => (
                <tr key={row.id} className="hover:bg-paper/50">
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-forest">{row.name}</p>
                    <p className="text-xs text-muted">
                      /sectors/{row.slug}/ · Order #{row.displayOrder}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-muted">
                    {row.activities.length} listed
                  </td>
                  <td className="px-4 py-3.5 text-xs text-muted">
                    {row.companies.length} listed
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
            className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-card border border-rule bg-white shadow-card"
          >
            <div className="flex items-center justify-between border-b border-rule px-6 py-4">
              <h3 className="font-display text-lg font-semibold text-forest">
                {editingId ? "Edit Industry Sector" : "New Industry Sector"}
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
                    Sector Name
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => {
                      const name = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        name,
                        slug: editingId ? prev.slug : slugifyClient(name),
                      }));
                    }}
                    className="w-full rounded-control border border-rule px-3 py-2 text-sm focus:border-union focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    URL Slug
                  </label>
                  <input
                    required
                    value={form.slug}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        slug: slugifyClient(e.target.value),
                      }))
                    }
                    className="w-full rounded-control border border-rule px-3 py-2 text-sm focus:border-union focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    Icon
                  </label>
                  <select
                    value={form.icon}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        icon: e.target.value as SectorRow["icon"],
                      }))
                    }
                    className="w-full rounded-control border border-rule bg-white px-3 py-2 text-sm"
                  >
                    <option value="flask">Chemicals (Flask)</option>
                    <option value="shoe">Footwear</option>
                    <option value="rubber">Rubber</option>
                    <option value="leather">Leather</option>
                    <option value="layers">Non-Metallic (Layers)</option>
                  </select>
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
                        status: e.target.value as SectorRow["status"],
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

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-forest">
                  Short Description
                </label>
                <input
                  required
                  value={form.description}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                  className="w-full rounded-control border border-rule px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-forest">
                  Overview
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.overview}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, overview: e.target.value }))
                  }
                  className="w-full rounded-control border border-rule px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-forest">
                  Sector Activities (one per line)
                </label>
                <textarea
                  rows={4}
                  value={form.activitiesText}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, activitiesText: e.target.value }))
                  }
                  className="w-full rounded-control border border-rule px-3 py-2 text-sm"
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-xs font-semibold text-forest">
                    Representative Companies ({form.companies.length})
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        companies: [
                          ...prev.companies,
                          { name: "", location: "", products: "", website: "" },
                        ],
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-control border border-rule bg-white px-2.5 py-1 text-xs font-semibold text-forest hover:bg-mist"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Company
                  </button>
                </div>
                <div className="space-y-2">
                  {form.companies.map((company, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 gap-2 rounded-control border border-rule bg-paper/60 p-3 sm:grid-cols-12"
                    >
                      <input
                        placeholder="Company name"
                        value={company.name}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            companies: prev.companies.map((c, i) =>
                              i === idx ? { ...c, name: e.target.value } : c,
                            ),
                          }))
                        }
                        className="rounded-control border border-rule bg-white px-2.5 py-1.5 text-xs sm:col-span-3"
                      />
                      <input
                        placeholder="Location"
                        value={company.location}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            companies: prev.companies.map((c, i) =>
                              i === idx ? { ...c, location: e.target.value } : c,
                            ),
                          }))
                        }
                        className="rounded-control border border-rule bg-white px-2.5 py-1.5 text-xs sm:col-span-3"
                      />
                      <input
                        placeholder="Products"
                        value={company.products}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            companies: prev.companies.map((c, i) =>
                              i === idx ? { ...c, products: e.target.value } : c,
                            ),
                          }))
                        }
                        className="rounded-control border border-rule bg-white px-2.5 py-1.5 text-xs sm:col-span-3"
                      />
                      <div className="flex gap-1.5 sm:col-span-3">
                        <input
                          placeholder="Website (optional)"
                          value={company.website || ""}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              companies: prev.companies.map((c, i) =>
                                i === idx ? { ...c, website: e.target.value } : c,
                              ),
                            }))
                          }
                          className="min-w-0 flex-1 rounded-control border border-rule bg-white px-2.5 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              companies: prev.companies.filter((_, i) => i !== idx),
                            }))
                          }
                          className="rounded p-1.5 text-muted hover:bg-[#fdf2f2] hover:text-urgent"
                          aria-label="Remove company"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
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
                {saving ? "Saving..." : "Save Sector"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Archive industry sector?"
        description={`"${deleteTarget?.name || ""}" will be removed from the public Sectors pages.`}
        confirmLabel="Archive"
        destructive
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />

      <RevisionDrawer
        open={Boolean(revTarget)}
        entityType="sector"
        entityId={revTarget?.id ?? null}
        title={revTarget?.name || ""}
        onClose={() => setRevTarget(null)}
        onRestored={loadSectors}
      />
    </div>
  );
}
