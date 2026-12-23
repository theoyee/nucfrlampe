"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Bell,
  Building2,
  ExternalLink,
  Factory,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Newspaper,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";
import type { AuthenticatedAdmin } from "@/lib/auth";
import { adminFetch } from "@/lib/admin-client";
import { AdminToastProvider, useAdminToast } from "./AdminToast";

interface NavLinkItem {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  permission?: string;
  anyPermission?: string[];
}

const NAV_GROUPS: { heading: string; items: NavLinkItem[] }[] = [
  {
    heading: "Overview",
    items: [
      { label: "Dashboard", href: "/admin/", icon: LayoutDashboard },
      {
        label: "Homepage",
        href: "/admin/homepage/",
        icon: SlidersHorizontal,
        permission: "homepage.manage",
      },
    ],
  },
  {
    heading: "Content",
    items: [
      {
        label: "Newsroom",
        href: "/admin/newsroom/",
        icon: Newspaper,
        permission: "newsroom.view",
      },
      {
        label: "Leadership",
        href: "/admin/leadership/",
        icon: Users,
        permission: "leadership.view",
      },
      {
        label: "Industry Sectors",
        href: "/admin/sectors/",
        icon: Factory,
        permission: "sectors.manage",
      },
      {
        label: "Branches",
        href: "/admin/branches/",
        icon: Building2,
        permission: "branches.manage",
      },
      {
        label: "Resources",
        href: "/admin/resources/",
        icon: FileText,
        permission: "resources.manage",
      },
      {
        label: "Gallery",
        href: "/admin/gallery/",
        icon: ImageIcon,
        permission: "gallery.manage",
      },
      {
        label: "Media Library",
        href: "/admin/media/",
        icon: FolderOpen,
        permission: "media.manage",
      },
    ],
  },
  {
    heading: "Administration",
    items: [
      {
        label: "Users & Invites",
        href: "/admin/users/",
        icon: Users,
        permission: "users.view",
      },
      {
        label: "Roles & Permissions",
        href: "/admin/roles/",
        icon: ShieldCheck,
        anyPermission: ["roles.manage", "users.view"],
      },
      {
        label: "Activity Logs",
        href: "/admin/activity-logs/",
        icon: Activity,
        permission: "activity_logs.view",
      },
      {
        label: "Site Settings",
        href: "/admin/settings/",
        icon: Settings,
        permission: "settings.manage",
      },
    ],
  },
];

function canSeeLink(admin: AuthenticatedAdmin, item: NavLinkItem): boolean {
  if (admin.roles.some((r) => r.slug === "super_admin")) return true;
  if (item.permission) return admin.permissions.includes(item.permission);
  if (item.anyPermission) {
    return item.anyPermission.some((p) => admin.permissions.includes(p));
  }
  return true;
}

function normalizePath(path: string): string {
  return path.endsWith("/") ? path : `${path}/`;
}

function AdminShellInner({
  admin,
  children,
}: {
  admin: AuthenticatedAdmin;
  children: ReactNode;
}) {
  const pathname = normalizePath(usePathname() || "/admin/");
  const router = useRouter();
  const { notify } = useAdminToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<
    { id: string; label: string; href: string; count: number }[]
  >([]);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    setSidebarOpen(false);
    setNotifOpen(false);
  }, [pathname]);

  useEffect(() => {
    let active = true;
    adminFetch<{
      notifications?: { id: string; label: string; href: string; count: number }[];
    }>("/api/admin/overview/")
      .then((res) => {
        if (active && Array.isArray(res.notifications)) {
          setNotifications(res.notifications);
        }
      })
      .catch(() => {
        // Keep header silent if overview stats fail transiently
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  const currentNav = NAV_GROUPS.flatMap((g) => g.items).find(
    (item) => normalizePath(item.href) === pathname,
  );
  const primaryRole = admin.roles[0]?.name || "Administrator";
  const totalNotifCount = notifications.reduce((acc, item) => acc + item.count, 0);

  async function handleLogout() {
    setSigningOut(true);
    try {
      await adminFetch("/api/admin/auth/logout/", { method: "POST" });
      router.replace("/admin/login/");
      router.refresh();
    } catch {
      notify("Unable to sign out right now.", "error");
      setSigningOut(false);
    }
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-forest text-white">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <Link href="/admin/" className="flex items-center gap-3">
          <img
            src="/logo.webp"
            alt="NUCFRLANMPE crest"
            className="h-9 w-9 rounded bg-white object-contain p-0.5"
          />
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-bold tracking-wide text-white">
              NUCFRLANMPE
            </p>
            <p className="truncate text-[11px] text-white/70">Admin Dashboard</p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded p-1 text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Admin navigation">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((item) => canSeeLink(admin, item));
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.heading} className="mb-5 last:mb-0">
              <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-white/45">
                {group.heading}
              </p>
              <ul className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const active = normalizePath(item.href) === pathname;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className={`flex items-center gap-3 rounded-control px-3 py-2 text-sm font-medium transition-colors ${
                          active
                            ? "bg-union text-white"
                            : "text-white/80 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3">
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between rounded-control border border-white/15 px-3 py-2 text-xs font-medium text-white/85 hover:bg-white/10 hover:text-white"
        >
          <span>View Public Website</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-paper text-ink">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block">
        {sidebarContent}
      </aside>

      {sidebarOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-forest/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 max-w-[85vw] shrink-0 shadow-card">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-rule bg-white px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-control border border-rule text-forest hover:bg-paper lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium uppercase tracking-wider text-muted">
                NUCFRLANMPE / Admin
              </p>
              <h1 className="truncate font-display text-base font-semibold text-forest">
                {currentNav?.label || "Dashboard"}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-control border border-rule bg-white text-forest hover:bg-paper"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {totalNotifCount > 0 ? (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-urgent px-1 text-[10px] font-bold text-white">
                    {totalNotifCount}
                  </span>
                ) : null}
              </button>
              {notifOpen ? (
                <div className="absolute right-0 mt-2 w-72 rounded-card border border-rule bg-white p-3 shadow-card">
                  <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wider text-muted">
                    Pending Items
                  </p>
                  {notifications.length === 0 ? (
                    <p className="px-2 py-4 text-xs text-muted">
                      Everything is up to date.
                    </p>
                  ) : (
                    <ul className="space-y-1">
                      {notifications.map((n) => (
                        <li key={n.id}>
                          <Link
                            href={n.href}
                            className="block rounded-control px-2.5 py-2 text-xs font-medium text-ink hover:bg-mist hover:text-forest"
                          >
                            {n.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : null}
            </div>

            <div className="hidden text-right sm:block">
              <p className="max-w-[160px] truncate text-xs font-semibold text-forest">
                {admin.name}
              </p>
              <p className="text-[11px] text-muted">{primaryRole}</p>
            </div>

            <button
              type="button"
              disabled={signingOut}
              onClick={handleLogout}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-control border border-rule bg-white px-3 text-xs font-semibold text-forest hover:border-urgent hover:bg-[#fdf2f2] hover:text-urgent disabled:opacity-50"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">
                {signingOut ? "Signing out..." : "Sign out"}
              </span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1360px] flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function AdminShell({
  admin,
  children,
}: {
  admin: AuthenticatedAdmin;
  children: ReactNode;
}) {
  return (
    <AdminToastProvider>
      <AdminShellInner admin={admin}>{children}</AdminShellInner>
    </AdminToastProvider>
  );
}
