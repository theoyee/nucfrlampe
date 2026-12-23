import { NextResponse } from "next/server";
import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { leadershipProfiles } from "@/db/schema";
import { getRequestIp, hasPermission } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { leadershipSchema } from "@/lib/validators";
import {
  handleApiError,
  requireAdminApi,
  revalidatePublicSite,
  saveRevision,
} from "@/lib/admin-api";

export async function GET(req: Request) {
  const { error } = await requireAdminApi(req, { permission: "leadership.view" });
  if (error) return error;

  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status")?.trim() || "all";

    const conditions = [isNull(leadershipProfiles.deletedAt)];
    if (
      status === "draft" ||
      status === "published" ||
      status === "scheduled" ||
      status === "archived"
    ) {
      conditions.push(eq(leadershipProfiles.status, status));
    }

    const items = await db
      .select()
      .from(leadershipProfiles)
      .where(and(...conditions))
      .orderBy(asc(leadershipProfiles.displayOrder), asc(leadershipProfiles.id));

    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err, "Failed to load leadership profiles.");
  }
}

export async function POST(req: Request) {
  const { admin, error } = await requireAdminApi(req, {
    permission: "leadership.create",
    mutate: true,
  });
  if (error) return error;

  try {
    const body = await req.json().catch(() => null);
    const parsed = leadershipSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid leadership details." },
        { status: 400 },
      );
    }

    const data = parsed.data;
    if (data.status !== "draft" && !hasPermission(admin, "leadership.publish")) {
      return NextResponse.json(
        { error: "Publishing leadership profiles requires publish permission." },
        { status: 403 },
      );
    }

    const [created] = await db
      .insert(leadershipProfiles)
      .values({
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
        createdById: admin.id,
        updatedById: admin.id,
        publishedById: data.status === "published" ? admin.id : null,
      })
      .returning();

    await saveRevision({
      entityType: "leadership",
      entityId: created.id,
      snapshot: created as unknown as Record<string, unknown>,
      actorUserId: admin.id,
      note: "Initial leadership profile created",
    });

    await logActivity({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "leadership.created",
      entityType: "leadership",
      entityId: created.id,
      summary: `Added leadership profile for ${created.name}`,
      ipAddress: getRequestIp(req),
    });

    revalidatePublicSite(["/leadership"]);

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Failed to create leadership profile.");
  }
}
