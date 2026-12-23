import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  invitations,
  permissions,
  roles,
  userPermissions,
  userRoles,
  users,
} from "@/db/schema";
import { handleApiError, requireAdminApi } from "@/lib/admin-api";

export async function GET(req: Request) {
  const { error } = await requireAdminApi(req, { permission: "users.view" });
  if (error) return error;

  try {
    const [
      userRows,
      userRoleRows,
      userPermRows,
      roleRows,
      permissionRows,
      inviteRows,
    ] = await Promise.all([
      db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          status: users.status,
          lastLoginAt: users.lastLoginAt,
          suspendedAt: users.suspendedAt,
          createdAt: users.createdAt,
        })
        .from(users)
        .orderBy(desc(users.createdAt)),
      db
        .select({
          userId: userRoles.userId,
          roleId: roles.id,
          roleSlug: roles.slug,
          roleName: roles.name,
          authorityLevel: roles.authorityLevel,
        })
        .from(userRoles)
        .innerJoin(roles, eq(roles.id, userRoles.roleId)),
      db
        .select({
          userId: userPermissions.userId,
          permissionKey: permissions.key,
          granted: userPermissions.granted,
        })
        .from(userPermissions)
        .innerJoin(permissions, eq(permissions.id, userPermissions.permissionId)),
      db
        .select({
          id: roles.id,
          slug: roles.slug,
          name: roles.name,
          description: roles.description,
          authorityLevel: roles.authorityLevel,
          isSystem: roles.isSystem,
        })
        .from(roles)
        .orderBy(desc(roles.authorityLevel)),
      db
        .select({
          id: permissions.id,
          key: permissions.key,
          module: permissions.module,
          label: permissions.label,
          description: permissions.description,
        })
        .from(permissions),
      db
        .select({
          id: invitations.id,
          name: invitations.name,
          email: invitations.email,
          roleId: invitations.roleId,
          roleName: roles.name,
          roleSlug: roles.slug,
          permissionKeysJson: invitations.permissionKeysJson,
          status: invitations.status,
          expiresAt: invitations.expiresAt,
          createdAt: invitations.createdAt,
          acceptedAt: invitations.acceptedAt,
          revokedAt: invitations.revokedAt,
        })
        .from(invitations)
        .innerJoin(roles, eq(roles.id, invitations.roleId))
        .orderBy(desc(invitations.createdAt)),
    ]);

    const rolesByUser = new Map<
      number,
      { id: number; slug: string; name: string; authorityLevel: number }[]
    >();
    for (const row of userRoleRows) {
      const list = rolesByUser.get(row.userId) ?? [];
      list.push({
        id: row.roleId,
        slug: row.roleSlug,
        name: row.roleName,
        authorityLevel: row.authorityLevel,
      });
      rolesByUser.set(row.userId, list);
    }

    const permsByUser = new Map<
      number,
      { permissionKey: string; granted: boolean }[]
    >();
    for (const row of userPermRows) {
      const list = permsByUser.get(row.userId) ?? [];
      list.push({ permissionKey: row.permissionKey, granted: row.granted });
      permsByUser.set(row.userId, list);
    }

    const enrichedUsers = userRows.map((u) => ({
      ...u,
      roles: rolesByUser.get(u.id) ?? [],
      permissionOverrides: permsByUser.get(u.id) ?? [],
    }));

    return NextResponse.json({
      users: enrichedUsers,
      roles: roleRows,
      permissions: permissionRows,
      invitations: inviteRows,
    });
  } catch (err) {
    return handleApiError(err, "Failed to load administrator accounts.");
  }
}
