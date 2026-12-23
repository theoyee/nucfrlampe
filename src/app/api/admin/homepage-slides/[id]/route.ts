import { NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { homepageSlides } from "@/db/schema";
import { getRequestIp } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { slideSchema } from "@/lib/validators";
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
    permission: "homepage.manage",
    mutate: true,
  });
  if (error) return error;

  const { id } = await context.params;
  const slideId = parseId(id);
  if (!slideId) {
    return NextResponse.json({ error: "Invalid slide ID." }, { status: 400 });
  }

  try {
    const [existing] = await db
      .select()
      .from(homepageSlides)
      .where(and(eq(homepageSlides.id, slideId), isNull(homepageSlides.deletedAt)))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Slide not found." }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    const parsed = slideSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid slide details." },
        { status: 400 },
      );
    }

    const data = parsed.data;
    await saveRevision({
      entityType: "homepage_slide",
      entityId: existing.id,
      snapshot: existing as unknown as Record<string, unknown>,
      actorUserId: admin.id,
      note: "Before slide update",
    });

    const [updated] = await db
      .update(homepageSlides)
      .set({
        slideKey: data.slideKey,
        kicker: data.kicker,
        titleLinesJson: JSON.stringify(data.titleLines),
        copy: data.copy,
        ctaLabel: data.ctaLabel,
        ctaHref: data.ctaHref,
        photoUrl: data.photoUrl,
        mobilePhotoUrl: data.mobilePhotoUrl,
        position: data.position,
        mobilePosition: data.mobilePosition,
        altText: data.altText,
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
      .where(eq(homepageSlides.id, slideId))
      .returning();

    await logActivity({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "homepage_slide.updated",
      entityType: "homepage_slide",
      entityId: updated.id,
      summary: `Updated hero slide "${updated.kicker}" (${updated.status})`,
      ipAddress: getRequestIp(req),
    });

    revalidatePublicSite(["/"]);
    return NextResponse.json({
      item: { ...updated, titleLines: data.titleLines },
    });
  } catch (err) {
    return handleApiError(err, "Failed to update homepage slide.");
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { admin, error } = await requireAdminApi(req, {
    permission: "homepage.manage",
    mutate: true,
  });
  if (error) return error;

  const { id } = await context.params;
  const slideId = parseId(id);
  if (!slideId) {
    return NextResponse.json({ error: "Invalid slide ID." }, { status: 400 });
  }

  try {
    const [existing] = await db
      .select()
      .from(homepageSlides)
      .where(and(eq(homepageSlides.id, slideId), isNull(homepageSlides.deletedAt)))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Slide not found." }, { status: 404 });
    }

    await db
      .update(homepageSlides)
      .set({
        deletedAt: new Date(),
        status: "archived",
        isActive: false,
        archivedById: admin.id,
        updatedById: admin.id,
        updatedAt: new Date(),
      })
      .where(eq(homepageSlides.id, slideId));

    await logActivity({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "homepage_slide.deleted",
      entityType: "homepage_slide",
      entityId: slideId,
      summary: `Archived hero slide "${existing.kicker}"`,
      ipAddress: getRequestIp(req),
    });

    revalidatePublicSite(["/"]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, "Failed to archive homepage slide.");
  }
}
