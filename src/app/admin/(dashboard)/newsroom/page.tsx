"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ExternalLink,
  History,
  Image as ImageIcon,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  adminFetch,
  formatRelativeDate,
  slugifyClient,
} from "@/lib/admin-client";
import { useAdminToast } from "@/components/admin/AdminToast";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import EmptyState from "@/components/admin/EmptyState";
import MediaPickerModal from "@/components/admin/MediaPickerModal";
import Pagination from "@/components/admin/Pagination";
import RevisionDrawer from "@/components/admin/RevisionDrawer";
import RichTextEditor from "@/components/admin/RichTextEditor";
import StatusBadge from "@/components/admin/StatusBadge";

interface Category {
  id: number;
  name: string;
  slug: string;
}

interface ArticleRow {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  categoryId: number | null;
  categoryName: string | null;
  authorName: string;
  featuredImageUrl: string;
  featuredImageAssetId: number | null;
  isFeatured: boolean;
  status: "draft" | "published" | "scheduled" | "archived";
  publishedLabel: string | null;
  scheduledFor: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  updatedAt: string;
}

const EMPTY_FORM = {
  title: "",
  slug: "",
  excerpt: "",
  body: "",
  categoryId: "",
  authorName: "NUCFRLANMPE National Secretariat",
  featuredImageUrl: "/union-news.webp",
  featuredImageAssetId: null as number | null,
  isFeatured: false,
  status: "draft" as ArticleRow["status"],
  publishedLabel: "",
  scheduledFor: "",
  seoTitle: "",
  seoDescription: "",
};

