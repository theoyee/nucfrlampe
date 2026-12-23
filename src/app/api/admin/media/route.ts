import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { mediaAssets } from "@/db/schema";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { handleApiError, requireAdminApi } from "@/lib/admin-api";

export async function GET(req: Request) {
  const { error } = await requireAdminApi(req, {
    anyPermission: [
      "media.manage",
      "newsroom.view",
      "leadership.view",
      "gallery.manage",
      "resources.manage",
      "homepage.manage",
      "sectors.manage",
      "branches.manage",
    ],
  });
  if (error) return error;

  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type")?.trim() || "";

    const items = await db
      .select()
      .from(mediaAssets)
      .where(type && type !== "all" ? eq(mediaAssets.resourceType, type) : undefined)
      .orderBy(desc(mediaAssets.createdAt))
      .limit(200);

    return NextResponse.json({
      items,
      cloudinaryConfigured: isCloudinaryConfigured(),
    });
  } catch (err) {
    return handleApiError(err, "Failed to load media library.");
  }
}
