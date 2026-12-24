import { NextResponse } from "next/server";
import { and, eq, gt, inArray } from "drizzle-orm";
import { db } from "@/db";
// import { ensureDatabaseSeeded } from "@/db/bootstrap";
import {
  invitations,
  permissions,
  roles,
  userPermissions,
  userRoles,
  users,
} from "@/db/schema";
import {
  buildSessionCookieHeader,
  createAdminSession,
  getRequestIp,
  loadAdminProfile,
  verifyCsrfOrigin,
} from "@/lib/auth";
import { hashPassword, hashToken } from "@/lib/crypto";
import { logActivity } from "@/lib/activity";
import { acceptInviteSchema } from "@/lib/validators";
import { handleApiError, safeJsonParse } from "@/lib/admin-api";

export async function GET(req: Request) {
  try {
    //await ensureDatabaseSeeded();
    const { searchParams } = new URL(req.url);
    const token = searchParams.get("token")?.trim() || "";
    if (token.length < 20) {
      return NextResponse.json(
        { valid: false, error: "Invalid invitation token." },
        { status: 400 },
      );
    }

    const tokenHash = hashToken(token);
    const [invite] = await db
      .select({
        id: invitations.id,
        name: invitations.name,
        email: invitations.email,
        status: invitations.status,
        expiresAt: invitations.expiresAt,
        roleName: roles.name,
        roleSlug: roles.slug,
      })
      .from(invitations)
      .innerJoin(roles, eq(roles.id, invitations.roleId))
      .where(
        and(
          eq(invitations.tokenHash, tokenHash),
          eq(invitations.status, "pending"),
          gt(invitations.expiresAt, new Date()),
        ),
      )
      .limit(1);

    if (!invite) {
      return NextResponse.json(
        { valid: false, error: "This invitation is invalid, expired, or has already been used." },
        { status: 404 },
      );
    }

    return NextResponse.json({
      valid: true,
      invitation: {
        name: invite.name,
        email: invite.email,
        roleName: invite.roleName,
        roleSlug: invite.roleSlug,
        expiresAt: invite.expiresAt,
      },
    });
  } catch (err) {
    return handleApiError(err, "Unable to verify invitation.");
  }
}

export async function POST(req: Request) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json(
      { error: "Request origin could not be verified." },
      { status: 403 },
    );
  }

  try {
    //await ensureDatabaseSeeded();
    const body = await req.json().catch(() => null);
    const parsed = acceptInviteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Please provide a valid invitation token and password (at least 10 characters).",
        },
        { status: 400 },
      );
    }

    const tokenHash = hashToken(parsed.data.token);
    const passwordHash = await hashPassword(parsed.data.password);

    const outcome = await db.transaction(async (tx) => {
      const [invite] = await tx
        .select()
        .from(invitations)
        .where(
          and(
            eq(invitations.tokenHash, tokenHash),
            eq(invitations.status, "pending"),
            gt(invitations.expiresAt, new Date()),
          ),
        )
        .limit(1);

      if (!invite) {
        return { ok: false as const };
      }

      const email = invite.email.toLowerCase();
      const displayName = (parsed.data.name || invite.name).trim();

      const [existing] = await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

      let userId: number;
      if (existing) {
        await tx
          .update(users)
          .set({
            name: displayName,
            passwordHash,
            status: "active",
            suspendedAt: null,
            updatedAt: new Date(),
          })
          .where(eq(users.id, existing.id));
        userId = existing.id;
      } else {
        const [created] = await tx
          .insert(users)
          .values({
            name: displayName,
            email,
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
          roleId: invite.roleId,
          assignedById: invite.invitedById,
        })
        .onConflictDoNothing();

      const extraKeys = safeJsonParse<string[]>(invite.permissionKeysJson, []);
      if (extraKeys.length > 0) {
        const permRows = await tx
          .select({ id: permissions.id })
          .from(permissions)
          .where(inArray(permissions.key, extraKeys));
        for (const perm of permRows) {
          await tx
            .insert(userPermissions)
            .values({
              userId,
              permissionId: perm.id,
              granted: true,
            })
            .onConflictDoNothing();
        }
      }

      await tx
        .update(invitations)
        .set({
          status: "accepted",
          acceptedById: userId,
          acceptedAt: new Date(),
        })
        .where(eq(invitations.id, invite.id));

      return { ok: true as const, userId, email, inviteId: invite.id };
    });

    if (!outcome.ok) {
      return NextResponse.json(
        { error: "This invitation is invalid, expired, or has already been used." },
        { status: 400 },
      );
    }

    const session = await createAdminSession(outcome.userId, req);
    const admin = await loadAdminProfile(outcome.userId);

    await logActivity({
      actorUserId: outcome.userId,
      actorEmail: outcome.email,
      action: "invitation.accepted",
      entityType: "invitation",
      entityId: outcome.inviteId,
      summary: `${outcome.email} accepted their administrator invitation`,
      ipAddress: getRequestIp(req),
    });

    const response = NextResponse.json({ user: admin });
    response.headers.set("Set-Cookie", buildSessionCookieHeader(session.rawToken));
    return response;
  } catch (err) {
    return handleApiError(err, "Unable to accept invitation.");
  }
}
