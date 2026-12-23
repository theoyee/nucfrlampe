import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getAdminFromSessionCookie } from "@/lib/auth";
import AdminShell from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  let admin = null;
  try {
    admin = await getAdminFromSessionCookie();
  } catch (err) {
    console.error("Failed to verify admin session:", err);
  }

  if (!admin) {
    redirect("/admin/login/");
  }

  return <AdminShell admin={admin}>{children}</AdminShell>;
}
