import { createHmac, timingSafeEqual } from "node:crypto";

function getSecret(): string {
  const secret =
    process.env.DIGEST_TOKEN_SECRET || process.env.TOKEN_ENCRYPTION_KEY;
  if (!secret) {
    throw new Error("DIGEST_TOKEN_SECRET is not configured.");
  }
  return secret;
}

export function signReplyToken(params: {
  sentEmailId: string;
  userId: string;
  ttlDays?: number;
}): string {
  const exp =
    Math.floor(Date.now() / 1000) + (params.ttlDays ?? 14) * 24 * 60 * 60;
  const payload = `${params.sentEmailId}.${params.userId}.${exp}`;
  const sig = createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyReplyToken(
  token: string
): { sentEmailId: string; userId: string } | null {
  const parts = token.split(".");
  if (parts.length !== 4) return null;

  const [sentEmailId, userId, expStr, sig] = parts;
  const exp = Number(expStr);
  if (!sentEmailId || !userId || !Number.isFinite(exp)) return null;
  if (exp < Math.floor(Date.now() / 1000)) return null;

  const expectedSig = createHmac("sha256", getSecret())
    .update(`${sentEmailId}.${userId}.${expStr}`)
    .digest("base64url");

  const a = Buffer.from(expectedSig, "utf8");
  const b = Buffer.from(sig, "utf8");
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  return { sentEmailId, userId };
}
