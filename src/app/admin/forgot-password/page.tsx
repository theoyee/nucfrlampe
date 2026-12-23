"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import { adminFetch } from "@/lib/admin-client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{
    message: string;
    emailConfigured: boolean;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    setSubmitting(true);
    try {
      const res = await adminFetch<{ message: string; emailConfigured: boolean }>(
        "/api/admin/auth/forgot-password/",
        {
          method: "POST",
          body: JSON.stringify({ email }),
        },
      );
      setResult(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to submit your request.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <img
            src="/logo.webp"
            alt="NUCFRLANMPE crest"
            className="mx-auto mb-4 h-12 w-12 rounded-card border border-rule bg-white object-contain p-1"
          />
          <h1 className="font-display text-2xl font-bold text-forest">
            Reset Password
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            Enter your administrator email address to receive a reset link.
          </p>
        </div>

        <div className="rounded-card border border-rule bg-white p-6 shadow-card">
          {error ? (
            <div className="mb-4 flex items-start gap-2.5 rounded-control border border-urgent/25 bg-[#fdf2f2] px-3.5 py-3 text-xs leading-5 text-[#8f211d]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          {result ? (
            <div
              className={`flex items-start gap-2.5 rounded-control border px-3.5 py-3 text-xs leading-5 ${
                result.emailConfigured
                  ? "border-union/25 bg-mist text-forest"
                  : "border-[#c78b1b]/30 bg-[#fef8eb] text-[#754d00]"
              }`}
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{result.message}</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="forgot-email"
                  className="mb-1.5 block text-xs font-semibold text-forest"
                >
                  Administrator email
                </label>
                <input
                  id="forgot-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="official@organisation.org"
                  className="w-full rounded-control border border-rule bg-white px-3.5 py-2.5 text-sm text-ink focus:border-union focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-control bg-union px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest disabled:opacity-60"
              >
                <Mail className="h-4 w-4" />
                {submitting ? "Sending request..." : "Send reset link"}
              </button>
            </form>
          )}
        </div>

        <div className="mt-6 text-center">
          <Link
            href="/admin/login/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-union"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
