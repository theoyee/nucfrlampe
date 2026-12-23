import { NextResponse } from "next/server";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { resources } from "@/db/schema";
import { getRequestIp } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { resourceSchema } from "@/lib/validators";
import {
  handleApiError,
  requireAdminApi,
  revalidatePublicSite,
  saveRevision,
} from "@/lib/admin-api";

export async function GET(req: Request) {
  const { error } = await requireAdminApi(req, { permission: "resources.manage" });
  if (error) return error;

  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status")?.trim() || "all";

    const conditions = [isNull(resources.deletedAt)];
    if (
      status === "draft" ||
      status === "published" ||
      status === "scheduled" ||
      status === "archived"
    ) {
      conditions.push(eq(resources.status, status));
    }

    const items = await db
      .select()
      .from(resources)
      .where(and(...conditions))
      .orderBy(desc(resources.updatedAt));

    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err, "Failed to load resources.");
  }
}

export async function POST(req: Request) {
  const { admin, error } = await requireAdminApi(req, {
    permission: "resources.manage",
    mutate: true,
  });
  if (error) return error;

  try {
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
    const [created] = await db
      .insert(resources)
      .values({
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
        publishedAt: data.status === "published" ? now : null,
        createdById: admin.id,
        updatedById: admin.id,
        publishedById: data.status === "published" ? admin.id : null,
      })
      .returning();

    await saveRevision({
      entityType: "resource",
      entityId: created.id,
      snapshot: created as unknown as Record<string, unknown>,
      actorUserId: admin.id,
      note: "Initial resource created",
    });

    await logActivity({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "resource.created",
      entityType: "resource",
      entityId: created.id,
      summary: `Created resource "${created.title}" (${created.status})`,
      ipAddress: getRequestIp(req),
    });

    revalidatePublicSite(["/resources"]);
    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Failed to create resource.");
  }
}
