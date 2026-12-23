"use client";

import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { adminFetch, formatDateTime } from "@/lib/admin-client";
import { useAdminToast } from "@/components/admin/AdminToast";
import EmptyState from "@/components/admin/EmptyState";
import Pagination from "@/components/admin/Pagination";

interface LogItem {
  id: number;
  actorEmail: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  summary: string;
  ipAddress: string | null;
  createdAt: string;
}

export default function AdminActivityLogsPage() {
  const { notify } = useAdminToast();
  const [items, setItems] = useState<LogItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [entityType, setEntityType] = useState("all");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: "25",
        entityType,
      });
      if (q.trim()) params.set("q", q.trim());
      const res = await adminFetch<{ items: LogItem[]; total: number }>(
        `/api/admin/activity-logs/?${params.toString()}`,
      );
      setItems(res.items || []);
      setTotal(res.total || 0);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to load logs.", "error");
    } finally {
      setLoading(false);
    }
  }, [page, entityType, q, notify]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold text-forest">
          Activity Logs
        </h2>
        <p className="text-sm text-muted">
          Chronological audit trail of administrative changes, authentication
          events, and access updates.
        </p>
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
            placeholder="Search summaries, emails, or actions..."
            className="w-full rounded-control border border-rule bg-white py-2 pr-3 pl-9 text-sm focus:border-union focus:outline-none"
          />
        </div>
        <select
          value={entityType}
          onChange={(e) => {
            setPage(1);
            setEntityType(e.target.value);
          }}
          className="rounded-control border border-rule bg-white px-3 py-2 text-sm"
        >
          <option value="all">All modules</option>
          <option value="auth">Authentication</option>
          <option value="article">Newsroom</option>
          <option value="leadership">Leadership</option>
          <option value="sector">Sectors</option>
          <option value="branch">Branches</option>
          <option value="resource">Resources</option>
          <option value="gallery">Gallery</option>
          <option value="homepage_slide">Homepage</option>
          <option value="media">Media</option>
          <option value="user">Users</option>
          <option value="invitation">Invitations</option>
          <option value="role">Roles</option>
          <option value="settings">Settings</option>
        </select>
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-card border border-rule bg-white" />
      ) : items.length === 0 ? (
        <EmptyState
          title="No matching activity logs"
          description="Administrative actions will be recorded here automatically."
        />
      ) : (
        <div className="overflow-hidden rounded-card border border-rule bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-rule bg-paper text-xs font-semibold uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Module</th>
                  <th className="px-4 py-3">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {items.map((log) => (
                  <tr key={log.id} className="hover:bg-paper/50">
                    <td className="px-4 py-3 text-xs whitespace-nowrap text-muted">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-forest">
                      {log.actorEmail || "System"}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-paper px-2 py-0.5 text-[11px] font-semibold uppercase text-muted">
                        {log.entityType}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-ink">{log.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            pageSize={25}
            total={total}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
}
