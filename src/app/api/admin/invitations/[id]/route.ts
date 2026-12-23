import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { invitations } from "@/db/schema";
import { getRequestIp } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { handleApiError, parseId, requireAdminApi } from "@/lib/admin-api";

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { admin, error } = await requireAdminApi(req, {
    permission: "users.invite",
    mutate: true,
  });
  if (error) return error;

  const { id } = await context.params;
  const inviteId = parseId(id);
  if (!inviteId) {
    return NextResponse.json({ error: "Invalid invitation ID." }, { status: 400 });
  }

  try {
    const [existing] = await db
      .select({ id: invitations.id, email: invitations.email, status: invitations.status })
      .from(invitations)
      .where(eq(invitations.id, inviteId))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Invitation not found." }, { status: 404 });
    }
    if (existing.status !== "pending") {
      return NextResponse.json(
        { error: "Only pending invitations can be revoked." },
        { status: 400 },
      );
    }

    await db
      .update(invitations)
      .set({ status: "revoked", revokedAt: new Date() })
      .where(eq(invitations.id, inviteId));

    await logActivity({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "invitation.revoked",
      entityType: "invitation",
      entityId: inviteId,
      summary: `Revoked pending invitation for ${existing.email}`,
      ipAddress: getRequestIp(req),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, "Failed to revoke invitation.");
  }
}
