import { NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { leadershipProfiles } from "@/db/schema";
import { getRequestIp, hasPermission } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { leadershipSchema } from "@/lib/validators";
import {
  handleApiError,
  parseId,
  requireAdminApi,
  revalidatePublicSite,
  saveRevision,
} from "@/lib/admin-api";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { admin, error } = await requireAdminApi(req, {
    permission: "leadership.edit",
    mutate: true,
  });
  if (error) return error;

  const { id } = await context.params;
  const profileId = parseId(id);
  if (!profileId) {
    return NextResponse.json({ error: "Invalid profile ID." }, { status: 400 });
  }

  try {
    const [existing] = await db
      .select()
      .from(leadershipProfiles)
      .where(and(eq(leadershipProfiles.id, profileId), isNull(leadershipProfiles.deletedAt)))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Profile not found." }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    const parsed = leadershipSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid leadership details." },
        { status: 400 },
      );
    }

    const data = parsed.data;
    if (data.status !== existing.status && !hasPermission(admin, "leadership.publish")) {
      return NextResponse.json(
        { error: "Changing profile publishing status requires publish permission." },
        { status: 403 },
      );
    }

    await saveRevision({
      entityType: "leadership",
      entityId: existing.id,
      snapshot: existing as unknown as Record<string, unknown>,
      actorUserId: admin.id,
      note: "Before profile update",
    });

    const [updated] = await db
      .update(leadershipProfiles)
      .set({
        name: data.name,
        position: data.position,
        department: data.department ?? null,
        biography: data.biography,
        photoUrl: data.photoUrl,
        photoAssetId: data.photoAssetId ?? null,
        socialFacebook: data.socialFacebook || null,
        socialX: data.socialX || null,
        socialLinkedIn: data.socialLinkedIn || null,
        displayOrder: data.displayOrder,
        status: data.status,
        isActive: data.isActive,
        updatedById: admin.id,
        publishedById:
          data.status === "published" ? admin.id : existing.publishedById,
        archivedById:
          data.status === "archived" ? admin.id : existing.archivedById,
        updatedAt: new Date(),
      })
      .where(eq(leadershipProfiles.id, profileId))
      .returning();

    await logActivity({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "leadership.updated",
      entityType: "leadership",
      entityId: updated.id,
      summary: `Updated leadership profile for ${updated.name} (${updated.status})`,
      ipAddress: getRequestIp(req),
    });

    revalidatePublicSite(["/leadership"]);
    return NextResponse.json({ item: updated });
  } catch (err) {
    return handleApiError(err, "Failed to update leadership profile.");
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { admin, error } = await requireAdminApi(req, {
    permission: "leadership.publish",
    mutate: true,
  });
  if (error) return error;

  const { id } = await context.params;
  const profileId = parseId(id);
  if (!profileId) {
    return NextResponse.json({ error: "Invalid profile ID." }, { status: 400 });
  }

  try {
    const [existing] = await db
      .select()
      .from(leadershipProfiles)
      .where(and(eq(leadershipProfiles.id, profileId), isNull(leadershipProfiles.deletedAt)))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Profile not found." }, { status: 404 });
    }

    await db
      .update(leadershipProfiles)
      .set({
        deletedAt: new Date(),
        status: "archived",
        isActive: false,
        archivedById: admin.id,
        updatedById: admin.id,
        updatedAt: new Date(),
      })
      .where(eq(leadershipProfiles.id, profileId));

    await logActivity({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "leadership.deleted",
      entityType: "leadership",
      entityId: profileId,
      summary: `Archived leadership profile for ${existing.name}`,
      ipAddress: getRequestIp(req),
    });

    revalidatePublicSite(["/leadership"]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, "Failed to archive leadership profile.");
  }
}
