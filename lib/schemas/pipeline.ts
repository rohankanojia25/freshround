import { z } from "zod";

export const enrichedStartupSchema = z.object({
  is_startup: z.boolean(),
  name: z.string().trim().max(160).default(""),
  domain: z.string().trim().max(160).default(""),
  description: z.string().trim().max(600).default(""),
  stage: z
    .enum(["pre-seed", "seed", "series-a", "series-b", "later", "unknown"])
    .default("unknown"),
  amount_raised: z.string().trim().max(80).nullable().optional().default(null),
  funding_date: z.string().trim().max(40).nullable().optional().default(null),
  location: z.string().trim().max(160).default(""),
  remote_friendly: z.boolean().default(false),
  industries: z.array(z.string().trim().min(1)).max(8).default([]),
  hiring_signals: z.array(z.string().trim().min(1)).max(8).default([]),
});

export type EnrichedStartup = z.infer<typeof enrichedStartupSchema>;

export function normalizeDomain(raw: string): string {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return "";
  try {
    const withProto = trimmed.includes("://") ? trimmed : `https://${trimmed}`;
    const host = new URL(withProto).hostname.replace(/^www\./, "");
    if (!host.includes(".") || host.length < 4) return "";
    return host;
  } catch {
    return "";
  }
}
