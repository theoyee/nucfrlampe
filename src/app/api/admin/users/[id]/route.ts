import { NextResponse } from "next/server";
import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  permissions,
  roles,
  userPermissions,
  userRoles,
  users,
} from "@/db/schema";
import { getRequestIp, revokeAllUserSessions } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { updateUserAccessSchema } from "@/lib/validators";
import {
  handleApiError,
  isSuperAdmin,
  parseId,
  requireAdminApi,
} from "@/lib/admin-api";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { admin, error } = await requireAdminApi(req, {
    permission: "users.manage",
    mutate: true,
  });
  if (error) return error;

  const { id } = await context.params;
  const targetUserId = parseId(id);
  if (!targetUserId) {
    return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
  }

  try {
    const body = await req.json().catch(() => null);
    const parsed = updateUserAccessSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid access update payload." },
        { status: 400 },
      );
    }

    const [targetUser] = await db
      .select({ id: users.id, email: users.email, status: users.status })
      .from(users)
      .where(eq(users.id, targetUserId))
      .limit(1);

    if (!targetUser) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const targetRoles = await db
      .select({
        id: roles.id,
        slug: roles.slug,
        authorityLevel: roles.authorityLevel,
      })
      .from(userRoles)
      .innerJoin(roles, eq(roles.id, userRoles.roleId))
      .where(eq(userRoles.userId, targetUserId))
      .orderBy(desc(roles.authorityLevel));

    const targetIsSuper = targetRoles.some((r) => r.slug === "super_admin");
    const targetMaxAuth = targetRoles[0]?.authorityLevel ?? 0;
    const actorIsSuper = isSuperAdmin(admin);

    if (targetIsSuper && !actorIsSuper) {
      return NextResponse.json(
        { error: "Only a Super Admin can modify another Super Admin account." },
        { status: 403 },
      );
    }
    if (!actorIsSuper && targetMaxAuth > admin.maxAuthority) {
      return NextResponse.json(
        { error: "You cannot modify a user with higher authority than your role." },
        { status: 403 },
      );
    }

    if (parsed.data.status === "suspended" && targetUserId === admin.id) {
      return NextResponse.json(
        { error: "You cannot suspend your own account." },
        { status: 400 },
      );
    }

    if (parsed.data.roleIds) {
      if (parsed.data.roleIds.length === 0) {
        return NextResponse.json(
          { error: "A user must retain at least one role." },
          { status: 400 },
        );
      }

      const nextRoles = await db
        .select({
          id: roles.id,
          slug: roles.slug,
          authorityLevel: roles.authorityLevel,
        })
        .from(roles)
        .where(inArray(roles.id, parsed.data.roleIds));

      if (nextRoles.length !== parsed.data.roleIds.length) {
        return NextResponse.json(
          { error: "One or more selected roles do not exist." },
          { status: 400 },
        );
      }

      const assigningSuper = nextRoles.some((r) => r.slug === "super_admin");
      if (assigningSuper && !actorIsSuper) {
        return NextResponse.json(
          { error: "Only a Super Admin can assign the Super Admin role." },
          { status: 403 },
        );
      }
      if (!actorIsSuper && nextRoles.some((r) => r.authorityLevel > admin.maxAuthority)) {
        return NextResponse.json(
          { error: "You cannot assign roles above your own authority level." },
          { status: 403 },
        );
      }
      if (targetUserId === admin.id && targetIsSuper && !assigningSuper) {
        return NextResponse.json(
          { error: "You cannot remove your own Super Admin role." },
          { status: 400 },
        );
      }
    }

    await db.transaction(async (tx) => {
      if (parsed.data.status) {
        await tx
          .update(users)
          .set({
            status: parsed.data.status,
            suspendedAt: parsed.data.status === "suspended" ? new Date() : null,
            updatedAt: new Date(),
          })
          .where(eq(users.id, targetUserId));
      }

      if (parsed.data.roleIds) {
        await tx.delete(userRoles).where(eq(userRoles.userId, targetUserId));
        for (const roleId of parsed.data.roleIds) {
          await tx.insert(userRoles).values({
            userId: targetUserId,
            roleId,
            assignedById: admin.id,
          });
        }
      }

      if (parsed.data.permissionOverrides) {
        await tx
          .delete(userPermissions)
          .where(eq(userPermissions.userId, targetUserId));
        const keys = parsed.data.permissionOverrides.map((o) => o.permissionKey);
        if (keys.length > 0) {
          const permRows = await tx
            .select({ id: permissions.id, key: permissions.key })
            .from(permissions)
            .where(inArray(permissions.key, keys));
          const keyToId = new Map(permRows.map((p) => [p.key, p.id]));
          for (const override of parsed.data.permissionOverrides) {
            const permissionId = keyToId.get(override.permissionKey);
            if (!permissionId) continue;
            if (!actorIsSuper && !admin.permissions.includes(override.permissionKey)) {
              continue;
            }
            await tx.insert(userPermissions).values({
              userId: targetUserId,
              permissionId,
              granted: override.granted,
            });
          }
        }
      }
    });

    if (parsed.data.status === "suspended") {
      await revokeAllUserSessions(targetUserId);
    }

    await logActivity({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "user.access_updated",
      entityType: "user",
      entityId: targetUserId,
      summary: `Updated access settings for ${targetUser.email}`,
      metadata: {
        status: parsed.data.status,
        roleIds: parsed.data.roleIds,
        overrideCount: parsed.data.permissionOverrides?.length,
      },
      ipAddress: getRequestIp(req),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, "Failed to update administrator access.");
  }
}
