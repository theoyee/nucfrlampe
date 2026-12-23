import { NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { galleryItems } from "@/db/schema";
import { getRequestIp } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { gallerySchema } from "@/lib/validators";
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
    permission: "gallery.manage",
    mutate: true,
  });
  if (error) return error;

  const { id } = await context.params;
  const itemId = parseId(id);
  if (!itemId) {
    return NextResponse.json({ error: "Invalid gallery ID." }, { status: 400 });
  }

  try {
    const [existing] = await db
      .select()
      .from(galleryItems)
      .where(and(eq(galleryItems.id, itemId), isNull(galleryItems.deletedAt)))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Gallery item not found." }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    const parsed = gallerySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid gallery item." },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const now = new Date();
    await saveRevision({
      entityType: "gallery",
      entityId: existing.id,
      snapshot: existing as unknown as Record<string, unknown>,
      actorUserId: admin.id,
      note: "Before gallery update",
    });

    const [updated] = await db
      .update(galleryItems)
      .set({
        title: data.title,
        caption: data.caption,
        category: data.category,
        imageUrl: data.imageUrl,
        mediaAssetId: data.mediaAssetId ?? null,
        displayOrder: data.displayOrder,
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
      .where(eq(galleryItems.id, itemId))
      .returning();

    await logActivity({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "gallery.updated",
      entityType: "gallery",
      entityId: updated.id,
      summary: `Updated gallery item "${updated.title}"`,
      ipAddress: getRequestIp(req),
    });

    revalidatePublicSite(["/"]);
    return NextResponse.json({ item: updated });
  } catch (err) {
    return handleApiError(err, "Failed to update gallery item.");
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { admin, error } = await requireAdminApi(req, {
    permission: "gallery.manage",
    mutate: true,
  });
  if (error) return error;

  const { id } = await context.params;
  const itemId = parseId(id);
  if (!itemId) {
    return NextResponse.json({ error: "Invalid gallery ID." }, { status: 400 });
  }

  try {
    const [existing] = await db
      .select()
      .from(galleryItems)
      .where(and(eq(galleryItems.id, itemId), isNull(galleryItems.deletedAt)))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Gallery item not found." }, { status: 404 });
    }

    await db
      .update(galleryItems)
      .set({
        deletedAt: new Date(),
        status: "archived",
        archivedById: admin.id,
        updatedById: admin.id,
        updatedAt: new Date(),
      })
      .where(eq(galleryItems.id, itemId));

    await logActivity({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "gallery.deleted",
      entityType: "gallery",
      entityId: itemId,
      summary: `Archived gallery item "${existing.title}"`,
      ipAddress: getRequestIp(req),
    });

    revalidatePublicSite(["/"]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, "Failed to archive gallery item.");
  }
}
