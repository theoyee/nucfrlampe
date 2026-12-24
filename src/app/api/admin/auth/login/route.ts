import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
// import { ensureDatabaseSeeded } from "@/db/bootstrap";
import { users } from "@/db/schema";
import {
  buildSessionCookieHeader,
  checkLoginRateLimit,
  createAdminSession,
  getRequestIp,
  loadAdminProfile,
  recordLoginAttempt,
  verifyCsrfOrigin,
} from "@/lib/auth";
import { verifyPassword } from "@/lib/crypto";
import { logActivity } from "@/lib/activity";
import { loginSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/admin-api";

export async function POST(req: Request) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json(
      { error: "Request origin could not be verified." },
      { status: 403 },
    );
  }

  try {
    // await ensureDatabaseSeeded();
    const body = await req.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid email address and password." },
        { status: 400 },
      );
    }

    const email = parsed.data.email.toLowerCase();
    const ip = getRequestIp(req);
    const emailKey = `email:${email}`;
    const ipKey = `ip:${ip}`;

    const [emailAllowed, ipAllowed] = await Promise.all([
      checkLoginRateLimit(emailKey),
      checkLoginRateLimit(ipKey),
    ]);

    if (!emailAllowed || !ipAllowed) {
      return NextResponse.json(
        {
          error:
            "Too many unsuccessful sign-in attempts. Please wait 15 minutes before trying again.",
        },
        { status: 429 },
      );
    }

    const [user] = await db
      .select({
        id: users.id,
        email: users.email,
        passwordHash: users.passwordHash,
        status: users.status,
      })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!user || !user.passwordHash || user.status !== "active") {
      await Promise.all([
        recordLoginAttempt(emailKey, false),
        recordLoginAttempt(ipKey, false),
      ]);
      await logActivity({
        actorEmail: email,
        action: "auth.login_failed",
        entityType: "auth",
        summary: `Failed sign-in attempt for ${email}`,
        metadata: {
          reason:
            user?.status === "suspended" ? "suspended" : "invalid_credentials",
        },
        ipAddress: ip,
      });
      return NextResponse.json(
        { error: "Invalid email address or password." },
        { status: 401 },
      );
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      await Promise.all([
        recordLoginAttempt(emailKey, false),
        recordLoginAttempt(ipKey, false),
      ]);
      await logActivity({
        actorUserId: user.id,
        actorEmail: user.email,
        action: "auth.login_failed",
        entityType: "auth",
        summary: `Failed password verification for ${user.email}`,
        ipAddress: ip,
      });
      return NextResponse.json(
        { error: "Invalid email address or password." },
        { status: 401 },
      );
    }

    await Promise.all([
      recordLoginAttempt(emailKey, true),
      recordLoginAttempt(ipKey, true),
    ]);

    const session = await createAdminSession(user.id, req);
    const admin = await loadAdminProfile(user.id);

    await logActivity({
      actorUserId: user.id,
      actorEmail: user.email,
      action: "auth.login_success",
      entityType: "auth",
      summary: `Signed in via email and password`,
      ipAddress: ip,
    });

    const response = NextResponse.json({ user: admin });
    response.headers.set(
      "Set-Cookie",
      buildSessionCookieHeader(session.rawToken),
    );
    return response;
  } catch (err) {
    return handleApiError(
      err,
      "Unable to sign in right now. Please try again.",
    );
  }
}
