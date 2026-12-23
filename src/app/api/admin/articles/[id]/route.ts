import { NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { articles } from "@/db/schema";
import { getRequestIp, hasPermission } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { articleSchema } from "@/lib/validators";
import {
  handleApiError,
  parseId,
  requireAdminApi,
  revalidatePublicSite,
  saveRevision,
} from "@/lib/admin-api";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { error } = await requireAdminApi(req, { permission: "newsroom.view" });
  if (error) return error;

  const { id } = await context.params;
  const articleId = parseId(id);
  if (!articleId) {
    return NextResponse.json({ error: "Invalid article ID." }, { status: 400 });
  }

  try {
    const [item] = await db
      .select()
      .from(articles)
      .where(and(eq(articles.id, articleId), isNull(articles.deletedAt)))
      .limit(1);

    if (!item) {
      return NextResponse.json({ error: "Article not found." }, { status: 404 });
    }
    return NextResponse.json({ item });
  } catch (err) {
    return handleApiError(err, "Failed to load article.");
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { admin, error } = await requireAdminApi(req, {
    permission: "newsroom.edit",
    mutate: true,
  });
  if (error) return error;

  const { id } = await context.params;
  const articleId = parseId(id);
  if (!articleId) {
    return NextResponse.json({ error: "Invalid article ID." }, { status: 400 });
  }

  try {
    const [existing] = await db
      .select()
      .from(articles)
      .where(and(eq(articles.id, articleId), isNull(articles.deletedAt)))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Article not found." }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    const parsed = articleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid article details." },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const statusChanging = data.status !== existing.status;
    if (statusChanging && !hasPermission(admin, "newsroom.publish")) {
      return NextResponse.json(
        { error: "Changing publishing status requires publish permission." },
        { status: 403 },
      );
    }

    const now = new Date();
    const publishedAt =
      data.status === "published" ? existing.publishedAt ?? now : existing.publishedAt;
    const scheduledFor =
      data.status === "scheduled" && data.scheduledFor
        ? new Date(data.scheduledFor)
        : null;

    await saveRevision({
      entityType: "article",
      entityId: existing.id,
      snapshot: existing as unknown as Record<string, unknown>,
      actorUserId: admin.id,
      note: statusChanging
        ? `Before status change (${existing.status} → ${data.status})`
        : "Before edit",
    });

    const [updated] = await db
      .update(articles)
      .set({
        slug: data.slug,
        title: data.title,
        excerpt: data.excerpt,
        body: data.body,
        categoryId: data.categoryId ?? null,
        authorName: data.authorName,
        featuredImageUrl: data.featuredImageUrl || "/union-news.webp",
        featuredImageAssetId: data.featuredImageAssetId ?? null,
        isFeatured: data.isFeatured,
        status: data.status,
        publishedLabel: data.publishedLabel ?? null,
        publishedAt,
        scheduledFor,
        seoTitle: data.seoTitle ?? null,
        seoDescription: data.seoDescription ?? null,
        updatedById: admin.id,
        publishedById:
          data.status === "published" ? admin.id : existing.publishedById,
        archivedById:
          data.status === "archived" ? admin.id : existing.archivedById,
        updatedAt: now,
      })
      .where(eq(articles.id, articleId))
      .returning();

    await logActivity({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: statusChanging ? `article.${data.status}` : "article.updated",
      entityType: "article",
      entityId: updated.id,
      summary: `Updated article "${updated.title}" (${updated.status})`,
      ipAddress: getRequestIp(req),
    });

    revalidatePublicSite([
      "/newsroom",
      "/newsroom/featured",
      `/newsroom/${existing.slug}`,
      `/newsroom/${updated.slug}`,
    ]);

    return NextResponse.json({ item: updated });
  } catch (err) {
    return handleApiError(err, "Failed to update article.");
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { admin, error } = await requireAdminApi(req, {
    permission: "newsroom.delete",
    mutate: true,
  });
  if (error) return error;

  const { id } = await context.params;
  const articleId = parseId(id);
  if (!articleId) {
    return NextResponse.json({ error: "Invalid article ID." }, { status: 400 });
  }

  try {
    const [existing] = await db
      .select()
      .from(articles)
      .where(and(eq(articles.id, articleId), isNull(articles.deletedAt)))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Article not found." }, { status: 404 });
    }

    await db
      .update(articles)
      .set({
        deletedAt: new Date(),
        status: "archived",
        archivedById: admin.id,
        updatedById: admin.id,
        updatedAt: new Date(),
      })
      .where(eq(articles.id, articleId));

    await logActivity({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "article.deleted",
      entityType: "article",
      entityId: articleId,
      summary: `Archived and removed article "${existing.title}"`,
      ipAddress: getRequestIp(req),
    });

    revalidatePublicSite([
      "/newsroom",
      "/newsroom/featured",
      `/newsroom/${existing.slug}`,
    ]);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, "Failed to delete article.");
  }
}
