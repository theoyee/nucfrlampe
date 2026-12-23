import { NextResponse } from "next/server";
import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { activityLogs } from "@/db/schema";
import { handleApiError, requireAdminApi } from "@/lib/admin-api";

export async function GET(req: Request) {
  const { error } = await requireAdminApi(req, {
    permission: "activity_logs.view",
  });
  if (error) return error;

  try {
    const { searchParams } = new URL(req.url);
    const page = Math.max(1, Number(searchParams.get("page") || 1) || 1);
    const pageSize = Math.min(100, Math.max(10, Number(searchParams.get("pageSize") || 25) || 25));
    const entityType = searchParams.get("entityType")?.trim() || "";
    const query = searchParams.get("q")?.trim() || "";

    const conditions: SQL[] = [];
    if (entityType && entityType !== "all") {
      conditions.push(eq(activityLogs.entityType, entityType));
    }
    if (query) {
      const pattern = `%${query}%`;
      conditions.push(
        or(
          ilike(activityLogs.summary, pattern),
          ilike(activityLogs.actorEmail, pattern),
          ilike(activityLogs.action, pattern),
        )!,
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [items, totalRows] = await Promise.all([
      db
        .select({
          id: activityLogs.id,
          actorUserId: activityLogs.actorUserId,
          actorEmail: activityLogs.actorEmail,
          action: activityLogs.action,
          entityType: activityLogs.entityType,
          entityId: activityLogs.entityId,
          summary: activityLogs.summary,
          metadataJson: activityLogs.metadataJson,
          ipAddress: activityLogs.ipAddress,
          createdAt: activityLogs.createdAt,
        })
        .from(activityLogs)
        .where(whereClause)
        .orderBy(desc(activityLogs.createdAt))
        .limit(pageSize)
        .offset((page - 1) * pageSize),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(activityLogs)
        .where(whereClause),
    ]);

    return NextResponse.json({
      items,
      total: totalRows[0]?.count ?? 0,
      page,
      pageSize,
    });
  } catch (err) {
    return handleApiError(err, "Failed to load activity logs.");
  }
}
