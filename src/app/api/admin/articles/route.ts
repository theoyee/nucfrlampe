import { NextResponse } from "next/server";
import { and, desc, eq, ilike, isNull, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { articleCategories, articles } from "@/db/schema";
import { getRequestIp, hasPermission } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { articleSchema } from "@/lib/validators";
import {
  handleApiError,
  requireAdminApi,
  revalidatePublicSite,
  saveRevision,
} from "@/lib/admin-api";

export async function GET(req: Request) {
  const { error } = await requireAdminApi(req, { permission: "newsroom.view" });
  if (error) return error;

  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status")?.trim() || "all";
    const categoryId = searchParams.get("categoryId")?.trim() || "all";
    const q = searchParams.get("q")?.trim() || "";
    const page = Math.max(1, Number(searchParams.get("page") || 1) || 1);
    const pageSize = Math.min(50, Math.max(5, Number(searchParams.get("pageSize") || 15) || 15));

    const conditions: SQL[] = [isNull(articles.deletedAt)];
    if (
      status === "draft" ||
      status === "published" ||
      status === "scheduled" ||
      status === "archived"
    ) {
      conditions.push(eq(articles.status, status));
    }
    if (/^\d+$/.test(categoryId)) {
      conditions.push(eq(articles.categoryId, Number(categoryId)));
    }
    if (q) {
      const pattern = `%${q}%`;
      conditions.push(
        or(
          ilike(articles.title, pattern),
          ilike(articles.excerpt, pattern),
          ilike(articles.authorName, pattern),
          ilike(articles.slug, pattern),
        )!,
      );
    }

    const whereClause = and(...conditions);

    const [items, totalRows, categories] = await Promise.all([
      db
        .select({
          id: articles.id,
          slug: articles.slug,
          title: articles.title,
          excerpt: articles.excerpt,
          body: articles.body,
          categoryId: articles.categoryId,
          categoryName: articleCategories.name,
          authorName: articles.authorName,
          featuredImageUrl: articles.featuredImageUrl,
          featuredImageAssetId: articles.featuredImageAssetId,
          isFeatured: articles.isFeatured,
          status: articles.status,
          publishedLabel: articles.publishedLabel,
          publishedAt: articles.publishedAt,
          scheduledFor: articles.scheduledFor,
          seoTitle: articles.seoTitle,
          seoDescription: articles.seoDescription,
          createdAt: articles.createdAt,
          updatedAt: articles.updatedAt,
        })
        .from(articles)
        .leftJoin(articleCategories, eq(articleCategories.id, articles.categoryId))
        .where(whereClause)
        .orderBy(desc(articles.updatedAt))
        .limit(pageSize)
        .offset((page - 1) * pageSize),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(articles)
        .where(whereClause),
      db.select().from(articleCategories).orderBy(articleCategories.displayOrder),
    ]);

    return NextResponse.json({
      items,
      total: totalRows[0]?.count ?? 0,
      page,
      pageSize,
      categories,
    });
  } catch (err) {
    return handleApiError(err, "Failed to load newsroom articles.");
  }
}

export async function POST(req: Request) {
  const { admin, error } = await requireAdminApi(req, {
    permission: "newsroom.create",
    mutate: true,
  });
  if (error) return error;

  try {
    const body = await req.json().catch(() => null);
    const parsed = articleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid article details." },
        { status: 400 },
      );
    }

    const data = parsed.data;
    if (data.status !== "draft" && !hasPermission(admin, "newsroom.publish")) {
      return NextResponse.json(
        { error: "You can only save drafts. Publishing requires publish permission." },
        { status: 403 },
      );
    }

    const now = new Date();
    const publishedAt = data.status === "published" ? now : null;
    const scheduledFor =
      data.status === "scheduled" && data.scheduledFor
        ? new Date(data.scheduledFor)
        : null;

    const [created] = await db
      .insert(articles)
      .values({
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
        createdById: admin.id,
        updatedById: admin.id,
        publishedById: data.status === "published" ? admin.id : null,
      })
      .returning();

    await saveRevision({
      entityType: "article",
      entityId: created.id,
      snapshot: created as unknown as Record<string, unknown>,
      actorUserId: admin.id,
      note: "Initial article created",
    });

    await logActivity({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "article.created",
      entityType: "article",
      entityId: created.id,
      summary: `Created article "${created.title}" (${created.status})`,
      ipAddress: getRequestIp(req),
    });

    revalidatePublicSite(["/newsroom", "/newsroom/featured", `/newsroom/${created.slug}`]);

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Failed to create article.");
  }
}
