import { NextResponse } from "next/server";
import { and, desc, eq, ilike, isNull, or, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { branches } from "@/db/schema";
import { getRequestIp } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { branchSchema } from "@/lib/validators";
import {
  handleApiError,
  requireAdminApi,
  revalidatePublicSite,
  saveRevision,
} from "@/lib/admin-api";

export async function GET(req: Request) {
  const { error } = await requireAdminApi(req, { permission: "branches.manage" });
  if (error) return error;

  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim() || "";
    const status = searchParams.get("status")?.trim() || "all";

    const conditions: SQL[] = [isNull(branches.deletedAt)];
    if (
      status === "draft" ||
      status === "published" ||
      status === "scheduled" ||
      status === "archived"
    ) {
      conditions.push(eq(branches.status, status));
    }
    if (q) {
      const pattern = `%${q}%`;
      conditions.push(
        or(
          ilike(branches.name, pattern),
          ilike(branches.state, pattern),
          ilike(branches.town, pattern),
          ilike(branches.address, pattern),
        )!,
      );
    }

    const items = await db
      .select()
      .from(branches)
      .where(and(...conditions))
      .orderBy(desc(branches.updatedAt));

    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err, "Failed to load branches.");
  }
}

export async function POST(req: Request) {
  const { admin, error } = await requireAdminApi(req, {
    permission: "branches.manage",
    mutate: true,
  });
  if (error) return error;

  try {
    const body = await req.json().catch(() => null);
    const parsed = branchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid branch details." },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const [created] = await db
      .insert(branches)
      .values({
        name: data.name,
        state: data.state,
        town: data.town,
        sectorSlug: data.sectorSlug || null,
        address: data.address,
        phone: data.phone || null,
        email: data.email || null,
        description: data.description,
        imageUrl: data.imageUrl || null,
        status: data.status,
        isActive: data.isActive,
        createdById: admin.id,
        updatedById: admin.id,
        publishedById: data.status === "published" ? admin.id : null,
      })
      .returning();

    await saveRevision({
      entityType: "branch",
      entityId: created.id,
      snapshot: created as unknown as Record<string, unknown>,
      actorUserId: admin.id,
      note: "Initial branch record created",
    });

    await logActivity({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "branch.created",
      entityType: "branch",
      entityId: created.id,
      summary: `Added branch "${created.name}" (${created.state})`,
      ipAddress: getRequestIp(req),
    });

    revalidatePublicSite(["/branches"]);
    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Failed to create branch.");
  }
}
