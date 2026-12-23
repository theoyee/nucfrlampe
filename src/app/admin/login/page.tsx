import { redirect } from "next/navigation";
import { isDatabaseConfigured } from "@/db";
import { getAdminFromSessionCookie, hasSuperAdmin } from "@/lib/auth";
import AdminLoginForm from "@/components/admin/AdminLoginForm";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  if (!isDatabaseConfigured()) {
    return (
      <AdminLoginForm
        initialNeedsSetup={false}
        initialDbError="The database connection is not configured yet. Please enable Cloud SQL in your project settings."
      />
    );
  }

  let alreadySignedIn = false;
  let needsSetup = false;
  let dbError: string | null = null;

  try {
    const [admin, superAdminExists] = await Promise.all([
      getAdminFromSessionCookie(),
      hasSuperAdmin(),
    ]);
    if (admin) {
      alreadySignedIn = true;
    } else {
      needsSetup = !superAdminExists;
    }
  } catch (err) {
    console.error("Failed to load admin login state:", err);
    dbError = "Unable to connect to the administrator service right now. Please refresh to try again.";
  }

  if (alreadySignedIn) {
    redirect("/admin/");
  }

  return (
    <AdminLoginForm initialNeedsSetup={needsSetup} initialDbError={dbError} />
  );
}
