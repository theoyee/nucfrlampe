import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { invitations, roles, users } from "@/db/schema";
import { getRequestIp } from "@/lib/auth";
import { generateOpaqueToken, hashToken } from "@/lib/crypto";
import { escapeHtml, isEmailConfigured, sendTransactionalEmail } from "@/lib/email";
import { logActivity } from "@/lib/activity";
import { inviteUserSchema } from "@/lib/validators";
import {
  getAppBaseUrl,
  handleApiError,
  isSuperAdmin,
  requireAdminApi,
} from "@/lib/admin-api";

export async function GET(req: Request) {
  const { error } = await requireAdminApi(req, { permission: "users.view" });
  if (error) return error;

  try {
    const items = await db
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
      .orderBy(desc(invitations.createdAt));

    return NextResponse.json({ items, emailConfigured: isEmailConfigured() });
  } catch (err) {
    return handleApiError(err, "Failed to load invitations.");
  }
}

export async function POST(req: Request) {
  const { admin, error } = await requireAdminApi(req, {
    permission: "users.invite",
    mutate: true,
  });
  if (error) return error;

  try {
    const body = await req.json().catch(() => null);
    const parsed = inviteUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid invitation details." },
        { status: 400 },
      );
    }

    const email = parsed.data.email.toLowerCase();
    const [targetRole] = await db
      .select({
        id: roles.id,
        slug: roles.slug,
        name: roles.name,
        authorityLevel: roles.authorityLevel,
      })
      .from(roles)
      .where(eq(roles.id, parsed.data.roleId))
      .limit(1);

    if (!targetRole) {
      return NextResponse.json({ error: "Selected role not found." }, { status: 404 });
    }

    const actorIsSuper = isSuperAdmin(admin);
    if (targetRole.slug === "super_admin" && !actorIsSuper) {
      return NextResponse.json(
        { error: "Only a Super Admin can invite another Super Admin." },
        { status: 403 },
      );
    }
    if (!actorIsSuper && targetRole.authorityLevel > admin.maxAuthority) {
      return NextResponse.json(
        { error: "You cannot invite users to a role above your authority level." },
        { status: 403 },
      );
    }

    const [existingActive] = await db
      .select({ id: users.id, status: users.status })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existingActive && existingActive.status === "active") {
      return NextResponse.json(
        { error: "An active administrator account already uses this email address." },
        { status: 409 },
      );
    }

    const allowedExtraPerms = actorIsSuper
      ? parsed.data.permissionKeys
      : parsed.data.permissionKeys.filter((k) => admin.permissions.includes(k));

    // Revoke any previous pending invite for the same email to keep one active token
    await db
      .update(invitations)
      .set({ status: "revoked", revokedAt: new Date() })
      .where(
        and(eq(invitations.email, email), eq(invitations.status, "pending")),
      );

    const rawToken = generateOpaqueToken(32);
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(
      Date.now() + 1000 * 60 * 60 * parsed.data.expiresInHours,
    );

    const [created] = await db
      .insert(invitations)
      .values({
        name: parsed.data.name,
        email,
        roleId: targetRole.id,
        permissionKeysJson: JSON.stringify(allowedExtraPerms),
        tokenHash,
        status: "pending",
        expiresAt,
        invitedById: admin.id,
      })
      .returning({
        id: invitations.id,
        name: invitations.name,
        email: invitations.email,
        status: invitations.status,
        expiresAt: invitations.expiresAt,
        createdAt: invitations.createdAt,
      });

    const inviteUrl = `${getAppBaseUrl(req)}/admin/accept-invite/?token=${encodeURIComponent(rawToken)}`;

    const delivery = await sendTransactionalEmail({
      to: email,
      subject: "Invitation to the NUCFRLANMPE Admin Dashboard",
      text: `Hello ${parsed.data.name},\n\nYou have been invited to join the NUCFRLANMPE Admin Dashboard as ${targetRole.name}.\n\nAccept your invitation using this single-use link (expires ${expiresAt.toUTCString()}):\n${inviteUrl}\n\nIf you were not expecting this invitation, you can ignore this email.`,
      html: `<p>Hello ${escapeHtml(parsed.data.name)},</p><p>You have been invited to join the NUCFRLANMPE Admin Dashboard with the role <strong>${escapeHtml(targetRole.name)}</strong>.</p><p><a href="${escapeHtml(inviteUrl)}">Accept invitation</a></p><p>This single-use link expires on ${escapeHtml(expiresAt.toUTCString())}.</p>`,
    });

    await logActivity({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "invitation.created",
      entityType: "invitation",
      entityId: created.id,
      summary: `Invited ${email} as ${targetRole.name}`,
      metadata: {
        role: targetRole.slug,
        emailSent: delivery.sent,
        expiresInHours: parsed.data.expiresInHours,
      },
      ipAddress: getRequestIp(req),
    });

    return NextResponse.json(
      {
        invitation: { ...created, roleName: targetRole.name, roleSlug: targetRole.slug },
        emailSent: delivery.sent,
        emailReason: delivery.reason,
        // Expose one-time invite URL to authorised inviter only if email delivery could not run
        inviteUrl: delivery.sent ? undefined : inviteUrl,
      },
      { status: 201 },
    );
  } catch (err) {
    return handleApiError(err, "Failed to create invitation.");
  }
}
