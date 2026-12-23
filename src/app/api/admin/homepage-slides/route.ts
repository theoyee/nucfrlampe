import { NextResponse } from "next/server";
import { asc, isNull } from "drizzle-orm";
import { db } from "@/db";
import { homepageSlides } from "@/db/schema";
import { getRequestIp } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { slideSchema } from "@/lib/validators";
import {
  handleApiError,
  requireAdminApi,
  revalidatePublicSite,
  safeJsonParse,
  saveRevision,
} from "@/lib/admin-api";

export async function GET(req: Request) {
  const { error } = await requireAdminApi(req, { permission: "homepage.manage" });
  if (error) return error;

  try {
    const rows = await db
      .select()
      .from(homepageSlides)
      .where(isNull(homepageSlides.deletedAt))
      .orderBy(asc(homepageSlides.displayOrder), asc(homepageSlides.id));

    return NextResponse.json({
      items: rows.map((row) => ({
        ...row,
        titleLines: safeJsonParse<string[]>(row.titleLinesJson, []),
      })),
    });
  } catch (err) {
    return handleApiError(err, "Failed to load homepage slides.");
  }
}

export async function POST(req: Request) {
  const { admin, error } = await requireAdminApi(req, {
    permission: "homepage.manage",
    mutate: true,
  });
  if (error) return error;

  try {
    const body = await req.json().catch(() => null);
    const parsed = slideSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid slide details." },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const [created] = await db
      .insert(homepageSlides)
      .values({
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
        createdById: admin.id,
        updatedById: admin.id,
        publishedById: data.status === "published" ? admin.id : null,
      })
      .returning();

    await saveRevision({
      entityType: "homepage_slide",
      entityId: created.id,
      snapshot: created as unknown as Record<string, unknown>,
      actorUserId: admin.id,
      note: "Initial homepage slide created",
    });

    await logActivity({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "homepage_slide.created",
      entityType: "homepage_slide",
      entityId: created.id,
      summary: `Created hero slide "${created.kicker}"`,
      ipAddress: getRequestIp(req),
    });

    revalidatePublicSite(["/"]);
    return NextResponse.json(
      { item: { ...created, titleLines: data.titleLines } },
      { status: 201 },
    );
  } catch (err) {
    return handleApiError(err, "Failed to create homepage slide.");
  }
}
