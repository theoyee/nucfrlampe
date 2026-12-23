"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ShieldCheck } from "lucide-react";
import { adminFetch } from "@/lib/admin-client";

interface InvitePreview {
  name: string;
  email: string;
  roleName: string;
  expiresAt: string;
}

function AcceptInviteForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [checking, setChecking] = useState(true);
  const [invite, setInvite] = useState<InvitePreview | null>(null);
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setError("Invitation link is missing a valid token.");
      setChecking(false);
      return;
    }
    let active = true;
    adminFetch<{ valid: boolean; invitation: InvitePreview }>(
      `/api/admin/auth/accept-invite/?token=${encodeURIComponent(token)}`,
    )
      .then((res) => {
        if (!active) return;
        setInvite(res.invitation);
        setName(res.invitation.name);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "This invitation is invalid or has expired.",
          );
        }
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      await adminFetch("/api/admin/auth/accept-invite/", {
        method: "POST",
        body: JSON.stringify({ token, name, password }),
      });
      router.replace("/admin/");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to accept invitation.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (checking) {
    return (
      <p className="py-8 text-center text-sm text-muted">
        Verifying your invitation...
      </p>
    );
  }

  if (!invite) {
    return (
      <div className="space-y-4">
        <div className="flex items-start gap-2.5 rounded-control border border-urgent/25 bg-[#fdf2f2] p-4 text-xs leading-5 text-[#8f211d]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error || "This invitation is invalid or has expired."}</span>
        </div>
        <Link
          href="/admin/login/"
          className="inline-flex min-h-10 w-full items-center justify-center rounded-control border border-rule bg-white px-4 text-xs font-semibold text-forest hover:bg-mist"
        >
          Go to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-start gap-2.5 rounded-control border border-union/25 bg-mist px-3.5 py-3 text-xs leading-5 text-forest">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-union" />
        <span>
          Invited as <strong>{invite.roleName}</strong> for{" "}
          <strong>{invite.email}</strong>.
        </span>
      </div>

      {error ? (
        <div className="flex items-start gap-2.5 rounded-control border border-urgent/25 bg-[#fdf2f2] px-3.5 py-3 text-xs leading-5 text-[#8f211d]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      <div>
        <label
          htmlFor="invite-name"
          className="mb-1.5 block text-xs font-semibold text-forest"
        >
          Full name
        </label>
        <input
          id="invite-name"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-control border border-rule bg-white px-3.5 py-2.5 text-sm text-ink focus:border-union focus:outline-none"
        />
      </div>

      <div>
        <label
          htmlFor="invite-password"
          className="mb-1.5 block text-xs font-semibold text-forest"
        >
          Create password
        </label>
        <input
          id="invite-password"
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
          htmlFor="invite-confirm"
          className="mb-1.5 block text-xs font-semibold text-forest"
        >
          Confirm password
        </label>
        <input
          id="invite-confirm"
          type="password"
          required
          minLength={10}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          className="w-full rounded-control border border-rule bg-white px-3.5 py-2.5 text-sm text-ink focus:border-union focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex min-h-11 w-full items-center justify-center rounded-control bg-union px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest disabled:opacity-60"
      >
        {submitting ? "Activating account..." : "Activate Account & Sign In"}
      </button>
    </form>
  );
}

export default function AcceptInvitePage() {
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
            Accept Administrator Invitation
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            Set your password to activate your NUCFRLANMPE dashboard access.
          </p>
        </div>
        <div className="rounded-card border border-rule bg-white p-6 shadow-card">
          <Suspense
            fallback={
              <p className="py-6 text-center text-sm text-muted">Loading...</p>
            }
          >
            <AcceptInviteForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
