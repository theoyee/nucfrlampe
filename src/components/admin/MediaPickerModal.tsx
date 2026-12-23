"use client";

import { useEffect, useState } from "react";
import { Check, FileText, Image as ImageIcon, Upload, X } from "lucide-react";
import { adminFetch } from "@/lib/admin-client";
import { useAdminToast } from "./AdminToast";

export interface MediaAssetItem {
  id: number;
  title: string;
  altText: string;
  url: string;
  resourceType: string;
  format: string | null;
  mimeType: string | null;
  bytes: number | null;
  createdAt: string;
}

const EXISTING_PUBLIC_IMAGES = [
  { label: "Union Hero Banner", url: "/union-hero.webp" },
  { label: "Union Hero 2", url: "/union-hero2.webp" },
  { label: "Union Hero 3", url: "/union-hero3.png" },
  { label: "Union Hero 4", url: "/union-hero4.jpg" },
  { label: "Union Hero 5", url: "/union-hero5.jpg" },
  { label: "Union Hero 6", url: "/union-hero6.jpg" },
  { label: "Union Hero 7", url: "/union-hero7.jpg" },
  { label: "Union Hero 8", url: "/union-hero8.jpg" },
  { label: "Union News Feature", url: "/union-news.webp" },
  { label: "President Portrait", url: "/president.jpeg" },
  { label: "General Secretary Portrait", url: "/gen_sec.jpg" },
  { label: "Union Logo", url: "/logo.webp" },
];

