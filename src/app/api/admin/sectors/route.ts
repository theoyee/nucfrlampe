import { NextResponse } from "next/server";
import { asc, isNull } from "drizzle-orm";
import { db } from "@/db";
import { sectorsTable } from "@/db/schema";
import { getRequestIp } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { sectorSchema } from "@/lib/validators";
import {
  handleApiError,
  requireAdminApi,
  revalidatePublicSite,
  safeJsonParse,
  saveRevision,
} from "@/lib/admin-api";

export async function GET(req: Request) {
  const { error } = await requireAdminApi(req, {
    anyPermission: ["sectors.manage", "branches.manage"],
  });
  if (error) return error;

  try {
    const rows = await db
      .select()
      .from(sectorsTable)
      .where(isNull(sectorsTable.deletedAt))
      .orderBy(asc(sectorsTable.displayOrder), asc(sectorsTable.id));

    return NextResponse.json({
      items: rows.map((row) => ({
        ...row,
        activities: safeJsonParse<string[]>(row.activitiesJson, []),
        companies: safeJsonParse<
          { name: string; location: string; products: string; website?: string }[]
        >(row.companiesJson, []),
      })),
    });
  } catch (err) {
    return handleApiError(err, "Failed to load industry sectors.");
  }
}

export async function POST(req: Request) {
  const { admin, error } = await requireAdminApi(req, {
    permission: "sectors.manage",
    mutate: true,
  });
  if (error) return error;

  try {
    const body = await req.json().catch(() => null);
    const parsed = sectorSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid sector details." },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const [created] = await db
      .insert(sectorsTable)
      .values({
        slug: data.slug,
        name: data.name,
        icon: data.icon,
        description: data.description,
        overview: data.overview,
        activitiesJson: JSON.stringify(data.activities),
        companiesJson: JSON.stringify(data.companies),
        imageUrl: data.imageUrl || null,
        displayOrder: data.displayOrder,
        status: data.status,
        isActive: data.isActive,
        createdById: admin.id,
        updatedById: admin.id,
        publishedById: data.status === "published" ? admin.id : null,
      })
      .returning();

    await saveRevision({
      entityType: "sector",
      entityId: created.id,
      snapshot: created as unknown as Record<string, unknown>,
      actorUserId: admin.id,
      note: "Initial sector created",
    });

    await logActivity({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "sector.created",
      entityType: "sector",
      entityId: created.id,
      summary: `Created industry sector "${created.name}"`,
      ipAddress: getRequestIp(req),
    });

    revalidatePublicSite(["/sectors", `/sectors/${created.slug}`]);
    return NextResponse.json(
      {
        item: {
          ...created,
          activities: data.activities,
          companies: data.companies,
        },
      },
      { status: 201 },
    );
  } catch (err) {
    return handleApiError(err, "Failed to create sector.");
  }
}
