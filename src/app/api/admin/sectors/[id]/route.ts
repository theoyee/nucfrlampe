import { NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { sectorsTable } from "@/db/schema";
import { getRequestIp } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { sectorSchema } from "@/lib/validators";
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
    permission: "sectors.manage",
    mutate: true,
  });
  if (error) return error;

  const { id } = await context.params;
  const sectorId = parseId(id);
  if (!sectorId) {
    return NextResponse.json({ error: "Invalid sector ID." }, { status: 400 });
  }

  try {
    const [existing] = await db
      .select()
      .from(sectorsTable)
      .where(and(eq(sectorsTable.id, sectorId), isNull(sectorsTable.deletedAt)))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Sector not found." }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    const parsed = sectorSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid sector details." },
        { status: 400 },
      );
    }

    const data = parsed.data;
    await saveRevision({
      entityType: "sector",
      entityId: existing.id,
      snapshot: existing as unknown as Record<string, unknown>,
      actorUserId: admin.id,
      note: "Before sector update",
    });

    const [updated] = await db
      .update(sectorsTable)
      .set({
        slug: data.slug,
        name: data.name,
        icon: data.icon,
        description: data.description,
        overview: data.overview,
        activitiesJson: JSON.stringify(data.activities),
        companiesJson: JSON.stringify(data.companies),
        imageUrl: data.imageUrl || null,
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
      .where(eq(sectorsTable.id, sectorId))
      .returning();

    await logActivity({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "sector.updated",
      entityType: "sector",
      entityId: updated.id,
      summary: `Updated industry sector "${updated.name}" (${updated.status})`,
      ipAddress: getRequestIp(req),
    });

    revalidatePublicSite([
      "/sectors",
      `/sectors/${existing.slug}`,
      `/sectors/${updated.slug}`,
    ]);
    return NextResponse.json({
      item: {
        ...updated,
        activities: data.activities,
        companies: data.companies,
      },
    });
  } catch (err) {
    return handleApiError(err, "Failed to update sector.");
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { admin, error } = await requireAdminApi(req, {
    permission: "sectors.manage",
    mutate: true,
  });
  if (error) return error;

  const { id } = await context.params;
  const sectorId = parseId(id);
  if (!sectorId) {
    return NextResponse.json({ error: "Invalid sector ID." }, { status: 400 });
  }

  try {
    const [existing] = await db
      .select()
      .from(sectorsTable)
      .where(and(eq(sectorsTable.id, sectorId), isNull(sectorsTable.deletedAt)))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Sector not found." }, { status: 404 });
    }

    await db
      .update(sectorsTable)
      .set({
        deletedAt: new Date(),
        status: "archived",
        isActive: false,
        archivedById: admin.id,
        updatedById: admin.id,
        updatedAt: new Date(),
      })
      .where(eq(sectorsTable.id, sectorId));

    await logActivity({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "sector.deleted",
      entityType: "sector",
      entityId: sectorId,
      summary: `Archived industry sector "${existing.name}"`,
      ipAddress: getRequestIp(req),
    });

    revalidatePublicSite(["/sectors", `/sectors/${existing.slug}`]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, "Failed to archive sector.");
  }
}
