"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Copy, FileText, Trash2, Upload } from "lucide-react";
import { adminFetch, formatRelativeDate } from "@/lib/admin-client";
import { useAdminToast } from "@/components/admin/AdminToast";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import EmptyState from "@/components/admin/EmptyState";

interface MediaAssetRow {
  id: number;
  title: string;
  altText: string;
  url: string;
  resourceType: string;
  format: string | null;
  bytes: number | null;
  createdAt: string;
}

function formatBytes(bytes: number | null): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AdminMediaPage() {
  const { notify } = useAdminToast();
  const [items, setItems] = useState<MediaAssetRow[]>([]);
  const [cloudinaryConfigured, setCloudinaryConfigured] = useState(false);
  const [typeFilter, setTypeFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MediaAssetRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadMedia = useCallback(async () => {
    setLoading(true);
    try {
      const qs = typeFilter === "all" ? "" : `?type=${typeFilter}`;
      const res = await adminFetch<{
        items: MediaAssetRow[];
        cloudinaryConfigured: boolean;
      }>(`/api/admin/media/${qs}`);
      setItems(res.items || []);
      setCloudinaryConfigured(res.cloudinaryConfigured);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to load media.", "error");
    } finally {
      setLoading(false);
    }
  }, [typeFilter, notify]);

  useEffect(() => {
    loadMedia();
  }, [loadMedia]);

  async function handleUpload(fileList: FileList | null) {
    const file = fileList?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("title", file.name);
      formData.append("folder", "nucfrlanmpe");
      await adminFetch("/api/admin/media/upload/", {
        method: "POST",
        body: formData,
      });
      notify("File uploaded to Cloudinary.");
      await loadMedia();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Upload failed.", "error");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminFetch(`/api/admin/media/${deleteTarget.id}/`, {
        method: "DELETE",
      });
      notify("Media record removed.");
      setDeleteTarget(null);
      await loadMedia();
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
            Media Library
          </h2>
          <p className="text-sm text-muted">
            Upload and organise images and official documents powered by Cloudinary.
          </p>
        </div>

        <label
          className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-control px-4 py-2 text-sm font-semibold ${
            cloudinaryConfigured
              ? "bg-union text-white hover:bg-forest"
              : "cursor-not-allowed bg-rule text-muted"
          }`}
        >
          <Upload className="h-4 w-4" />
          {uploading ? "Uploading..." : "Upload File"}
          <input
            type="file"
            className="hidden"
            disabled={!cloudinaryConfigured || uploading}
            accept="image/jpeg,image/png,image/webp,image/gif,.pdf,.doc,.docx,.xls,.xlsx,.txt"
            onChange={(e) => handleUpload(e.target.files)}
          />
        </label>
      </div>

      {!cloudinaryConfigured ? (
        <div className="flex items-start gap-3 rounded-control border border-[#c78b1b]/30 bg-[#fef8eb] px-4 py-3.5 text-xs leading-5 text-[#754d00]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">Cloudinary credentials required for new uploads</p>
            <p className="mt-0.5">
              Set <strong>CLOUDINARY_CLOUD_NAME</strong>,{" "}
              <strong>CLOUDINARY_API_KEY</strong>, and{" "}
              <strong>CLOUDINARY_API_SECRET</strong> in your environment variables.
              Supported formats: JPEG, PNG, WebP, GIF (max 10 MB) and PDF, Office,
              or text documents (max 20 MB).
            </p>
          </div>
        </div>
      ) : null}

      <div className="flex items-center gap-2">
        {(["all", "image", "document"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setTypeFilter(tab)}
            className={`rounded-control px-3.5 py-1.5 text-xs font-semibold capitalize ${
              typeFilter === tab
                ? "bg-union text-white"
                : "border border-rule bg-white text-forest hover:bg-mist"
            }`}
          >
            {tab === "all" ? "All files" : `${tab}s`}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-56 animate-pulse rounded-card border border-rule bg-white" />
      ) : items.length === 0 ? (
        <EmptyState
          title="No uploaded media files yet"
          description="Uploaded images and documents will appear here so editors can reuse them across newsroom articles, leadership profiles, resources, and galleries."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {items.map((asset) => (
            <div
              key={asset.id}
              className="overflow-hidden rounded-card border border-rule bg-white"
            >
              <div className="flex aspect-[4/3] items-center justify-center bg-paper">
                {asset.resourceType === "image" ? (
                  <img
                    src={asset.url}
                    alt={asset.altText || asset.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <FileText className="h-10 w-10 text-union" />
                )}
              </div>
              <div className="p-3.5">
                <p className="truncate text-sm font-semibold text-forest">
                  {asset.title}
                </p>
                <p className="mt-0.5 text-[11px] text-muted">
                  {(asset.format || asset.resourceType).toUpperCase()}
                  {asset.bytes ? ` · ${formatBytes(asset.bytes)}` : ""} ·{" "}
                  {formatRelativeDate(asset.createdAt)}
                </p>
                <div className="mt-3 flex items-center justify-between border-t border-rule pt-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(asset.url);
                      notify("URL copied to clipboard.");
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-union hover:underline"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy URL
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(asset)}
                    className="rounded p-1 text-muted hover:bg-[#fdf2f2] hover:text-urgent"
                    title="Remove record"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove media record?"
        description={`"${deleteTarget?.title || ""}" will be removed from the library index. Ensure no published pages depend on this URL.`}
        confirmLabel="Remove"
        destructive
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
