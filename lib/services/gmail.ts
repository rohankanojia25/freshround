import { randomUUID } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { decryptToken } from "@/lib/crypto";

export const GMAIL_SEND_SCOPE = "https://www.googleapis.com/auth/gmail.send";

export interface ThreadHeaders {
  threadId: string;
  inReplyTo?: string | null;
  references?: string | null;
}

export interface GmailSendResult {
  gmailMessageId: string;
  gmailThreadId: string;
  rfcMessageId: string;
}

function getGoogleOAuthConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI ||
    `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/auth/gmail/callback`;

  if (!clientId || !clientSecret) {
    throw new Error("GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET is not set.");
  }

  return { clientId, clientSecret, redirectUri };
}

export function buildGmailAuthUrl(state: string): string {
  const { clientId, redirectUri } = getGoogleOAuthConfig();
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: GMAIL_SEND_SCOPE,
    access_type: "offline",
    prompt: "consent",
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export async function exchangeCodeForTokens(code: string): Promise<{
  refreshToken: string;
  accessToken: string;
}> {
  const { clientId, clientSecret, redirectUri } = getGoogleOAuthConfig();

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google token exchange failed (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as {
    refresh_token?: string;
    access_token?: string;
  };

  if (!data.refresh_token) {
    throw new Error(
      "Google did not return a refresh token. Try disconnecting and reconnecting."
    );
  }

  return {
    refreshToken: data.refresh_token,
    accessToken: data.access_token || "",
  };
}

async function getAccessTokenFromRefresh(refreshToken: string): Promise<string> {
  const { clientId, clientSecret } = getGoogleOAuthConfig();

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "refresh_token",
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gmail token refresh failed (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) {
    throw new Error("Google did not return an access token.");
  }
  return data.access_token;
}

export async function revokeRefreshToken(refreshToken: string): Promise<void> {
  await fetch("https://oauth2.googleapis.com/revoke", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ token: refreshToken }),
  }).catch(() => {});
}

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

export async function send(
  userId: string,
  to: string,
  subject: string,
  body: string,
  threadHeaders?: ThreadHeaders
): Promise<GmailSendResult> {
  const admin = createAdminClient();

  const { data: conn, error } = await admin
    .from("gmail_connections")
    .select("email, encrypted_refresh_token")
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !conn) {
    throw new Error("Gmail is not connected. Connect Gmail in Profile first.");
  }

  const refreshToken = decryptToken(conn.encrypted_refresh_token);
  const accessToken = await getAccessTokenFromRefresh(refreshToken);

  const rfcMessageId = `<${randomUUID()}@freshround.app>`;
  const headers: string[] = [
    `From: ${sanitizeHeaderValue(conn.email)}`,
    `To: ${sanitizeHeaderValue(to)}`,
    `Subject: ${sanitizeHeaderValue(subject)}`,
    `Message-ID: ${rfcMessageId}`,
    "MIME-Version: 1.0",
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: 7bit",
  ];

  if (threadHeaders?.inReplyTo) {
    headers.push(`In-Reply-To: ${sanitizeHeaderValue(threadHeaders.inReplyTo)}`);
  }
  if (threadHeaders?.references) {
    headers.push(`References: ${sanitizeHeaderValue(threadHeaders.references)}`);
  }

  const mimeMessage = `${headers.join("\r\n")}\r\n\r\n${body}`;
  const raw = Buffer.from(mimeMessage, "utf8").toString("base64url");

  const payload: { raw: string; threadId?: string } = { raw };
  if (threadHeaders?.threadId) {
    payload.threadId = threadHeaders.threadId;
  }

  const res = await fetch(
    "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(payload),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gmail send failed (${res.status}): ${errText}`);
  }

  const sent = (await res.json()) as { id?: string; threadId?: string };
  if (!sent.id || !sent.threadId) {
    throw new Error("Gmail API did not return message/thread IDs.");
  }

  return {
    gmailMessageId: sent.id,
    gmailThreadId: sent.threadId,
    rfcMessageId,
  };
}
