"use client";

import { useEffect, useState } from "react";
import { History, RotateCcw, X } from "lucide-react";
import { adminFetch, formatDateTime } from "@/lib/admin-client";
import { useAdminToast } from "./AdminToast";

interface RevisionRecord {
  id: number;
  entityType: string;
  entityId: number;
  note: string;
  createdAt: string;
  actorEmail: string | null;
  actorName: string | null;
}

export default function RevisionDrawer({
  open,
  entityType,
  entityId,
  title,
  onClose,
  onRestored,
}: {
  open: boolean;
  entityType: string;
  entityId: number | null;
  title: string;
  onClose: () => void;
  onRestored: () => void;
}) {
  const { notify } = useAdminToast();
  const [items, setItems] = useState<RevisionRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [restoringId, setRestoringId] = useState<number | null>(null);

  useEffect(() => {
    if (!open || !entityId) return;
    let active = true;
    setLoading(true);
    adminFetch<{ items: RevisionRecord[] }>(
      `/api/admin/revisions/?entityType=${encodeURIComponent(entityType)}&entityId=${entityId}`,
    )
      .then((res) => {
        if (active) setItems(res.items || []);
      })
      .catch((err) => {
        if (active) {
          notify(
            err instanceof Error ? err.message : "Failed to load revisions.",
            "error",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, entityType, entityId, notify]);

  if (!open || !entityId) return null;

  async function handleRestore(revisionId: number) {
    setRestoringId(revisionId);
    try {
      await adminFetch("/api/admin/revisions/", {
        method: "POST",
        body: JSON.stringify({ revisionId }),
      });
      notify("Previous version restored.");
      onRestored();
      onClose();
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Unable to restore revision.",
        "error",
      );
    } finally {
      setRestoringId(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-forest/40"
      role="dialog"
      aria-modal="true"
      aria-label="Revision history"
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-rule bg-white shadow-card">
        <div className="flex items-center justify-between border-b border-rule px-5 py-4">
          <div className="flex items-center gap-2.5">
            <History className="h-5 w-5 text-union" />
            <div>
              <h2 className="font-display text-base font-semibold text-forest">
                Revision History
              </h2>
              <p className="truncate text-xs text-muted">{title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-muted hover:bg-paper hover:text-ink"
            aria-label="Close revision history"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <p className="py-10 text-center text-sm text-muted">
              Loading saved revisions...
            </p>
          ) : items.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">
              No saved revisions exist for this item yet.
            </p>
          ) : (
            <ul className="space-y-3">
              {items.map((rev) => (
                <li
                  key={rev.id}
                  className="rounded-control border border-rule bg-paper/60 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        {rev.note || "Saved snapshot"}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {formatDateTime(rev.createdAt)}
                        {rev.actorName || rev.actorEmail
                          ? ` · ${rev.actorName || rev.actorEmail}`
                          : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={restoringId !== null}
                      onClick={() => handleRestore(rev.id)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-control border border-rule bg-white px-2.5 py-1.5 text-xs font-semibold text-forest hover:border-union hover:bg-mist disabled:opacity-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      {restoringId === rev.id ? "Restoring..." : "Restore"}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
