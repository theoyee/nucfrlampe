import { NextResponse } from "next/server";
import {
  buildClearSessionCookieHeader,
  extractRawSessionToken,
  getAdminFromRequest,
  getRequestIp,
  revokeSessionByToken,
  verifyCsrfOrigin,
} from "@/lib/auth";
import { logActivity } from "@/lib/activity";

export async function POST(req: Request) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json(
      { error: "Request origin could not be verified." },
      { status: 403 },
    );
  }

  try {
    const admin = await getAdminFromRequest(req).catch(() => null);
    const rawToken = extractRawSessionToken(req);
    if (rawToken) {
      await revokeSessionByToken(rawToken);
    }
    if (admin) {
      await logActivity({
        actorUserId: admin.id,
        actorEmail: admin.email,
        action: "auth.logout",
        entityType: "auth",
        summary: "Signed out of the admin dashboard",
        ipAddress: getRequestIp(req),
      });
    }
  } catch (err) {
    console.error("Logout cleanup failed:", err);
  }

  const response = NextResponse.json({ ok: true });
  response.headers.set("Set-Cookie", buildClearSessionCookieHeader());
  return response;
}
