"use client";

import { useState, type FormEvent } from "react";
import { z } from "zod";
import { ArrowRight, CheckCircle2, Mail, Sprout } from "lucide-react";
import Link from "next/link";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

const emailSchema = z.string().trim().email("Please enter a valid email address.");

export function LoginForm({
  setupMissing = false,
  callbackError = false,
}: {
  setupMissing?: boolean;
  callbackError?: boolean;
}) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "sent" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(
    callbackError ? "Sign-in link expired or invalid. Please try again." : null
  );

  const configured = isSupabaseConfigured();

  async function handleGoogleSignIn() {
    if (!configured) {
      setErrorMessage("Supabase is not configured yet. Add keys in .env.local.");
      setStatus("error");
      return;
    }

    setStatus("loading");
    setErrorMessage(null);

    const supabase = createClient();
    const redirectTo = `${window.location.origin}/auth/callback`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo },
    });

    if (error) {
      setStatus("error");
      setErrorMessage(error.message);
    }
  }

  async function handleMagicLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      setStatus("error");
      setErrorMessage(parsed.error.issues[0]?.message ?? "Invalid email.");
      return;
    }

    if (!configured) {
      setStatus("error");
      setErrorMessage("Supabase is not configured yet. Add keys in .env.local.");
      return;
    }

    setStatus("loading");
    setErrorMessage(null);

    const supabase = createClient();
    const emailRedirectTo = `${window.location.origin}/auth/callback`;
    const { error } = await supabase.auth.signInWithOtp({
      email: parsed.data,
      options: { emailRedirectTo },
    });

    if (error) {
      setStatus("error");
      setErrorMessage(error.message);
      return;
    }

    setStatus("sent");
  }

  return (
    <div className="w-full max-w-md rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)] sm:p-8">
      <Link
        href="/"
        className="mb-6 inline-flex min-h-[44px] items-center gap-2 text-lg font-medium text-[var(--text)]"
      >
        <Sprout className="h-5 w-5 text-[var(--primary)]" aria-hidden="true" />
        <span className="font-heading text-2xl tracking-tight">freshround</span>
      </Link>

      <h1 className="font-heading text-3xl text-[var(--text)] sm:text-4xl">
        Sign in to Freshround
      </h1>
      <p className="mt-2 text-base text-[var(--muted)]">
        Start free with 3 startup matches and 1 drafted email. No card required.
      </p>

      {(setupMissing || !configured) && (
        <div
          role="status"
          className="mt-4 rounded-[20px] border border-[var(--accent)]/40 bg-[var(--accent)]/10 p-3 text-sm text-[var(--text)]"
        >
          Supabase env vars are not set yet. Copy <code>.env.example</code> to{" "}
          <code>.env.local</code> to enable sign-in.
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="mt-4 rounded-[20px] border border-[var(--sunrise)] bg-[var(--sunrise)]/15 p-3 text-sm text-[var(--text)]"
        >
          {errorMessage}
        </div>
      )}

      {status === "sent" ? (
        <div className="mt-6 rounded-[20px] border border-[var(--primary)]/30 bg-[var(--primary)]/10 p-4">
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--primary)]"
              aria-hidden="true"
            />
            <div>
              <p className="font-medium text-[var(--text)]">Check your inbox</p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                We sent a sign-in link to <span className="font-medium text-[var(--text)]">{email}</span>.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={status === "loading"}
            className="flex min-h-[48px] w-full items-center justify-center gap-3 rounded-[20px] border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-base font-medium text-[var(--text)] transition-colors hover:border-[var(--primary)] disabled:opacity-60"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
              />
            </svg>
            Continue with Google
          </button>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-[var(--border)]" />
            <span className="mx-3 shrink-0 text-xs uppercase tracking-wider text-[var(--muted)]">
              or magic link
            </span>
            <div className="flex-grow border-t border-[var(--border)]" />
          </div>

          <form onSubmit={handleMagicLink} className="space-y-3" noValidate>
            <label htmlFor="login-email" className="block text-sm font-medium text-[var(--text)]">
              Email address
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]"
                aria-hidden="true"
              />
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="min-h-[48px] w-full rounded-[20px] border border-[var(--border)] bg-[var(--bg)] pl-10 pr-4 text-base text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--primary)] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={status === "loading"}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[20px] bg-[var(--primary)] px-4 py-3 text-base font-medium text-[var(--primary-foreground)] transition-opacity hover:opacity-95 disabled:opacity-60"
            >
              {status === "loading" ? "Sending link..." : "Send magic link"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      )}

      <p className="mt-6 text-xs text-[var(--muted)]">
        By signing in, you agree to our{" "}
        <Link href="/terms" className="underline hover:text-[var(--text)]">
          Terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="underline hover:text-[var(--text)]">
          Privacy Policy
        </Link>
        .
      </p>
    </div>
  );
}