export default function MediaPickerModal({
  open,
  acceptType = "image",
  onClose,
  onSelect,
}: {
  open: boolean;
  acceptType?: "image" | "document" | "all";
  onClose: () => void;
  onSelect: (asset: { url: string; id?: number; title?: string; mimeType?: string | null; bytes?: number | null }) => void;
}) {
  const { notify } = useAdminToast();
  const [assets, setAssets] = useState<MediaAssetItem[]>([]);
  const [cloudinaryConfigured, setCloudinaryConfigured] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [tab, setTab] = useState<"library" | "site">(
    acceptType === "document" ? "library" : "site",
  );

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    const query = acceptType === "all" ? "" : `?type=${acceptType}`;
    adminFetch<{ items: MediaAssetItem[]; cloudinaryConfigured: boolean }>(
      `/api/admin/media/${query}`,
    )
      .then((res) => {
        if (!active) return;
        setAssets(res.items || []);
        setCloudinaryConfigured(res.cloudinaryConfigured);
        if (res.items.length > 0) setTab("library");
      })
      .catch(() => {
        if (active) notify("Unable to load media library.", "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, acceptType, notify]);

  if (!open) return null;

  async function handleFileUpload(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("title", file.name);
      formData.append("folder", "nucfrlanmpe");
      const res = await adminFetch<{ asset: MediaAssetItem }>(
        "/api/admin/media/upload/",
        {
          method: "POST",
          body: formData,
        },
      );
      setAssets((prev) => [res.asset, ...prev]);
      notify("File uploaded successfully.");
      onSelect({
        url: res.asset.url,
        id: res.asset.id,
        title: res.asset.title,
        mimeType: res.asset.mimeType,
        bytes: res.asset.bytes,
      });
      onClose();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Upload failed.", "error");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-forest/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Select media asset"
    >
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-card border border-rule bg-white shadow-card">
        <div className="flex items-center justify-between border-b border-rule px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-forest">
              Media Library
            </h2>
            <p className="text-xs text-muted">
              Select an uploaded file or existing website asset.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1.5 text-muted hover:bg-paper hover:text-ink"
            aria-label="Close media picker"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule bg-paper px-5 py-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab("library")}
              className={`rounded-control px-3 py-1.5 text-xs font-semibold ${
                tab === "library"
                  ? "bg-union text-white"
                  : "border border-rule bg-white text-forest hover:bg-mist"
              }`}
            >
              Uploaded ({assets.length})
            </button>
            {acceptType !== "document" ? (
              <button
                type="button"
                onClick={() => setTab("site")}
                className={`rounded-control px-3 py-1.5 text-xs font-semibold ${
                  tab === "site"
                    ? "bg-union text-white"
                    : "border border-rule bg-white text-forest hover:bg-mist"
                }`}
              >
                Website Assets
              </button>
            ) : null}
          </div>

          <label
            className={`inline-flex cursor-pointer items-center gap-2 rounded-control px-3 py-1.5 text-xs font-semibold ${
              cloudinaryConfigured
                ? "bg-forest text-white hover:bg-union"
                : "cursor-not-allowed bg-rule text-muted"
            }`}
            title={
              cloudinaryConfigured
                ? "Upload to Cloudinary"
                : "Configure Cloudinary credentials to enable new uploads"
            }
          >
            <Upload className="h-3.5 w-3.5" />
            {uploading
              ? "Uploading..."
              : cloudinaryConfigured
                ? "Upload New"
                : "Cloudinary Not Set"}
            <input
              type="file"
              className="hidden"
              disabled={!cloudinaryConfigured || uploading}
              accept={
                acceptType === "image"
                  ? "image/jpeg,image/png,image/webp,image/gif"
                  : acceptType === "document"
                    ? ".pdf,.doc,.docx,.xls,.xlsx,.txt"
                    : "image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
              }
              onChange={(e) => handleFileUpload(e.target.files?.[0])}
            />
          </label>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {!cloudinaryConfigured ? (
            <div className="mb-4 rounded-control border border-[#c78b1b]/30 bg-[#fef8eb] px-4 py-3 text-xs leading-5 text-[#754d00]">
              Direct file uploads require Cloudinary credentials
              (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET).
              You can still select existing website assets or enter a valid
              https:// URL directly in the form.
            </div>
          ) : null}

          {loading ? (
            <p className="py-12 text-center text-sm text-muted">
              Loading media items...
            </p>
          ) : tab === "site" && acceptType !== "document" ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {EXISTING_PUBLIC_IMAGES.map((item) => (
                <button
                  key={item.url}
                  type="button"
                  onClick={() => {
                    onSelect({ url: item.url, title: item.label });
                    onClose();
                  }}
                  className="group overflow-hidden rounded-control border border-rule bg-white text-left transition-colors hover:border-union"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-paper">
                    <img
                      src={item.url}
                      alt={item.label}
                      className="h-full w-full object-cover transition-transform group-hover:scale-105"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 px-2.5 py-2">
                    <span className="truncate text-xs font-medium text-ink">
                      {item.label}
                    </span>
                    <Check className="h-3.5 w-3.5 shrink-0 text-union opacity-0 group-hover:opacity-100" />
                  </div>
                </button>
              ))}
            </div>
          ) : assets.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <ImageIcon className="h-8 w-8 text-muted" />
              <p className="mt-2 text-sm font-medium text-ink">
                No uploaded files yet
              </p>
              <p className="mt-1 text-xs text-muted">
                Files uploaded through Cloudinary will appear here for reuse.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {assets.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    onSelect({
                      url: asset.url,
                      id: asset.id,
                      title: asset.title,
                      mimeType: asset.mimeType,
                      bytes: asset.bytes,
                    });
                    onClose();
                  }}
                  className="group overflow-hidden rounded-control border border-rule bg-white text-left hover:border-union"
                >
                  <div className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden bg-paper">
                    {asset.resourceType === "image" ? (
                      <img
                        src={asset.url}
                        alt={asset.altText || asset.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <FileText className="h-8 w-8 text-union" />
                    )}
                  </div>
                  <div className="px-2.5 py-2">
                    <p className="truncate text-xs font-medium text-ink">
                      {asset.title}
                    </p>
                    <p className="text-[11px] uppercase text-muted">
                      {asset.format || asset.resourceType}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
