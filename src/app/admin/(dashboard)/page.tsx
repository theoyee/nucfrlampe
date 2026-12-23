"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Building2,
  Factory,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Newspaper,
  Plus,
  Settings,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import { adminFetch, formatRelativeDate } from "@/lib/admin-client";
import StatusBadge from "@/components/admin/StatusBadge";

interface OverviewData {
  stats: {
    articles: number;
    articlesByStatus: {
      draft: number;
      published: number;
      scheduled: number;
      archived: number;
    };
    leadership: number;
    sectors: number;
    branches: number;
    resources: number;
    gallery: number;
    slides: number;
    media: number;
    activeUsers: number;
    pendingInvites: number;
  };
  integrations: {
    cloudinaryConfigured: boolean;
    emailConfigured: boolean;
  };
  recentArticles: {
    id: number;
    title: string;
    slug: string;
    status: string;
    updatedAt: string;
    authorName: string;
  }[];
  recentLogs: {
    id: number;
    actorEmail: string | null;
    action: string;
    entityType: string;
    summary: string;
    createdAt: string;
  }[];
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    adminFetch<OverviewData>("/api/admin/overview/")
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load overview.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div
            key={idx}
            className="h-28 animate-pulse rounded-card border border-rule bg-white"
          />
        ))}
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-card border border-urgent/25 bg-[#fdf2f2] p-6 text-sm text-[#8f211d]">
        {error || "Unable to load dashboard summary."}
      </div>
    );
  }

  const statCards = [
    {
      label: "Newsroom Articles",
      value: data.stats.articles,
      sub: `${data.stats.articlesByStatus.published} published · ${data.stats.articlesByStatus.draft} draft`,
      href: "/admin/newsroom/",
      icon: Newspaper,
    },
    {
      label: "Leadership Profiles",
      value: data.stats.leadership,
      sub: "National officers & biographies",
      href: "/admin/leadership/",
      icon: Users,
    },
    {
      label: "Industry Sectors",
      value: data.stats.sectors,
      sub: "Organised manufacturing sectors",
      href: "/admin/sectors/",
      icon: Factory,
    },
    {
      label: "Union Branches",
      value: data.stats.branches,
      sub: "Directory records",
      href: "/admin/branches/",
      icon: Building2,
    },
    {
      label: "Resources & Circulars",
      value: data.stats.resources,
      sub: "Official union publications",
      href: "/admin/resources/",
      icon: FileText,
    },
    {
      label: "Gallery Items",
      value: data.stats.gallery,
      sub: "Photographic archive",
      href: "/admin/gallery/",
      icon: ImageIcon,
    },
    {
      label: "Hero Slides",
      value: data.stats.slides,
      sub: "Homepage carousel items",
      href: "/admin/homepage/",
      icon: SlidersHorizontal,
    },
    {
      label: "Admin Accounts",
      value: data.stats.activeUsers,
      sub: `${data.stats.pendingInvites} pending invitation(s)`,
      href: "/admin/users/",
      icon: Users,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-rule bg-white p-5 shadow-card sm:p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-union">
            Peace and Labour Justice
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-forest">
            Content Management Overview
          </h2>
          <p className="mt-1 text-sm text-muted">
            Manage NUCFRLANMPE publications, leadership, sectors, branches, and
            official website settings from one place.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/admin/newsroom/"
            className="inline-flex min-h-10 items-center gap-2 rounded-control bg-union px-4 py-2 text-sm font-semibold text-white hover:bg-forest"
          >
            <Plus className="h-4 w-4" />
            Manage Newsroom
          </Link>
          <Link
            href="/admin/settings/"
            className="inline-flex min-h-10 items-center gap-2 rounded-control border border-rule bg-white px-4 py-2 text-sm font-semibold text-forest hover:border-union hover:bg-mist"
          >
            <Settings className="h-4 w-4" />
            Site Settings
          </Link>
        </div>
      </div>

      {!data.integrations.cloudinaryConfigured ||
      !data.integrations.emailConfigured ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {!data.integrations.cloudinaryConfigured ? (
            <div className="flex items-start gap-3 rounded-control border border-[#c78b1b]/30 bg-[#fef8eb] px-4 py-3 text-xs leading-5 text-[#754d00]">
              <FolderOpen className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">
                  Cloudinary uploads not configured
                </p>
                <p>
                  Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and
                  CLOUDINARY_API_SECRET to enable direct media uploads. Existing
                  website assets remain selectable.
                </p>
              </div>
            </div>
          ) : null}
          {!data.integrations.emailConfigured ? (
            <div className="flex items-start gap-3 rounded-control border border-[#c78b1b]/30 bg-[#fef8eb] px-4 py-3 text-xs leading-5 text-[#754d00]">
              <Users className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">Email delivery not configured</p>
                <p>
                  Add RESEND_API_KEY and EMAIL_FROM to send invitation and
                  password reset emails automatically. Until then, one-time
                  invitation links are displayed after creation.
                </p>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="group rounded-card border border-rule bg-white p-5 transition-colors hover:border-union"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted">
                  {card.label}
                </span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-control bg-mist text-union">
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 font-display text-3xl font-bold text-forest">
                {card.value}
              </p>
              <div className="mt-2 flex items-center justify-between text-xs text-muted">
                <span>{card.sub}</span>
                <ArrowRight className="h-3.5 w-3.5 text-union opacity-0 transition-opacity group-hover:opacity-100" />
              </div>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-card border border-rule bg-white">
          <div className="flex items-center justify-between border-b border-rule px-5 py-4">
            <h3 className="font-display text-base font-semibold text-forest">
              Recently Updated Articles
            </h3>
            <Link
              href="/admin/newsroom/"
              className="text-xs font-semibold text-union hover:underline"
            >
              View all
            </Link>
          </div>
          {data.recentArticles.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted">
              No articles in the database yet.
            </p>
          ) : (
            <ul className="divide-y divide-rule">
              {data.recentArticles.map((article) => (
                <li
                  key={article.id}
                  className="flex items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">
                      {article.title}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      {article.authorName} ·{" "}
                      {formatRelativeDate(article.updatedAt)}
                    </p>
                  </div>
                  <StatusBadge status={article.status} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-card border border-rule bg-white">
          <div className="flex items-center justify-between border-b border-rule px-5 py-4">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-union" />
              <h3 className="font-display text-base font-semibold text-forest">
                Recent Activity
              </h3>
            </div>
            <Link
              href="/admin/activity-logs/"
              className="text-xs font-semibold text-union hover:underline"
            >
              Full audit log
            </Link>
          </div>
          {data.recentLogs.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted">
              No activity entries visible for your role.
            </p>
          ) : (
            <ul className="divide-y divide-rule">
              {data.recentLogs.map((log) => (
                <li key={log.id} className="px-5 py-3.5">
                  <p className="text-sm font-medium text-ink">{log.summary}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    {log.actorEmail || "System"} ·{" "}
                    {formatRelativeDate(log.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
