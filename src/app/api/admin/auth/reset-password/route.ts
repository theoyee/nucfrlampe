import { NextResponse } from "next/server";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
// import { ensureDatabaseSeeded } from "@/db/bootstrap";
import { passwordResetTokens, users } from "@/db/schema";
import { hashPassword, hashToken } from "@/lib/crypto";
import {
  getRequestIp,
  revokeAllUserSessions,
  verifyCsrfOrigin,
} from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { resetPasswordSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/admin-api";

export async function POST(req: Request) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json(
      { error: "Request origin could not be verified." },
      { status: 403 },
    );
  }

  try {
    //await ensureDatabaseSeeded();
    const body = await req.json().catch(() => null);
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Please provide a valid reset link token and a new password (at least 10 characters).",
        },
        { status: 400 },
      );
    }

    const tokenHash = hashToken(parsed.data.token);
    const [resetRow] = await db
      .select({
        id: passwordResetTokens.id,
        userId: passwordResetTokens.userId,
      })
      .from(passwordResetTokens)
      .where(
        and(
          eq(passwordResetTokens.tokenHash, tokenHash),
          isNull(passwordResetTokens.usedAt),
          gt(passwordResetTokens.expiresAt, new Date()),
        ),
      )
      .limit(1);

    if (!resetRow) {
      return NextResponse.json(
        { error: "This password reset link is invalid or has expired." },
        { status: 400 },
      );
    }

    const [user] = await db
      .select({ id: users.id, email: users.email, status: users.status })
      .from(users)
      .where(eq(users.id, resetRow.userId))
      .limit(1);

    if (!user || user.status !== "active") {
      return NextResponse.json(
        { error: "This account is not eligible for password reset." },
        { status: 403 },
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);

    await db.transaction(async (tx) => {
      await tx
        .update(users)
        .set({ passwordHash, updatedAt: new Date() })
        .where(eq(users.id, user.id));
      await tx
        .update(passwordResetTokens)
        .set({ usedAt: new Date() })
        .where(eq(passwordResetTokens.id, resetRow.id));
    });

    await revokeAllUserSessions(user.id);

    await logActivity({
      actorUserId: user.id,
      actorEmail: user.email,
      action: "auth.password_reset_completed",
      entityType: "user",
      entityId: user.id,
      summary: `Password reset completed and active sessions revoked`,
      ipAddress: getRequestIp(req),
    });

    return NextResponse.json({
      ok: true,
      message:
        "Your password has been updated. Please sign in with your new password.",
    });
  } catch (err) {
    return handleApiError(err, "Unable to reset password.");
  }
}
