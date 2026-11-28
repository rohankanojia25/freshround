import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to Freshround with Google or an email magic link.",
};

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ setup?: string; error?: string }>;
}) {
  const params = await searchParams;
  return (
    <LoginForm
      setupMissing={params.setup === "missing-env"}
      callbackError={params.error === "auth_callback_failed"}
    />
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ setup?: string; error?: string }>;
}) {
  return (
    <main className="bg-grid relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden px-4 py-12">
      <div className="aurora" aria-hidden="true" />
      <Suspense fallback={<div className="h-96 w-full max-w-md rounded-[20px] bg-[var(--surface)]" />}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
