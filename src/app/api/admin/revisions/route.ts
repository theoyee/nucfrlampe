import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  articles,
  branches,
  contentRevisions,
  galleryItems,
  homepageSlides,
  leadershipProfiles,
  resources,
  sectorsTable,
  users,
} from "@/db/schema";
import { getRequestIp, hasPermission } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import {
  handleApiError,
  parseId,
  requireAdminApi,
  revalidatePublicSite,
  safeJsonParse,
} from "@/lib/admin-api";

const ENTITY_PERMISSION: Record<string, string> = {
  article: "newsroom.edit",
  leadership: "leadership.edit",
  sector: "sectors.manage",
  branch: "branches.manage",
  resource: "resources.manage",
  gallery: "gallery.manage",
  homepage_slide: "homepage.manage",
};

const restoreSchema = z.object({
  revisionId: z.number().int().positive(),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const entityType = searchParams.get("entityType")?.trim() || "";
  const entityId = parseId(searchParams.get("entityId")?.trim() || "");
  const requiredPermission = ENTITY_PERMISSION[entityType];

  if (!requiredPermission || !entityId) {
    return NextResponse.json(
      { error: "Valid entityType and entityId are required." },
      { status: 400 },
    );
  }

  const { error } = await requireAdminApi(req, {
    permission: requiredPermission,
  });
  if (error) return error;

  try {
    const items = await db
      .select({
        id: contentRevisions.id,
        entityType: contentRevisions.entityType,
        entityId: contentRevisions.entityId,
        note: contentRevisions.note,
        snapshotJson: contentRevisions.snapshotJson,
        createdAt: contentRevisions.createdAt,
        actorEmail: users.email,
        actorName: users.name,
      })
      .from(contentRevisions)
      .leftJoin(users, eq(users.id, contentRevisions.createdById))
      .where(
        and(
          eq(contentRevisions.entityType, entityType),
          eq(contentRevisions.entityId, entityId),
        ),
      )
      .orderBy(desc(contentRevisions.createdAt))
      .limit(30);

    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err, "Failed to load revision history.");
  }
}

