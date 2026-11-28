import { z } from "zod";

export const scoredMatchItemSchema = z.object({
  company_id: z.string().uuid(),
  score: z.number().int().min(0).max(100),
  reason: z.string().trim().min(10).max(360),
});

export const scoredMatchesResponseSchema = z.object({
  matches: z.array(scoredMatchItemSchema),
});

export type ScoredMatchItem = z.infer<typeof scoredMatchItemSchema>;

export const SKIP_REASONS = [
  "not my field",
  "too big",
  "location",
] as const;

export const updateMatchSchema = z.object({
  status: z.enum(["new", "drafted", "skipped", "sent"]),
  skip_reason: z.enum(SKIP_REASONS).optional(),
});
