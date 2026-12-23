import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { siteSettings } from "@/db/schema";
import { getRequestIp } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { isSafeUrlOrPath, siteSettingsUpdateSchema } from "@/lib/validators";
import {
  handleApiError,
  requireAdminApi,
  revalidatePublicSite,
} from "@/lib/admin-api";

export async function GET(req: Request) {
  const { error } = await requireAdminApi(req, { permission: "settings.manage" });
  if (error) return error;

  try {
    const items = await db
      .select()
      .from(siteSettings)
      .orderBy(asc(siteSettings.groupName), asc(siteSettings.id));
    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err, "Failed to load site settings.");
  }
}

export async function PATCH(req: Request) {
  const { admin, error } = await requireAdminApi(req, {
    permission: "settings.manage",
    mutate: true,
  });
  if (error) return error;

  try {
    const body = await req.json().catch(() => null);
    const parsed = siteSettingsUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid settings payload." },
        { status: 400 },
      );
    }

    for (const entry of parsed.data.settings) {
      if (entry.key.startsWith("social_") && entry.value && !isSafeUrlOrPath(entry.value)) {
        return NextResponse.json(
          { error: `Social URL for "${entry.key}" must be a valid https:// or http:// URL.` },
          { status: 400 },
        );
      }
    }

    const updatedKeys: string[] = [];
    await db.transaction(async (tx) => {
      for (const entry of parsed.data.settings) {
        const res = await tx
          .update(siteSettings)
          .set({
            value: entry.value,
            updatedById: admin.id,
            updatedAt: new Date(),
          })
          .where(eq(siteSettings.key, entry.key))
          .returning({ key: siteSettings.key });
        if (res.length > 0) updatedKeys.push(entry.key);
      }
    });

    await logActivity({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "settings.updated",
      entityType: "settings",
      summary: `Updated ${updatedKeys.length} site setting(s)`,
      metadata: { keys: updatedKeys },
      ipAddress: getRequestIp(req),
    });

    revalidatePublicSite(["/", "/contact", "/about"]);
    return NextResponse.json({ ok: true, updatedKeys });
  } catch (err) {
    return handleApiError(err, "Failed to update site settings.");
  }
}
