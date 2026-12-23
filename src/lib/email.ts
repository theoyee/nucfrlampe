export interface EmailDeliveryResult {
  sent: boolean;
  reason?: string;
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

/**
 * Clean email integration using Resend REST API when RESEND_API_KEY and EMAIL_FROM
 * are configured. Never pretends an email was delivered if credentials are absent.
 */
export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<EmailDeliveryResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!apiKey || !from) {
    return {
      sent: false,
      reason:
        "Email delivery is not configured (set RESEND_API_KEY and EMAIL_FROM in environment variables).",
    };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        html: params.html,
        text: params.text,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      console.error("Email provider rejected request:", response.status, errorText);
      return {
        sent: false,
        reason: `Email provider returned status ${response.status}.`,
      };
    }

    return { sent: true };
  } catch (error) {
    console.error("Email delivery failed:", error);
    return {
      sent: false,
      reason: "Network error while contacting the email provider.",
    };
  }
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
