import { NextResponse } from "next/server";
import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { permissions, rolePermissions, roles, userRoles } from "@/db/schema";
import { getRequestIp } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { createRoleSchema } from "@/lib/validators";
import { handleApiError, isSuperAdmin, requireAdminApi } from "@/lib/admin-api";

export async function GET(req: Request) {
  const { error } = await requireAdminApi(req, {
    anyPermission: ["roles.manage", "users.view"],
  });
  if (error) return error;

  try {
    const [roleRows, permRows, mappingRows, userCountRows] = await Promise.all([
      db
        .select()
        .from(roles)
        .orderBy(desc(roles.authorityLevel), roles.name),
      db
        .select()
        .from(permissions)
        .orderBy(permissions.module, permissions.key),
      db
        .select({
          roleId: rolePermissions.roleId,
          permissionKey: permissions.key,
        })
        .from(rolePermissions)
        .innerJoin(permissions, eq(permissions.id, rolePermissions.permissionId)),
      db.select({ roleId: userRoles.roleId }).from(userRoles),
    ]);

    const permsByRole = new Map<number, string[]>();
    for (const row of mappingRows) {
      const list = permsByRole.get(row.roleId) ?? [];
      list.push(row.permissionKey);
      permsByRole.set(row.roleId, list);
    }

    const usersByRole = new Map<number, number>();
    for (const row of userCountRows) {
      usersByRole.set(row.roleId, (usersByRole.get(row.roleId) ?? 0) + 1);
    }

    return NextResponse.json({
      roles: roleRows.map((r) => ({
        ...r,
        permissionKeys: (permsByRole.get(r.id) ?? []).sort(),
        userCount: usersByRole.get(r.id) ?? 0,
      })),
      permissions: permRows,
    });
  } catch (err) {
    return handleApiError(err, "Failed to load roles and permissions.");
  }
}

export async function POST(req: Request) {
  const { admin, error } = await requireAdminApi(req, {
    permission: "roles.manage",
    mutate: true,
  });
  if (error) return error;

  try {
    const body = await req.json().catch(() => null);
    const parsed = createRoleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid role details." },
        { status: 400 },
      );
    }

    const actorIsSuper = isSuperAdmin(admin);
    if (!actorIsSuper && parsed.data.authorityLevel >= admin.maxAuthority) {
      return NextResponse.json(
        { error: "Custom role authority must be lower than your own role." },
        { status: 403 },
      );
    }

    const [created] = await db.transaction(async (tx) => {
      const inserted = await tx
        .insert(roles)
        .values({
          name: parsed.data.name,
          slug: parsed.data.slug,
          description: parsed.data.description,
          authorityLevel: parsed.data.authorityLevel,
          isSystem: false,
        })
        .returning();

      const role = inserted[0];
      if (parsed.data.permissionKeys.length > 0) {
        const permRows = await tx
          .select({ id: permissions.id, key: permissions.key })
          .from(permissions)
          .where(inArray(permissions.key, parsed.data.permissionKeys));
        for (const p of permRows) {
          if (!actorIsSuper && !admin.permissions.includes(p.key)) continue;
          await tx
            .insert(rolePermissions)
            .values({ roleId: role.id, permissionId: p.id })
            .onConflictDoNothing();
        }
      }
      return inserted;
    });

    await logActivity({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "role.created",
      entityType: "role",
      entityId: created.id,
      summary: `Created custom role ${created.name}`,
      ipAddress: getRequestIp(req),
    });

    return NextResponse.json({ role: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Failed to create role.");
  }
}
