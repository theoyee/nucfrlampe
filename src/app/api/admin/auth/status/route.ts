import { NextResponse } from "next/server";
import { getAdminFromRequest, hasSuperAdmin } from "@/lib/auth";
import { isEmailConfigured } from "@/lib/email";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { isDatabaseConfigured } from "@/db";

export async function GET(req: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        databaseConfigured: false,
        needsSetup: false,
        user: null,
        emailConfigured: isEmailConfigured(),
        cloudinaryConfigured: isCloudinaryConfigured(),
      },
      { status: 503 },
    );
  }

  try {
    const [superAdminExists, admin] = await Promise.all([
      hasSuperAdmin(),
      getAdminFromRequest(req),
    ]);

    return NextResponse.json({
      databaseConfigured: true,
      needsSetup: !superAdminExists,
      user: admin,
      emailConfigured: isEmailConfigured(),
      cloudinaryConfigured: isCloudinaryConfigured(),
    });
  } catch (err) {
    console.error("Failed to check admin auth status:", err);
    return NextResponse.json(
      { error: "Unable to verify administrator status right now." },
      { status: 503 },
    );
  }
}
