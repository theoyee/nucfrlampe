import { NextResponse } from "next/server";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { permissions, rolePermissions, roles } from "@/db/schema";
import { getRequestIp } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { roleUpdateSchema } from "@/lib/validators";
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
    permission: "roles.manage",
    mutate: true,
  });
  if (error) return error;

  const { id } = await context.params;
  const roleId = parseId(id);
  if (!roleId) {
    return NextResponse.json({ error: "Invalid role ID." }, { status: 400 });
  }

  try {
    const body = await req.json().catch(() => null);
    const parsed = roleUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid role update payload." },
        { status: 400 },
      );
    }

    const [role] = await db
      .select()
      .from(roles)
      .where(eq(roles.id, roleId))
      .limit(1);

    if (!role) {
      return NextResponse.json({ error: "Role not found." }, { status: 404 });
    }

    if (role.slug === "super_admin") {
      return NextResponse.json(
        { error: "Super Admin permissions are locked to full system access." },
        { status: 403 },
      );
    }

    const actorIsSuper = isSuperAdmin(admin);
    if (!actorIsSuper && role.authorityLevel >= admin.maxAuthority) {
      return NextResponse.json(
        { error: "You cannot modify a role with authority equal to or above your own." },
        { status: 403 },
      );
    }

    await db.transaction(async (tx) => {
      await tx
        .update(roles)
        .set({
          name: parsed.data.name ?? role.name,
          description: parsed.data.description ?? role.description,
          updatedAt: new Date(),
        })
        .where(eq(roles.id, roleId));

      await tx.delete(rolePermissions).where(eq(rolePermissions.roleId, roleId));
      if (parsed.data.permissionKeys.length > 0) {
        const permRows = await tx
          .select({ id: permissions.id, key: permissions.key })
          .from(permissions)
          .where(inArray(permissions.key, parsed.data.permissionKeys));
        for (const p of permRows) {
          if (!actorIsSuper && !admin.permissions.includes(p.key)) continue;
          await tx
            .insert(rolePermissions)
            .values({ roleId, permissionId: p.id })
            .onConflictDoNothing();
        }
      }
    });

    await logActivity({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "role.updated",
      entityType: "role",
      entityId: roleId,
      summary: `Updated permissions for role ${role.name}`,
      metadata: { permissionCount: parsed.data.permissionKeys.length },
      ipAddress: getRequestIp(req),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, "Failed to update role.");
  }
}
