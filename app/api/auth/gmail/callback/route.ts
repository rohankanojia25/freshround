import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { exchangeCodeForTokens } from "@/lib/services/gmail";
import { encryptToken } from "@/lib/crypto";

export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const expectedState = request.cookies.get("gmail_oauth_state")?.value;

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(`${origin}/app/profile?gmail=error`);
  }

  try {
    const supabase = await createClient();
    if (!supabase) {
      return NextResponse.redirect(`${origin}/app/profile?gmail=error`);
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user || !user.email) {
      return NextResponse.redirect(`${origin}/login`);
    }

    const { refreshToken } = await exchangeCodeForTokens(code);
    const encryptedRefreshToken = encryptToken(refreshToken);

    const { error } = await supabase.from("gmail_connections").upsert(
      {
        user_id: user.id,
        email: user.email,
        encrypted_refresh_token: encryptedRefreshToken,
        connected_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );

    if (error) {
      return NextResponse.redirect(`${origin}/app/profile?gmail=error`);
    }

    const response = NextResponse.redirect(`${origin}/app/profile?gmail=connected`);
    response.cookies.delete("gmail_oauth_state");
    return response;
  } catch {
    return NextResponse.redirect(`${origin}/app/profile?gmail=error`);
  }
}
