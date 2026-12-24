"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Lock,
  ShieldCheck,
  LoaderCircle,
} from "lucide-react";
import { adminFetch } from "@/lib/admin-client";
import { signInWithGoogle } from "@/lib/firebase";

export default function AdminLoginForm({
  initialNeedsSetup,
  initialDbError,
}: {
  initialNeedsSetup: boolean;
  initialDbError: string | null;
}) {
  const router = useRouter();
  const [needsSetup] = useState(initialNeedsSetup);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (needsSetup) {
        await adminFetch("/api/admin/auth/setup/", {
          method: "POST",
          body: JSON.stringify({ name, email, password }),
        });
      } else {
        await adminFetch("/api/admin/auth/login/", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
      }
      router.replace("/admin/");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Authentication failed. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleAuth() {
    setError(null);
    setGoogleBusy(true);
    try {
      const credential = await signInWithGoogle();
      const idToken = await credential.user.getIdToken();
      const endpoint = needsSetup
        ? "/api/admin/auth/setup/"
        : "/api/admin/auth/firebase/";
      await adminFetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
      });
      router.replace("/admin/");
      router.refresh();
    } catch (err) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code?: unknown }).code)
          : "";
      if (code === "auth/popup-closed-by-user") {
        setError(null);
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Google sign-in could not be completed.",
        );
      }
    } finally {
      setGoogleBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <Link href="/" className="mb-4 inline-flex items-center gap-3">
            <img
              src="/logo.webp"
              alt="NUCFRLANMPE crest"
              className="h-14 w-14 rounded-card border border-rule bg-white object-contain p-1 shadow-sm"
            />
          </Link>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-union">
            NUCFRLANMPE
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-forest">
            {needsSetup
              ? "Set Up Administrator Access"
              : "Admin Dashboard Sign In"}
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            {needsSetup
              ? "Configure the first Super Admin account to initialise the content management system."
              : "Authorised national secretariat officials only."}
          </p>
        </div>

        <div className="rounded-card border border-rule bg-white p-6 shadow-card sm:p-7">
          {initialDbError ? (
            <div className="rounded-control border border-urgent/25 bg-[#fdf2f2] p-4 text-sm text-[#8f211d]">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">Service unavailable</p>
                  <p className="mt-1 text-xs leading-5">{initialDbError}</p>
                </div>
              </div>
            </div>
          ) : (
            <>
              {needsSetup ? (
                <div className="mb-5 flex items-start gap-2.5 rounded-control border border-union/25 bg-mist px-3.5 py-3 text-xs leading-5 text-forest">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-union" />
                  <span>
                    First-run setup is open once. After the Super Admin account
                    is created, this screen locks permanently and new officials
                    can only join by invitation.
                  </span>
                </div>
              ) : null}

              {error ? (
                <div
                  role="alert"
                  className="mb-4 flex items-start gap-2.5 rounded-control border border-urgent/25 bg-[#fdf2f2] px-3.5 py-3 text-xs leading-5 text-[#8f211d]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              ) : null}

              <form onSubmit={handleSubmit} className="space-y-4">
                {needsSetup ? (
                  <div>
                    <label
                      htmlFor="admin-name"
                      className="mb-1.5 block text-xs font-semibold text-forest"
                    >
                      Full name
                    </label>
                    <input
                      id="admin-name"
                      type="text"
                      required
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full rounded-control border border-rule bg-white px-3.5 py-2.5 text-sm text-ink focus:border-union focus:outline-none"
                    />
                  </div>
                ) : null}

                <div>
                  <label
                    htmlFor="admin-email"
                    className="mb-1.5 block text-xs font-semibold text-forest"
                  >
                    Email address
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="official@organisation.org"
                    className="w-full rounded-control border border-rule bg-white px-3.5 py-2.5 text-sm text-ink focus:border-union focus:outline-none"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="admin-password"
                      className="block text-xs font-semibold text-forest"
                    >
                      Password
                    </label>
                    {!needsSetup ? (
                      <Link
                        href="/admin/forgot-password/"
                        className="text-xs font-medium text-union hover:underline"
                      >
                        Forgot password?
                      </Link>
                    ) : null}
                  </div>
                  <input
                    id="admin-password"
                    type="password"
                    required
                    minLength={needsSetup ? 10 : 1}
                    autoComplete={
                      needsSetup ? "new-password" : "current-password"
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      needsSetup
                        ? "Minimum 10 characters"
                        : "Enter your password"
                    }
                    className="w-full rounded-control border border-rule bg-white px-3.5 py-2.5 text-sm text-ink focus:border-union focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || googleBusy}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-control bg-union px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-forest disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                  ) : (
                    <Lock className="h-4 w-4" />
                  )}

                  {submitting
                    ? needsSetup
                      ? "Creating Super Admin..."
                      : "Signing in..."
                    : needsSetup
                      ? "Claim Super Admin Account"
                      : "Sign in"}
                </button>
              </form>

              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-rule" />
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
                  Or
                </span>
                <div className="h-px flex-1 bg-rule" />
              </div>

              <button
                type="button"
                disabled={googleBusy || submitting}
                onClick={handleGoogleAuth}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2.5 rounded-control border border-rule bg-white px-4 py-2.5 text-sm font-semibold text-forest transition-colors hover:border-union hover:bg-mist disabled:cursor-not-allowed disabled:opacity-60"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.5 12.3c0-.8-.1-1.6-.2-2.4H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.2 0-5.8-2.1-6.8-5H1.2v3.1A12 12 0 0 0 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.2 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.2a12 12 0 0 0 0 10.8l4-3.1z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.7c1.8 0 3.4.6 4.6 1.8l3.5-3.5A12 12 0 0 0 1.2 6.6l4 3.1c1-2.9 3.6-5 6.8-5z"
                  />
                </svg>
                {googleBusy
                  ? "Connecting with Google..."
                  : needsSetup
                    ? "Claim with Google Account"
                    : "Sign in with Google"}
              </button>
            </>
          )}
        </div>

        <div className="mt-6 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-union"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to public website
          </Link>
        </div>
      </div>
    </div>
  );
}
