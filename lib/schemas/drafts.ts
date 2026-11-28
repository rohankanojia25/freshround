import { z } from "zod";

export const MANDATORY_OPT_OUT_LINE =
  "Not relevant? Just reply 'no' and I won't follow up.";

export const emailDraftOutputSchema = z.object({
  subject: z.string().trim().min(3).max(90),
  body: z.string().trim().min(40).max(2000),
});

export type EmailDraftOutput = z.infer<typeof emailDraftOutputSchema>;

export const generateDraftRequestSchema = z.object({
  matchId: z.string().uuid(),
  founderId: z.string().uuid().optional().nullable(),
});

export const refineDraftRequestSchema = z.object({
  matchId: z.string().uuid(),
  founderId: z.string().uuid().optional().nullable(),
  subject: z.string().trim().min(2).max(120),
  body: z.string().trim().min(20).max(2500),
  instruction: z.string().trim().min(2).max(300),
});

export const updateDraftSchema = z.object({
  subject: z.string().trim().min(2).max(120).optional(),
  body: z.string().trim().min(20).max(2500).optional(),
  status: z.enum(["draft", "approved", "sent", "skipped"]).optional(),
});

export function ensureOptOutLine(body: string): string {
  const trimmed = body.trim();
  if (trimmed.toLowerCase().includes("just reply 'no'")) {
    return trimmed;
  }
  return `${trimmed}\n\n${MANDATORY_OPT_OUT_LINE}`;
}
