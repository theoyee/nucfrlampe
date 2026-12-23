import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { mediaAssets } from "@/db/schema";
import { getRequestIp } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { handleApiError, parseId, requireAdminApi } from "@/lib/admin-api";

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { admin, error } = await requireAdminApi(req, {
    permission: "media.manage",
    mutate: true,
  });
  if (error) return error;

  const { id } = await context.params;
  const assetId = parseId(id);
  if (!assetId) {
    return NextResponse.json({ error: "Invalid media ID." }, { status: 400 });
  }

  try {
    const [existing] = await db
      .select()
      .from(mediaAssets)
      .where(eq(mediaAssets.id, assetId))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Media item not found." }, { status: 404 });
    }

    await db.delete(mediaAssets).where(eq(mediaAssets.id, assetId));

    await logActivity({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "media.deleted",
      entityType: "media",
      entityId: assetId,
      summary: `Removed media library record: ${existing.title}`,
      ipAddress: getRequestIp(req),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, "Failed to delete media asset.");
  }
}
