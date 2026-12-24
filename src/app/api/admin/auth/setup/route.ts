import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
// import { ensureDatabaseSeeded } from "@/db/bootstrap";
import { roles, userRoles, users } from "@/db/schema";
import {
  buildSessionCookieHeader,
  createAdminSession,
  getRequestIp,
  loadAdminProfile,
  verifyCsrfOrigin,
} from "@/lib/auth";
import { hashPassword } from "@/lib/crypto";
import { adminAuth } from "@/lib/firebase-admin";
import { logActivity } from "@/lib/activity";
import { setupAdminSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/admin-api";

const SETUP_ADVISORY_LOCK_KEY = 42081977;

export async function POST(req: Request) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json(
      { error: "Request origin could not be verified." },
      { status: 403 },
    );
  }

  try {
    //await ensureDatabaseSeeded();

    let name = "";
    let email = "";
    let uid: string | null = null;
    let passwordHash: string | null = null;

    const authHeader = req.headers.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      const idToken = authHeader.slice("Bearer ".length).trim();
      if (!idToken) {
        return NextResponse.json(
          { error: "Invalid Google sign-in token." },
          { status: 401 },
        );
      }
      const decoded = await adminAuth.verifyIdToken(idToken);
      if (!decoded.email) {
        return NextResponse.json(
          { error: "Google account must have a verified email address." },
          { status: 400 },
        );
      }
      if (!decoded.email_verified) {
        return NextResponse.json(
          { error: "Google email address must be verified." },
          { status: 403 },
        );
      }
      uid = decoded.uid;
      email = decoded.email.toLowerCase();
      name = (decoded.name || decoded.email.split("@")[0]).slice(0, 120);
    } else {
      const body = await req.json().catch(() => null);
      const parsed = setupAdminSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error:
              parsed.error.issues[0]?.message ||
              "Please provide a valid name, email, and password (at least 10 characters).",
          },
          { status: 400 },
        );
      }
      name = parsed.data.name;
      email = parsed.data.email.toLowerCase();
      passwordHash = await hashPassword(parsed.data.password);
    }

    const result = await db.transaction(async (tx) => {
      await tx.execute(
        sql`SELECT pg_advisory_xact_lock(${SETUP_ADVISORY_LOCK_KEY})`,
      );

      const existingSuperAdmins = await tx
        .select({ id: users.id })
        .from(users)
        .innerJoin(userRoles, eq(userRoles.userId, users.id))
        .innerJoin(roles, eq(roles.id, userRoles.roleId))
        .where(eq(roles.slug, "super_admin"))
        .limit(1);

      if (existingSuperAdmins.length > 0) {
        return { alreadyConfigured: true as const };
      }

      const [superAdminRole] = await tx
        .select({ id: roles.id })
        .from(roles)
        .where(eq(roles.slug, "super_admin"))
        .limit(1);

      if (!superAdminRole) {
        throw new Error("Super Admin role is not initialised.");
      }

      const [existingUser] = await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

      let userId: number;
      if (existingUser) {
        await tx
          .update(users)
          .set({
            name,
            uid: uid ?? undefined,
            passwordHash: passwordHash ?? undefined,
            status: "active",
            suspendedAt: null,
            updatedAt: new Date(),
          })
          .where(eq(users.id, existingUser.id));
        userId = existingUser.id;
      } else {
        const [created] = await tx
          .insert(users)
          .values({
            name,
            email,
            uid,
            passwordHash,
            status: "active",
          })
          .returning({ id: users.id });
        userId = created.id;
      }

      await tx
        .insert(userRoles)
        .values({
          userId,
          roleId: superAdminRole.id,
          assignedById: userId,
        })
        .onConflictDoNothing();

      return { alreadyConfigured: false as const, userId };
    });

    if (result.alreadyConfigured) {
      return NextResponse.json(
        {
          error:
            "Initial setup has already been completed. Please sign in with an authorised account.",
        },
        { status: 409 },
      );
    }

    const session = await createAdminSession(result.userId, req);
    const admin = await loadAdminProfile(result.userId);

    await logActivity({
      actorUserId: result.userId,
      actorEmail: email,
      action: "setup.super_admin_claimed",
      entityType: "user",
      entityId: result.userId,
      summary: `Initial Super Admin account configured for ${email}`,
      ipAddress: getRequestIp(req),
    });

    const response = NextResponse.json({ user: admin }, { status: 201 });
    response.headers.set(
      "Set-Cookie",
      buildSessionCookieHeader(session.rawToken),
    );
    return response;
  } catch (err) {
    return handleApiError(
      err,
      "Failed to complete initial administrator setup.",
    );
  }
}
