import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { buildGmailAuthUrl } from "@/lib/services/gmail";

export async function GET() {
  try {
    const supabase = await createClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase is not configured." },
        { status: 503 }
      );
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.redirect(
        new URL("/login", process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000")
      );
    }

    const state = randomUUID();
    const authUrl = buildGmailAuthUrl(state);

    const response = NextResponse.redirect(authUrl);
    response.cookies.set("gmail_oauth_state", state, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 600,
    });
    return response;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not start Gmail OAuth.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
