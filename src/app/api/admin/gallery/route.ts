import { NextResponse } from "next/server";
import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { galleryItems } from "@/db/schema";
import { getRequestIp } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { gallerySchema } from "@/lib/validators";
import {
  handleApiError,
  requireAdminApi,
  revalidatePublicSite,
  saveRevision,
} from "@/lib/admin-api";

export async function GET(req: Request) {
  const { error } = await requireAdminApi(req, { permission: "gallery.manage" });
  if (error) return error;

  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status")?.trim() || "all";

    const conditions = [isNull(galleryItems.deletedAt)];
    if (
      status === "draft" ||
      status === "published" ||
      status === "scheduled" ||
      status === "archived"
    ) {
      conditions.push(eq(galleryItems.status, status));
    }

    const items = await db
      .select()
      .from(galleryItems)
      .where(and(...conditions))
      .orderBy(asc(galleryItems.displayOrder), asc(galleryItems.id));

    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err, "Failed to load gallery items.");
  }
}

export async function POST(req: Request) {
  const { admin, error } = await requireAdminApi(req, {
    permission: "gallery.manage",
    mutate: true,
  });
  if (error) return error;

  try {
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
    const [created] = await db
      .insert(galleryItems)
      .values({
        title: data.title,
        caption: data.caption,
        category: data.category,
        imageUrl: data.imageUrl,
        mediaAssetId: data.mediaAssetId ?? null,
        displayOrder: data.displayOrder,
        status: data.status,
        publishedAt: data.status === "published" ? now : null,
        createdById: admin.id,
        updatedById: admin.id,
        publishedById: data.status === "published" ? admin.id : null,
      })
      .returning();

    await saveRevision({
      entityType: "gallery",
      entityId: created.id,
      snapshot: created as unknown as Record<string, unknown>,
      actorUserId: admin.id,
      note: "Initial gallery item created",
    });

    await logActivity({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "gallery.created",
      entityType: "gallery",
      entityId: created.id,
      summary: `Added gallery item "${created.title}"`,
      ipAddress: getRequestIp(req),
    });

    revalidatePublicSite(["/"]);
    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Failed to create gallery item.");
  }
}
