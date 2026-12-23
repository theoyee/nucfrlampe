import { NextResponse } from "next/server";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  activityLogs,
  articles,
  branches,
  galleryItems,
  homepageSlides,
  invitations,
  leadershipProfiles,
  mediaAssets,
  resources,
  sectorsTable,
  users,
} from "@/db/schema";
import { hasPermission } from "@/lib/auth";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { isEmailConfigured } from "@/lib/email";
import { handleApiError, requireAdminApi } from "@/lib/admin-api";

export async function GET(req: Request) {
  const { admin, error } = await requireAdminApi(req);
  if (error) return error;

  try {
    const [
      articleCounts,
      leadershipCounts,
      sectorCount,
      branchCount,
      resourceCount,
      galleryCount,
      slideCount,
      mediaCount,
      pendingInvites,
      activeUsers,
      recentArticles,
      recentLogs,
    ] = await Promise.all([
      db
        .select({
          status: articles.status,
          count: sql<number>`count(*)::int`,
        })
        .from(articles)
        .where(isNull(articles.deletedAt))
        .groupBy(articles.status),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(leadershipProfiles)
        .where(isNull(leadershipProfiles.deletedAt)),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(sectorsTable)
        .where(isNull(sectorsTable.deletedAt)),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(branches)
        .where(isNull(branches.deletedAt)),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(resources)
        .where(isNull(resources.deletedAt)),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(galleryItems)
        .where(isNull(galleryItems.deletedAt)),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(homepageSlides)
        .where(isNull(homepageSlides.deletedAt)),
      db.select({ count: sql<number>`count(*)::int` }).from(mediaAssets),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(invitations)
        .where(eq(invitations.status, "pending")),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(users)
        .where(eq(users.status, "active")),
      db
        .select({
          id: articles.id,
          title: articles.title,
          slug: articles.slug,
          status: articles.status,
          updatedAt: articles.updatedAt,
          authorName: articles.authorName,
        })
        .from(articles)
        .where(isNull(articles.deletedAt))
        .orderBy(desc(articles.updatedAt))
        .limit(6),
      hasPermission(admin, "activity_logs.view")
        ? db
            .select({
              id: activityLogs.id,
              actorEmail: activityLogs.actorEmail,
              action: activityLogs.action,
              entityType: activityLogs.entityType,
              summary: activityLogs.summary,
              createdAt: activityLogs.createdAt,
            })
            .from(activityLogs)
            .orderBy(desc(activityLogs.createdAt))
            .limit(10)
        : Promise.resolve([]),
    ]);

    const statusTotals = { draft: 0, published: 0, scheduled: 0, archived: 0 };
    for (const row of articleCounts) {
      if (row.status in statusTotals) {
        statusTotals[row.status] = row.count;
      }
    }

    const totalArticles =
      statusTotals.draft +
      statusTotals.published +
      statusTotals.scheduled +
      statusTotals.archived;

    const notifications: { id: string; label: string; href: string; count: number }[] = [];
    if (statusTotals.draft > 0 && hasPermission(admin, "newsroom.view")) {
      notifications.push({
        id: "draft-articles",
        label: `${statusTotals.draft} draft ${statusTotals.draft === 1 ? "article" : "articles"} awaiting review`,
        href: "/admin/newsroom/",
        count: statusTotals.draft,
      });
    }
    if (pendingInvites[0]?.count > 0 && hasPermission(admin, "users.view")) {
      notifications.push({
        id: "pending-invites",
        label: `${pendingInvites[0].count} pending administrator ${pendingInvites[0].count === 1 ? "invitation" : "invitations"}`,
        href: "/admin/users/",
        count: pendingInvites[0].count,
      });
    }

    return NextResponse.json({
      stats: {
        articles: totalArticles,
        articlesByStatus: statusTotals,
        leadership: leadershipCounts[0]?.count ?? 0,
        sectors: sectorCount[0]?.count ?? 0,
        branches: branchCount[0]?.count ?? 0,
        resources: resourceCount[0]?.count ?? 0,
        gallery: galleryCount[0]?.count ?? 0,
        slides: slideCount[0]?.count ?? 0,
        media: mediaCount[0]?.count ?? 0,
        activeUsers: activeUsers[0]?.count ?? 0,
        pendingInvites: pendingInvites[0]?.count ?? 0,
      },
      integrations: {
        cloudinaryConfigured: isCloudinaryConfigured(),
        emailConfigured: isEmailConfigured(),
      },
      recentArticles,
      recentLogs,
      notifications,
    });
  } catch (err) {
    return handleApiError(err, "Failed to load dashboard overview.");
  }
}

export const dynamic = "force-dynamic";
