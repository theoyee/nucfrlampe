import { cookies } from "next/headers";
import { and, desc, eq, gt, sql } from "drizzle-orm";
import { db } from "../db/index.ts";
import {
  loginAttempts,
  permissions,
  rolePermissions,
  roles,
  sessions,
  userPermissions,
  userRoles,
  users,
} from "../db/schema.ts";
// import { ensureDatabaseSeeded } from "../db/bootstrap.ts";
import { adminAuth } from "./firebase-admin.ts";
import { generateOpaqueToken, hashToken } from "./crypto.ts";

export const SESSION_COOKIE_NAME = "nuc_admin_session";
const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const RATE_LIMIT_WINDOW_MS = 1000 * 60 * 15; // 15 minutes
const RATE_LIMIT_MAX_FAILURES = 8;

export interface AuthenticatedAdmin {
  id: number;
  uid: string | null;
  name: string;
  email: string;
  status: "active" | "suspended" | "invited";
  roles: { id: number; slug: string; name: string; authorityLevel: number }[];
  maxAuthority: number;
  permissions: string[];
}

export function getRequestIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim().slice(0, 64);
  return req.headers.get("x-real-ip")?.slice(0, 64) || "unknown";
}

export function verifyCsrfOrigin(req: Request): boolean {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }
  if (req.headers.get("authorization")?.startsWith("Bearer ")) {
    return true;
  }
  const origin = req.headers.get("origin");
  if (!origin) {
    // Require either matching Origin or explicit custom header on cookie-authenticated mutations
    return req.headers.get("x-requested-with") === "XMLHttpRequest";
  }
  try {
    const originHost = new URL(origin).host;
    const expectedHost =
      req.headers.get("x-forwarded-host")?.split(",")[0].trim() ||
      req.headers.get("host");
    return Boolean(expectedHost && originHost === expectedHost);
  } catch {
    return false;
  }
}

export function buildSessionCookieHeader(
  rawToken: string,
  maxAgeSeconds = Math.floor(SESSION_DURATION_MS / 1000),
): string {
  return `${SESSION_COOKIE_NAME}=${rawToken}; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=${maxAgeSeconds}`;
}