export default function AdminNewsroomPage() {
  const { notify } = useAdminToast();
  const [items, setItems] = useState<ArticleRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ArticleRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [revTarget, setRevTarget] = useState<ArticleRow | null>(null);

  const loadArticles = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: "15",
        status: statusFilter,
        categoryId: categoryFilter,
      });
      if (q.trim()) params.set("q", q.trim());
      const res = await adminFetch<{
        items: ArticleRow[];
        total: number;
        categories: Category[];
      }>(`/api/admin/articles/?${params.toString()}`);
      setItems(res.items || []);
      setTotal(res.total || 0);
      setCategories(res.categories || []);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to load articles.", "error");
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, categoryFilter, q, notify]);

  useEffect(() => {
    loadArticles();
  }, [loadArticles]);

  function openNew() {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      categoryId: categories[0] ? String(categories[0].id) : "",
    });
    setEditorOpen(true);
  }

  function openEdit(row: ArticleRow) {
    setEditingId(row.id);
    setForm({
      title: row.title,
      slug: row.slug,
      excerpt: row.excerpt,
      body: row.body,
      categoryId: row.categoryId ? String(row.categoryId) : "",
      authorName: row.authorName,
      featuredImageUrl: row.featuredImageUrl || "/union-news.webp",
      featuredImageAssetId: row.featuredImageAssetId,
      isFeatured: row.isFeatured,
      status: row.status,
      publishedLabel: row.publishedLabel || "",
      scheduledFor: row.scheduledFor ? row.scheduledFor.slice(0, 16) : "",
      seoTitle: row.seoTitle || "",
      seoDescription: row.seoDescription || "",
    });
    setEditorOpen(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        slug: form.slug.trim() || slugifyClient(form.title),
        excerpt: form.excerpt.trim(),
        body: form.body.trim(),
        categoryId: form.categoryId ? Number(form.categoryId) : null,
        authorName: form.authorName.trim(),
        featuredImageUrl: form.featuredImageUrl.trim() || "/union-news.webp",
        featuredImageAssetId: form.featuredImageAssetId,
        isFeatured: form.isFeatured,
        status: form.status,
        publishedLabel: form.publishedLabel.trim() || null,
        scheduledFor:
          form.status === "scheduled" && form.scheduledFor
            ? new Date(form.scheduledFor).toISOString()
            : null,
        seoTitle: form.seoTitle.trim() || null,
        seoDescription: form.seoDescription.trim() || null,
      };
      if (editingId) {
        await adminFetch(`/api/admin/articles/${editingId}/`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        notify("Article updated.");
      } else {
        await adminFetch("/api/admin/articles/", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        notify("Article created.");
      }
      setEditorOpen(false);
      await loadArticles();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to save article.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminFetch(`/api/admin/articles/${deleteTarget.id}/`, {
        method: "DELETE",
      });
      notify("Article archived and removed from newsroom.");
      setDeleteTarget(null);
      await loadArticles();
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
          <h2 className="font-display text-xl font-bold text-forest">Newsroom</h2>
          <p className="text-sm text-muted">
            Create, review, schedule, and publish official union articles and statements.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex min-h-10 items-center gap-2 rounded-control bg-union px-4 py-2 text-sm font-semibold text-white hover:bg-forest"
        >
          <Plus className="h-4 w-4" />
          New Article
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-card border border-rule bg-white p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setPage(1);
              setQ(e.target.value);
            }}
            placeholder="Search articles by title, author, or slug..."
            className="w-full rounded-control border border-rule bg-white py-2 pr-3 pl-9 text-sm text-ink focus:border-union focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setPage(1);
            setStatusFilter(e.target.value);
          }}
          className="rounded-control border border-rule bg-white px-3 py-2 text-sm text-ink focus:border-union focus:outline-none"
        >
          <option value="all">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="scheduled">Scheduled</option>
          <option value="archived">Archived</option>
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => {
            setPage(1);
            setCategoryFilter(e.target.value);
          }}
          className="rounded-control border border-rule bg-white px-3 py-2 text-sm text-ink focus:border-union focus:outline-none"
        >
          <option value="all">All categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={String(cat.id)}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-card border border-rule bg-white" />
      ) : items.length === 0 ? (
        <EmptyState
          title="No articles found"
          description="Try adjusting your search or create a new draft article for the newsroom."
          action={
            <button
              type="button"
              onClick={openNew}
              className="inline-flex min-h-10 items-center gap-2 rounded-control bg-union px-4 py-2 text-sm font-semibold text-white hover:bg-forest"
            >
              <Plus className="h-4 w-4" />
              Create First Article
            </button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-card border border-rule bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-rule bg-paper text-xs font-semibold uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Updated</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {items.map((row) => (
                  <tr key={row.id} className="hover:bg-paper/50">
                    <td className="px-4 py-3.5">
                      <div className="flex items-start gap-3">
                        <img
                          src={row.featuredImageUrl || "/union-news.webp"}
                          alt=""
                          className="h-10 w-14 shrink-0 rounded border border-rule object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-forest">
                            {row.title}
                          </p>
                          <p className="truncate text-xs text-muted">
                            /{row.slug}/ · {row.authorName}
                            {row.isFeatured ? " · Featured" : ""}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-muted">
                      {row.categoryName || "Uncategorised"}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-muted">
                      {formatRelativeDate(row.updatedAt)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/newsroom/${row.slug}/?preview=1`}
                          target="_blank"
                          className="rounded p-1.5 text-muted hover:bg-mist hover:text-union"
                          title="Preview"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setRevTarget(row)}
                          className="rounded p-1.5 text-muted hover:bg-mist hover:text-union"
                          title="Revision history"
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
                          title="Archive & delete"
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
          <Pagination
            page={page}
            pageSize={15}
            total={total}
            onPageChange={setPage}
          />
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
                {editingId ? "Edit Article" : "New Article"}
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="rounded p-1 text-muted hover:bg-paper hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    Title
                  </label>
                  <input
                    required
                    value={form.title}
                    onChange={(e) => {
                      const title = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        title,
                        slug: editingId ? prev.slug : slugifyClient(title),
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

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-forest">
                  Summary / Excerpt
                </label>
                <textarea
                  required
                  rows={2}
                  value={form.excerpt}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, excerpt: e.target.value }))
                  }
                  className="w-full rounded-control border border-rule px-3 py-2 text-sm focus:border-union focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-forest">
                  Article Body
                </label>
                <RichTextEditor
                  value={form.body}
                  onChange={(body) => setForm((prev) => ({ ...prev, body }))}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    Category
                  </label>
                  <select
                    value={form.categoryId}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, categoryId: e.target.value }))
                    }
                    className="w-full rounded-control border border-rule bg-white px-3 py-2 text-sm focus:border-union focus:outline-none"
                  >
                    <option value="">Uncategorised</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={String(cat.id)}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    Publishing Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        status: e.target.value as ArticleRow["status"],
                      }))
                    }
                    className="w-full rounded-control border border-rule bg-white px-3 py-2 text-sm focus:border-union focus:outline-none"
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="scheduled">Scheduled</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    Author
                  </label>
                  <input
                    required
                    value={form.authorName}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, authorName: e.target.value }))
                    }
                    className="w-full rounded-control border border-rule px-3 py-2 text-sm focus:border-union focus:outline-none"
                  />
                </div>
              </div>

              {form.status === "scheduled" ? (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    Scheduled Publish Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={form.scheduledFor}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, scheduledFor: e.target.value }))
                    }
                    className="w-full max-w-xs rounded-control border border-rule px-3 py-2 text-sm focus:border-union focus:outline-none"
                  />
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    Featured Image
                  </label>
                  <div className="flex gap-2">
                    <input
                      value={form.featuredImageUrl}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          featuredImageUrl: e.target.value,
                        }))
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
                    Display Date Label (optional)
                  </label>
                  <input
                    value={form.publishedLabel}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        publishedLabel: e.target.value,
                      }))
                    }
                    placeholder="e.g. April 2026"
                    className="w-full rounded-control border border-rule px-3 py-2 text-sm focus:border-union focus:outline-none"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-sm font-medium text-forest">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, isFeatured: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-rule text-union"
                />
                Feature this article on the homepage and featured news page
              </label>

              <div className="grid grid-cols-1 gap-4 rounded-control border border-rule bg-paper/60 p-4 md:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    SEO Title (optional)
                  </label>
                  <input
                    value={form.seoTitle}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, seoTitle: e.target.value }))
                    }
                    className="w-full rounded-control border border-rule bg-white px-3 py-2 text-sm focus:border-union focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-forest">
                    SEO Description (optional)
                  </label>
                  <input
                    value={form.seoDescription}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        seoDescription: e.target.value,
                      }))
                    }
                    className="w-full rounded-control border border-rule bg-white px-3 py-2 text-sm focus:border-union focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-rule bg-paper px-6 py-4">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="inline-flex min-h-10 items-center rounded-control border border-rule bg-white px-4 text-sm font-semibold text-forest hover:bg-mist"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-10 items-center rounded-control bg-union px-5 text-sm font-semibold text-white hover:bg-forest disabled:opacity-60"
              >
                {saving ? "Saving..." : editingId ? "Save Changes" : "Create Article"}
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
            featuredImageUrl: asset.url,
            featuredImageAssetId: asset.id ?? null,
          }))
        }
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Archive this article?"
        description={`"${deleteTarget?.title || ""}" will be removed from the public newsroom and marked archived.`}
        confirmLabel="Archive & Remove"
        destructive
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />

      <RevisionDrawer
        open={Boolean(revTarget)}
        entityType="article"
        entityId={revTarget?.id ?? null}
        title={revTarget?.title || ""}
        onClose={() => setRevTarget(null)}
        onRestored={loadArticles}
      />
    </div>
  );
}
