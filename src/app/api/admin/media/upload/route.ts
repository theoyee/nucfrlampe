import { NextResponse } from "next/server";
import { db } from "@/db";
import { mediaAssets } from "@/db/schema";
import { getRequestIp } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import {
  ALLOWED_DOCUMENT_MIME_TYPES,
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_DOCUMENT_BYTES,
  MAX_IMAGE_BYTES,
  isCloudinaryConfigured,
  uploadBufferToCloudinary,
} from "@/lib/cloudinary";
import { handleApiError, requireAdminApi } from "@/lib/admin-api";

export async function POST(req: Request) {
  const { admin, error } = await requireAdminApi(req, {
    permission: "media.manage",
    mutate: true,
  });
  if (error) return error;

  if (!isCloudinaryConfigured()) {
    return NextResponse.json(
      {
        error:
          "Cloudinary media uploads are not configured yet. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in environment variables.",
      },
      { status: 503 },
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please attach a file to upload." },
        { status: 400 },
      );
    }

    const mimeType = file.type || "";
    const isImage = ALLOWED_IMAGE_MIME_TYPES.has(mimeType);
    const isDocument = ALLOWED_DOCUMENT_MIME_TYPES.has(mimeType);

    if (!isImage && !isDocument) {
      return NextResponse.json(
        {
          error:
            "Unsupported file type. Upload JPEG, PNG, WebP, GIF images or PDF, Office, or plain text documents.",
        },
        { status: 400 },
      );
    }

    const maxBytes = isImage ? MAX_IMAGE_BYTES : MAX_DOCUMENT_BYTES;
    if (file.size === 0 || file.size > maxBytes) {
      return NextResponse.json(
        {
          error: isImage
            ? "Image must be smaller than 10 MB."
            : "Document must be smaller than 20 MB.",
        },
        { status: 400 },
      );
    }

    const folderInput = String(formData.get("folder") || "nucfrlanmpe")
      .replace(/[^a-zA-Z0-9/_-]/g, "")
      .slice(0, 80);
    const folder = folderInput || "nucfrlanmpe";
    const title =
      String(formData.get("title") || file.name)
        .trim()
        .slice(0, 180) || file.name;
    const altText = String(formData.get("altText") || "").trim().slice(0, 240);

    const buffer = Buffer.from(await file.arrayBuffer());
    const uploaded = await uploadBufferToCloudinary({
      buffer,
      filename: file.name,
      folder,
      resourceType: isImage ? "image" : "raw",
    });

    const [asset] = await db
      .insert(mediaAssets)
      .values({
        title,
        altText,
        url: uploaded.url,
        publicId: uploaded.publicId,
        resourceType: isImage ? "image" : "document",
        format: uploaded.format ?? null,
        mimeType,
        bytes: uploaded.bytes,
        width: uploaded.width ?? null,
        height: uploaded.height ?? null,
        folder,
        uploadedById: admin.id,
      })
      .returning();

    await logActivity({
      actorUserId: admin.id,
      actorEmail: admin.email,
      action: "media.uploaded",
      entityType: "media",
      entityId: asset.id,
      summary: `Uploaded ${asset.resourceType}: ${asset.title}`,
      ipAddress: getRequestIp(req),
    });

    return NextResponse.json({ asset }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Failed to upload file to Cloudinary.");
  }
}
