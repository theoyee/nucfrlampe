import { NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { resources } from "@/db/schema";
import { getRequestIp } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { resourceSchema } from "@/lib/validators";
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
    permission: "resources.manage",
    mutate: true,
  });
  if (error) return error;

  const { id } = await context.params;
  const resourceId = parseId(id);
  if (!resourceId) {
    return NextResponse.json({ error: "Invalid resource ID." }, { status: 400 });
  }

  try {
    const [existing] = await db
      .select()
      .from(resources)
      .where(and(eq(resources.id, resourceId), isNull(resources.deletedAt)))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Resource not found." }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    const parsed = resourceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid resource details." },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const now = new Date();
    await saveRevision({
      entityType: "resource",
      entityId: existing.id,
      snapshot: existing as unknown as Record<string, unknown>,
      actorUserId: admin.id,
      note: "Before resource update",
    });

    const [updated] = await db
      .update(resources)
      .set({
        title: data.title,
        documentType: data.documentType,
        category: data.category,
        description: data.description,
        fileUrl: data.fileUrl || null,
        fileName: data.fileName || null,
        mimeType: data.mimeType || null,
        fileSizeBytes: data.fileSizeBytes ?? null,
        mediaAssetId: data.mediaAssetId ?? null,
        publishedLabel: data.publishedLabel || null,
        status: data.status,
        publishedAt:
          data.status === "published" ? existing.publishedAt ?? now : existing.publishedAt,
        updatedById: admin.id,
        publishedById:
          data.status === "published" ? admin.id : existing.publishedById,
        archivedById:
          data.status === "archived" ? admin.id : existing.archivedById,
        updatedAt: now,
      })
      .where(eq(resources.id, resourceId))
      .returning();

    await logActivity({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "resource.updated",
      entityType: "resource",
      entityId: updated.id,
      summary: `Updated resource "${updated.title}" (${updated.status})`,
      ipAddress: getRequestIp(req),
    });

    revalidatePublicSite(["/resources"]);
    return NextResponse.json({ item: updated });
  } catch (err) {
    return handleApiError(err, "Failed to update resource.");
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { admin, error } = await requireAdminApi(req, {
    permission: "resources.manage",
    mutate: true,
  });
  if (error) return error;

  const { id } = await context.params;
  const resourceId = parseId(id);
  if (!resourceId) {
    return NextResponse.json({ error: "Invalid resource ID." }, { status: 400 });
  }

  try {
    const [existing] = await db
      .select()
      .from(resources)
      .where(and(eq(resources.id, resourceId), isNull(resources.deletedAt)))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Resource not found." }, { status: 404 });
    }

    await db
      .update(resources)
      .set({
        deletedAt: new Date(),
        status: "archived",
        archivedById: admin.id,
        updatedById: admin.id,
        updatedAt: new Date(),
      })
      .where(eq(resources.id, resourceId));

    await logActivity({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "resource.deleted",
      entityType: "resource",
      entityId: resourceId,
      summary: `Archived resource "${existing.title}"`,
      ipAddress: getRequestIp(req),
    });

    revalidatePublicSite(["/resources"]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, "Failed to archive resource.");
  }
}
