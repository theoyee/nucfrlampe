"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Lock } from "lucide-react";
import { adminFetch } from "@/lib/admin-client";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      await adminFetch("/api/admin/auth/reset-password/", {
        method: "POST",
        body: JSON.stringify({ token, password }),
      });
      setDone(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to reset password.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (!token) {
    return (
      <div className="rounded-control border border-urgent/25 bg-[#fdf2f2] p-4 text-xs leading-5 text-[#8f211d]">
        This password reset link is missing a valid token. Request a new reset
        link from the sign-in screen.
      </div>
    );
  }

  if (done) {
    return (
      <div className="space-y-4 text-center">
        <div className="flex items-start gap-2.5 rounded-control border border-union/25 bg-mist p-4 text-left text-xs leading-5 text-forest">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-union" />
          <span>
            Your password has been updated and previous sessions have been closed.
          </span>
        </div>
        <Link
          href="/admin/login/"
          className="inline-flex min-h-11 w-full items-center justify-center rounded-control bg-union px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest"
        >
          Proceed to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error ? (
        <div className="flex items-start gap-2.5 rounded-control border border-urgent/25 bg-[#fdf2f2] px-3.5 py-3 text-xs leading-5 text-[#8f211d]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      <div>
        <label
          htmlFor="new-password"
          className="mb-1.5 block text-xs font-semibold text-forest"
        >
          New password
        </label>
        <input
          id="new-password"
          type="password"
          required
          minLength={10}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimum 10 characters"
          className="w-full rounded-control border border-rule bg-white px-3.5 py-2.5 text-sm text-ink focus:border-union focus:outline-none"
        />
      </div>

      <div>
        <label
          htmlFor="confirm-password"
          className="mb-1.5 block text-xs font-semibold text-forest"
        >
          Confirm new password
        </label>
        <input
          id="confirm-password"
          type="password"
          required
          minLength={10}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Repeat your new password"
          className="w-full rounded-control border border-rule bg-white px-3.5 py-2.5 text-sm text-ink focus:border-union focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-control bg-union px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest disabled:opacity-60"
      >
        <Lock className="h-4 w-4" />
        {submitting ? "Updating password..." : "Update password"}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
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
            Choose a New Password
          </h1>
        </div>
        <div className="rounded-card border border-rule bg-white p-6 shadow-card">
          <Suspense
            fallback={
              <p className="py-6 text-center text-sm text-muted">Loading...</p>
            }
          >
            <ResetPasswordForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
