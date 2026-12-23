import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { articleCategories } from "@/db/schema";
import { handleApiError, requireAdminApi, slugify } from "@/lib/admin-api";

const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(300).optional().default(""),
});

export async function GET(req: Request) {
  const { error } = await requireAdminApi(req, { permission: "newsroom.view" });
  if (error) return error;

  try {
    const items = await db
      .select()
      .from(articleCategories)
      .orderBy(articleCategories.displayOrder, articleCategories.name);
    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err, "Failed to load categories.");
  }
}

export async function POST(req: Request) {
  const { error } = await requireAdminApi(req, {
    permission: "newsroom.publish",
    mutate: true,
  });
  if (error) return error;

  try {
    const body = await req.json().catch(() => null);
    const parsed = categorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid category name." },
        { status: 400 },
      );
    }

    const [created] = await db
      .insert(articleCategories)
      .values({
        name: parsed.data.name,
        slug: slugify(parsed.data.name),
        description: parsed.data.description,
      })
      .returning();

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Failed to create category.");
  }
}
