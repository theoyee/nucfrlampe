import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { db } from "../db/index.ts";
import { contentRevisions } from "../db/schema.ts";
import {
  getAdminFromRequest,
  hasPermission,
  verifyCsrfOrigin,
  type AuthenticatedAdmin,
} from "./auth.ts";

export interface RequireAdminOptions {
  permission?: string;
  anyPermission?: string[];
  mutate?: boolean;
}

export async function requireAdminApi(
  req: Request,
  options: RequireAdminOptions = {},
): Promise<
  | { admin: AuthenticatedAdmin; error?: never }
  | { admin?: never; error: NextResponse }
> {
  if (options.mutate && !verifyCsrfOrigin(req)) {
    return {
      error: NextResponse.json(
        { error: "Request origin could not be verified." },
        { status: 403 },
      ),
    };
  }

  let admin: AuthenticatedAdmin | null = null;
  try {
    admin = await getAdminFromRequest(req);
  } catch (err) {
    console.error("Admin authentication lookup failed:", err);
    return {
      error: NextResponse.json(
        { error: "Authentication service is temporarily unavailable." },
        { status: 503 },
      ),
    };
  }

  if (!admin) {
    return {
      error: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
      ),
    };
  }

  if (options.permission && !hasPermission(admin, options.permission)) {
    return {
      error: NextResponse.json(
        { error: "You do not have permission to perform this action." },
        { status: 403 },
      ),
    };
  }

  if (
    options.anyPermission &&
    options.anyPermission.length > 0 &&
    !options.anyPermission.some((perm) => hasPermission(admin, perm))
  ) {
    return {
      error: NextResponse.json(
        { error: "You do not have permission to perform this action." },
        { status: 403 },
      ),
    };
  }

  return { admin };
}

export async function saveRevision(params: {
  entityType: string;
  entityId: number;
  snapshot: Record<string, unknown>;
  actorUserId: number;
  note?: string;
}): Promise<void> {
  try {
    await db.insert(contentRevisions).values({
      entityType: params.entityType,
      entityId: params.entityId,
      snapshotJson: JSON.stringify(params.snapshot),
      note: params.note || "Updated record",
      createdById: params.actorUserId,
    });
  } catch (err) {
    console.error("Failed to save content revision:", err);
  }
}

export function revalidatePublicSite(paths: string[] = []): void {
  const unique = new Set<string>(["/", ...paths]);
  for (const path of unique) {
    try {
      revalidatePath(path);
    } catch (err) {
      console.error(`Failed to revalidate ${path}:`, err);
    }
  }
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 140);
}

export function parseId(value: string): number | null {
  if (!/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export function safeJsonParse<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function getAppBaseUrl(req: Request): string {
  if (process.env.APP_URL) {
    try {
      const parsed = new URL(process.env.APP_URL.trim());
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.origin + (parsed.pathname === "/" ? "" : parsed.pathname.replace(/\/+$/, ""));
      }
    } catch {
      // Fall back to request host headers below
    }
  }
  const forwardedProto = req.headers.get("x-forwarded-proto")?.split(",")[0].trim();
  const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0].trim();
  const host = forwardedHost || req.headers.get("host");
  if (host) {
    const proto = forwardedProto || (host.startsWith("localhost") ? "http" : "https");
    return `${proto}://${host}`;
  }
  return "http://localhost:3000";
}

export function handleApiError(err: unknown, fallbackMessage: string): NextResponse {
  const pgCode =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: unknown }).code)
      : undefined;
  const causeCode =
    typeof err === "object" &&
    err !== null &&
    "cause" in err &&
    typeof (err as { cause?: unknown }).cause === "object" &&
    (err as { cause?: unknown }).cause !== null &&
    "code" in ((err as { cause?: Record<string, unknown> }).cause ?? {})
      ? String((err as { cause?: { code?: unknown } }).cause?.code)
      : undefined;
  const code = pgCode || causeCode;

  if (code === "23505") {
    return NextResponse.json(
      { error: "A record with that unique value already exists." },
      { status: 409 },
    );
  }
  if (code === "23503") {
    return NextResponse.json(
      { error: "Referenced record was not found." },
      { status: 400 },
    );
  }
  console.error(fallbackMessage, err);
  return NextResponse.json({ error: fallbackMessage }, { status: 500 });
}

export function isSuperAdmin(admin: AuthenticatedAdmin): boolean {
  return admin.roles.some((r) => r.slug === "super_admin");
}