export async function POST(req: Request) {
  const { admin, error } = await requireAdminApi(req, { mutate: true });
  if (error) return error;

  try {
    const body = await req.json().catch(() => null);
    const parsed = restoreSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Valid revisionId is required." }, { status: 400 });
    }

    const [revision] = await db
      .select()
      .from(contentRevisions)
      .where(eq(contentRevisions.id, parsed.data.revisionId))
      .limit(1);

    if (!revision) {
      return NextResponse.json({ error: "Revision not found." }, { status: 404 });
    }

    const requiredPermission = ENTITY_PERMISSION[revision.entityType];
    if (!requiredPermission || !hasPermission(admin, requiredPermission)) {
      return NextResponse.json(
        { error: "You do not have permission to restore this revision." },
        { status: 403 },
      );
    }

    const snap = safeJsonParse<Record<string, unknown>>(revision.snapshotJson, {});
    const now = new Date();
    const id = revision.entityId;

    switch (revision.entityType) {
      case "article":
        await db
          .update(articles)
          .set({
            title: String(snap.title ?? ""),
            slug: String(snap.slug ?? ""),
            excerpt: String(snap.excerpt ?? ""),
            body: String(snap.body ?? ""),
            authorName: String(snap.authorName ?? ""),
            featuredImageUrl: String(snap.featuredImageUrl ?? "/union-news.webp"),
            isFeatured: Boolean(snap.isFeatured),
            publishedLabel: snap.publishedLabel ? String(snap.publishedLabel) : null,
            seoTitle: snap.seoTitle ? String(snap.seoTitle) : null,
            seoDescription: snap.seoDescription ? String(snap.seoDescription) : null,
            updatedById: admin.id,
            updatedAt: now,
          })
          .where(eq(articles.id, id));
        revalidatePublicSite(["/newsroom", "/newsroom/featured"]);
        break;
      case "leadership":
        await db
          .update(leadershipProfiles)
          .set({
            name: String(snap.name ?? ""),
            position: String(snap.position ?? ""),
            department: snap.department ? String(snap.department) : null,
            biography: String(snap.biography ?? ""),
            photoUrl: String(snap.photoUrl ?? ""),
            socialFacebook: snap.socialFacebook ? String(snap.socialFacebook) : null,
            socialX: snap.socialX ? String(snap.socialX) : null,
            socialLinkedIn: snap.socialLinkedIn ? String(snap.socialLinkedIn) : null,
            displayOrder: Number(snap.displayOrder ?? 0),
            updatedById: admin.id,
            updatedAt: now,
          })
          .where(eq(leadershipProfiles.id, id));
        revalidatePublicSite(["/leadership"]);
        break;
      case "sector":
        await db
          .update(sectorsTable)
          .set({
            name: String(snap.name ?? ""),
            description: String(snap.description ?? ""),
            overview: String(snap.overview ?? ""),
            activitiesJson: String(snap.activitiesJson ?? "[]"),
            companiesJson: String(snap.companiesJson ?? "[]"),
            displayOrder: Number(snap.displayOrder ?? 0),
            updatedById: admin.id,
            updatedAt: now,
          })
          .where(eq(sectorsTable.id, id));
        revalidatePublicSite(["/sectors"]);
        break;
      case "branch":
        await db
          .update(branches)
          .set({
            name: String(snap.name ?? ""),
            state: String(snap.state ?? ""),
            town: String(snap.town ?? ""),
            sectorSlug: snap.sectorSlug ? String(snap.sectorSlug) : null,
            address: String(snap.address ?? ""),
            phone: snap.phone ? String(snap.phone) : null,
            email: snap.email ? String(snap.email) : null,
            description: String(snap.description ?? ""),
            updatedById: admin.id,
            updatedAt: now,
          })
          .where(eq(branches.id, id));
        revalidatePublicSite(["/branches"]);
        break;
      case "resource":
        await db
          .update(resources)
          .set({
            title: String(snap.title ?? ""),
            documentType: String(snap.documentType ?? ""),
            category: String(snap.category ?? "General"),
            description: String(snap.description ?? ""),
            fileUrl: snap.fileUrl ? String(snap.fileUrl) : null,
            publishedLabel: snap.publishedLabel ? String(snap.publishedLabel) : null,
            updatedById: admin.id,
            updatedAt: now,
          })
          .where(eq(resources.id, id));
        revalidatePublicSite(["/resources"]);
        break;
      case "gallery":
        await db
          .update(galleryItems)
          .set({
            title: String(snap.title ?? ""),
            caption: String(snap.caption ?? ""),
            category: String(snap.category ?? "General"),
            imageUrl: String(snap.imageUrl ?? ""),
            displayOrder: Number(snap.displayOrder ?? 0),
            updatedById: admin.id,
            updatedAt: now,
          })
          .where(eq(galleryItems.id, id));
        revalidatePublicSite(["/"]);
        break;
      case "homepage_slide":
        await db
          .update(homepageSlides)
          .set({
            kicker: String(snap.kicker ?? ""),
            titleLinesJson: String(snap.titleLinesJson ?? "[]"),
            copy: String(snap.copy ?? ""),
            ctaLabel: String(snap.ctaLabel ?? ""),
            ctaHref: String(snap.ctaHref ?? "/"),
            photoUrl: String(snap.photoUrl ?? ""),
            mobilePhotoUrl: String(snap.mobilePhotoUrl ?? ""),
            position: String(snap.position ?? "center 30%"),
            mobilePosition: String(snap.mobilePosition ?? "center 20%"),
            altText: String(snap.altText ?? ""),
            displayOrder: Number(snap.displayOrder ?? 0),
            updatedById: admin.id,
            updatedAt: now,
          })
          .where(eq(homepageSlides.id, id));
        revalidatePublicSite(["/"]);
        break;
      default:
        return NextResponse.json({ error: "Unsupported entity type." }, { status: 400 });
    }

    await logActivity({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "revision.restored",
      entityType: revision.entityType,
      entityId: revision.entityId,
      summary: `Restored revision #${revision.id} for ${revision.entityType} #${revision.entityId}`,
      ipAddress: getRequestIp(req),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, "Failed to restore revision.");
  }
}
