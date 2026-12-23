import { db } from "../db/index.ts";
import { activityLogs } from "../db/schema.ts";

const REDACTED_KEYS = new Set([
  "password",
  "passwordHash",
  "token",
  "tokenHash",
  "secret",
  "apiKey",
  "authorization",
  "cookie",
]);

function sanitizeMetadata(
  input: Record<string, unknown> | undefined,
): Record<string, unknown> {
  if (!input) return {};
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) {
    if (REDACTED_KEYS.has(k.toLowerCase()) || REDACTED_KEYS.has(k)) {
      clean[k] = "[redacted]";
    } else {
      clean[k] = v;
    }
  }
  return clean;
}

export async function logActivity(entry: {
  actorUserId?: number | null;
  actorEmail?: string | null;
  action: string;
  entityType: string;
  entityId?: string | number | null;
  summary: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
}): Promise<void> {
  try {
    await db.insert(activityLogs).values({
      actorUserId: entry.actorUserId ?? null,
      actorEmail: entry.actorEmail ?? null,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId != null ? String(entry.entityId) : null,
      summary: entry.summary,
      metadataJson: JSON.stringify(sanitizeMetadata(entry.metadata)),
      ipAddress: entry.ipAddress ?? null,
    });
  } catch (err) {
    console.error("Failed to record activity log:", err);
  }
}
