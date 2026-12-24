import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
// import { ensureDatabaseSeeded } from "@/db/bootstrap";
import { passwordResetTokens, users } from "@/db/schema";
import { generateOpaqueToken, hashToken } from "@/lib/crypto";
import {
  escapeHtml,
  isEmailConfigured,
  sendTransactionalEmail,
} from "@/lib/email";
import { getRequestIp, verifyCsrfOrigin } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { forgotPasswordSchema } from "@/lib/validators";
import { getAppBaseUrl, handleApiError } from "@/lib/admin-api";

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
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 },
      );
    }

    const emailConfigured = isEmailConfigured();
    if (!emailConfigured) {
      return NextResponse.json(
        {
          emailConfigured: false,
          message:
            "Password reset emails cannot be sent yet because the email service is not configured. Please ask a Super Admin to assist or configure RESEND_API_KEY and EMAIL_FROM.",
        },
        { status: 200 },
      );
    }

    const email = parsed.data.email.toLowerCase();
    const [user] = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        status: users.status,
      })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (user && user.status === "active") {
      const rawToken = generateOpaqueToken(32);
      const tokenHash = hashToken(rawToken);
      const expiresAt = new Date(Date.now() + 1000 * 60 * 60); // 1 hour

      await db.insert(passwordResetTokens).values({
        userId: user.id,
        tokenHash,
        expiresAt,
      });

      const resetUrl = `${getAppBaseUrl(req)}/admin/reset-password/?token=${encodeURIComponent(rawToken)}`;
      const delivery = await sendTransactionalEmail({
        to: user.email,
        subject: "Reset your NUCFRLANMPE Admin password",
        text: `Hello ${user.name},\n\nUse this single-use link to reset your NUCFRLANMPE Admin password (valid for 1 hour):\n${resetUrl}\n\nIf you did not request this, you can safely ignore this message.`,
        html: `<p>Hello ${escapeHtml(user.name)},</p><p>Use this single-use link to reset your NUCFRLANMPE Admin password. It expires in 1 hour.</p><p><a href="${escapeHtml(resetUrl)}">Reset password</a></p><p>If you did not request this change, you can safely ignore this email.</p>`,
      });

      await logActivity({
        actorUserId: user.id,
        actorEmail: user.email,
        action: "auth.password_reset_requested",
        entityType: "auth",
        summary: delivery.sent
          ? `Password reset email dispatched to ${user.email}`
          : `Password reset email failed for ${user.email}`,
        metadata: { emailSent: delivery.sent },
        ipAddress: getRequestIp(req),
      });
    }

    return NextResponse.json({
      emailConfigured: true,
      message:
        "If an active administrator account exists for that email address, a password reset link has been sent.",
    });
  } catch (err) {
    return handleApiError(err, "Unable to process password reset request.");
  }
}