export function buildClearSessionCookieHeader(): string {
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=0`;
}

export async function createAdminSession(
  userId: number,
  req: Request,
): Promise<{ rawToken: string; expiresAt: Date }> {
  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  await db.insert(sessions).values({
    userId,
    tokenHash,
    expiresAt,
    ipAddress: getRequestIp(req),
    userAgent: (req.headers.get("user-agent") || "").slice(0, 250),
  });

  await db
    .update(users)
    .set({ lastLoginAt: new Date(), updatedAt: new Date() })
    .where(eq(users.id, userId));

  return { rawToken, expiresAt };
}

export async function revokeSessionByToken(rawToken: string): Promise<void> {
  const tokenHash = hashToken(rawToken);
  await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
}

export async function revokeAllUserSessions(userId: number): Promise<void> {
  await db.delete(sessions).where(eq(sessions.userId, userId));
}

export async function checkLoginRateLimit(key: string): Promise<boolean> {
  const since = new Date(Date.now() - RATE_LIMIT_WINDOW_MS);
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(loginAttempts)
    .where(
      and(
        eq(loginAttempts.attemptKey, key),
        eq(loginAttempts.success, false),
        gt(loginAttempts.createdAt, since),
      ),
    );
  return (row?.count ?? 0) < RATE_LIMIT_MAX_FAILURES;
}

export async function recordLoginAttempt(
  key: string,
  success: boolean,
): Promise<void> {
  await db.insert(loginAttempts).values({ attemptKey: key, success });
}

export async function hasSuperAdmin(): Promise<boolean> {
  //await ensureDatabaseSeeded();
  const rows = await db
    .select({ id: users.id })
    .from(users)
    .innerJoin(userRoles, eq(userRoles.userId, users.id))
    .innerJoin(roles, eq(roles.id, userRoles.roleId))
    .where(eq(roles.slug, "super_admin"))
    .limit(1);
  return rows.length > 0;
}

export async function loadAdminProfile(
  userId: number,
): Promise<AuthenticatedAdmin | null> {
  const [user] = await db
    .select({
      id: users.id,
      uid: users.uid,
      name: users.name,
      email: users.email,
      status: users.status,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user || user.status !== "active") {
    return null;
  }

  const assignedRoles = await db
    .select({
      id: roles.id,
      slug: roles.slug,
      name: roles.name,
      authorityLevel: roles.authorityLevel,
    })
    .from(userRoles)
    .innerJoin(roles, eq(roles.id, userRoles.roleId))
    .where(eq(userRoles.userId, userId))
    .orderBy(desc(roles.authorityLevel));

  const rolePermRows = await db
    .select({ key: permissions.key })
    .from(userRoles)
    .innerJoin(rolePermissions, eq(rolePermissions.roleId, userRoles.roleId))
    .innerJoin(permissions, eq(permissions.id, rolePermissions.permissionId))
    .where(eq(userRoles.userId, userId));

  const userPermRows = await db
    .select({ key: permissions.key, granted: userPermissions.granted })
    .from(userPermissions)
    .innerJoin(permissions, eq(permissions.id, userPermissions.permissionId))
    .where(eq(userPermissions.userId, userId));

  const permSet = new Set<string>(rolePermRows.map((p) => p.key));
  for (const override of userPermRows) {
    if (override.granted) permSet.add(override.key);
    else permSet.delete(override.key);
  }

  const maxAuthority = assignedRoles.reduce(
    (max, r) => (r.authorityLevel > max ? r.authorityLevel : max),
    0,
  );

  if (assignedRoles.some((r) => r.slug === "super_admin")) {
    const allPerms = await db
      .select({ key: permissions.key })
      .from(permissions);
    for (const p of allPerms) permSet.add(p.key);
  }

  return {
    id: user.id,
    uid: user.uid,
    name: user.name,
    email: user.email,
    status: user.status,
    roles: assignedRoles,
    maxAuthority,
    permissions: Array.from(permSet).sort(),
  };
}

export async function getAdminFromSessionCookie(): Promise<AuthenticatedAdmin | null> {
  //await ensureDatabaseSeeded();
  const store = await cookies();
  const rawToken = store.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const tokenHash = hashToken(rawToken);
  const [session] = await db
    .select({
      id: sessions.id,
      userId: sessions.userId,
      expiresAt: sessions.expiresAt,
    })
    .from(sessions)
    .where(
      and(
        eq(sessions.tokenHash, tokenHash),
        gt(sessions.expiresAt, new Date()),
      ),
    )
    .limit(1);

  if (!session) return null;

  return loadAdminProfile(session.userId);
}

export async function getAdminFromRequest(
  req: Request,
): Promise<AuthenticatedAdmin | null> {
  //await ensureDatabaseSeeded();

  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const idToken = authHeader.slice("Bearer ".length).trim();
    if (idToken) {
      try {
        const decoded = await adminAuth.verifyIdToken(idToken);
        const [byUid] = await db
          .select({ id: users.id })
          .from(users)
          .where(eq(users.uid, decoded.uid))
          .limit(1);
        if (byUid) {
          return loadAdminProfile(byUid.id);
        }
        if (decoded.email) {
          const [byEmail] = await db
            .select({ id: users.id })
            .from(users)
            .where(eq(users.email, decoded.email.toLowerCase()))
            .limit(1);
          if (byEmail) {
            await db
              .update(users)
              .set({ uid: decoded.uid, updatedAt: new Date() })
              .where(eq(users.id, byEmail.id));
            return loadAdminProfile(byEmail.id);
          }
        }
      } catch (err) {
        console.error("Firebase ID token verification failed:", err);
        return null;
      }
    }
  }

  const cookieHeader = req.headers.get("cookie") || "";
  const match = cookieHeader
    .split(";")
    .map((p) => p.trim())
    .find((p) => p.startsWith(`${SESSION_COOKIE_NAME}=`));
  if (!match) return null;

  const rawToken = decodeURIComponent(
    match.slice(`${SESSION_COOKIE_NAME}=`.length),
  );
  if (!rawToken) return null;

  const tokenHash = hashToken(rawToken);
  const [session] = await db
    .select({
      id: sessions.id,
      userId: sessions.userId,
      expiresAt: sessions.expiresAt,
    })
    .from(sessions)
    .where(
      and(
        eq(sessions.tokenHash, tokenHash),
        gt(sessions.expiresAt, new Date()),
      ),
    )
    .limit(1);

  if (!session) return null;
  return loadAdminProfile(session.userId);
}

export function hasPermission(
  admin: AuthenticatedAdmin,
  permissionKey: string,
): boolean {
  if (admin.roles.some((r) => r.slug === "super_admin")) return true;
  return admin.permissions.includes(permissionKey);
}

export function extractRawSessionToken(req: Request): string | null {
  const cookieHeader = req.headers.get("cookie") || "";
  const match = cookieHeader
    .split(";")
    .map((p) => p.trim())
    .find((p) => p.startsWith(`${SESSION_COOKIE_NAME}=`));
  if (!match) return null;
  return decodeURIComponent(match.slice(`${SESSION_COOKIE_NAME}=`.length));
}
