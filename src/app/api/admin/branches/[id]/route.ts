import { NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { branches } from "@/db/schema";
import { getRequestIp } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { branchSchema } from "@/lib/validators";
import {
  handleApiError,
  parseId,
  requireAdminApi,
  revalidatePublicSite,
  saveRevision,
} from "@/lib/admin-api";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { admin, error } = await requireAdminApi(req, {
    permission: "branches.manage",
    mutate: true,
  });
  if (error) return error;

  const { id } = await context.params;
  const branchId = parseId(id);
  if (!branchId) {
    return NextResponse.json({ error: "Invalid branch ID." }, { status: 400 });
  }

  try {
    const [existing] = await db
      .select()
      .from(branches)
      .where(and(eq(branches.id, branchId), isNull(branches.deletedAt)))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Branch not found." }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    const parsed = branchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid branch details." },
        { status: 400 },
      );
    }

    const data = parsed.data;
    await saveRevision({
      entityType: "branch",
      entityId: existing.id,
      snapshot: existing as unknown as Record<string, unknown>,
      actorUserId: admin.id,
      note: "Before branch update",
    });

    const [updated] = await db
      .update(branches)
      .set({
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
        updatedById: admin.id,
        publishedById:
          data.status === "published" ? admin.id : existing.publishedById,
        archivedById:
          data.status === "archived" ? admin.id : existing.archivedById,
        updatedAt: new Date(),
      })
      .where(eq(branches.id, branchId))
      .returning();

    await logActivity({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "branch.updated",
      entityType: "branch",
      entityId: updated.id,
      summary: `Updated branch "${updated.name}" (${updated.status})`,
      ipAddress: getRequestIp(req),
    });

    revalidatePublicSite(["/branches"]);
    return NextResponse.json({ item: updated });
  } catch (err) {
    return handleApiError(err, "Failed to update branch.");
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { admin, error } = await requireAdminApi(req, {
    permission: "branches.manage",
    mutate: true,
  });
  if (error) return error;

  const { id } = await context.params;
  const branchId = parseId(id);
  if (!branchId) {
    return NextResponse.json({ error: "Invalid branch ID." }, { status: 400 });
  }

  try {
    const [existing] = await db
      .select()
      .from(branches)
      .where(and(eq(branches.id, branchId), isNull(branches.deletedAt)))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Branch not found." }, { status: 404 });
    }

    await db
      .update(branches)
      .set({
        deletedAt: new Date(),
        status: "archived",
        isActive: false,
        archivedById: admin.id,
        updatedById: admin.id,
        updatedAt: new Date(),
      })
      .where(eq(branches.id, branchId));

    await logActivity({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "branch.deleted",
      entityType: "branch",
      entityId: branchId,
      summary: `Archived branch "${existing.name}"`,
      ipAddress: getRequestIp(req),
    });

    revalidatePublicSite(["/branches"]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, "Failed to archive branch.");
  }
}
