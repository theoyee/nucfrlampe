import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
// import { ensureDatabaseSeeded } from "@/db/bootstrap";
import { users } from "@/db/schema";
import {
  buildSessionCookieHeader,
  createAdminSession,
  getRequestIp,
  loadAdminProfile,
  verifyCsrfOrigin,
} from "@/lib/auth";
import { adminAuth } from "@/lib/firebase-admin";
import { logActivity } from "@/lib/activity";
import { handleApiError } from "@/lib/admin-api";

export async function POST(req: Request) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json(
      { error: "Request origin could not be verified." },
      { status: 403 },
    );
  }

  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return NextResponse.json(
      { error: "Google sign-in token is required." },
      { status: 401 },
    );
  }

  try {
    //await ensureDatabaseSeeded();
    const idToken = authHeader.slice("Bearer ".length).trim();
    const decoded = await adminAuth.verifyIdToken(idToken);
    if (!decoded.email || !decoded.email_verified) {
      return NextResponse.json(
        { error: "A verified Google email address is required." },
        { status: 403 },
      );
    }

    const email = decoded.email.toLowerCase();
    const ip = getRequestIp(req);

    let [user] = await db
      .select({
        id: users.id,
        email: users.email,
        uid: users.uid,
        status: users.status,
      })
      .from(users)
      .where(eq(users.uid, decoded.uid))
      .limit(1);

    if (!user) {
      const [byEmail] = await db
        .select({
          id: users.id,
          email: users.email,
          uid: users.uid,
          status: users.status,
        })
        .from(users)
        .where(eq(users.email, email))
        .limit(1);
      user = byEmail;
    }

    if (!user) {
      await logActivity({
        actorEmail: email,
        action: "auth.google_denied",
        entityType: "auth",
        summary: `Unauthorised Google sign-in attempt for ${email}`,
        ipAddress: ip,
      });
      return NextResponse.json(
        {
          error:
            "This Google account is not authorised for the admin dashboard. Ask an administrator to send you an invitation.",
        },
        { status: 403 },
      );
    }

    if (user.status !== "active") {
      return NextResponse.json(
        {
          error:
            "This administrator account is currently suspended or inactive.",
        },
        { status: 403 },
      );
    }

    if (!user.uid) {
      await db
        .update(users)
        .set({ uid: decoded.uid, updatedAt: new Date() })
        .where(eq(users.id, user.id));
    }

    const session = await createAdminSession(user.id, req);
    const admin = await loadAdminProfile(user.id);

    await logActivity({
      actorUserId: user.id,
      actorEmail: user.email,
      action: "auth.login_success",
      entityType: "auth",
      summary: "Signed in via Google",
      ipAddress: ip,
    });

    const response = NextResponse.json({ user: admin });
    response.headers.set(
      "Set-Cookie",
      buildSessionCookieHeader(session.rawToken),
    );
    return response;
  } catch (err) {
    return handleApiError(err, "Google sign-in could not be verified.");
  }
}
