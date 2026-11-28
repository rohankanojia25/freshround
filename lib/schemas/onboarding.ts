import { z } from "zod";

export const extractedProfileSchema = z.object({
  headline: z.string().trim().min(1).max(160),
  years_experience: z.number().min(0).max(60),
  roles: z.array(z.string().trim().min(1)).max(10),
  skills: z.array(z.string().trim().min(1)).max(25),
  industries: z.array(z.string().trim().min(1)).max(10),
  notable_wins: z.array(z.string().trim().min(1)).max(8),
  education: z.string().trim().max(240),
  location: z.string().trim().max(120),
});

export type ExtractedProfile = z.infer<typeof extractedProfileSchema>;

export const STARTUP_STAGES = [
  "pre-seed",
  "seed",
  "series-a",
  "series-b",
] as const;

export const WORK_MODES = ["remote", "hybrid", "onsite"] as const;

export const EMAIL_TONES = ["casual", "professional"] as const;

export const candidatePreferencesSchema = z.object({
  target_roles: z.array(z.string().trim().min(1)).min(1).max(10),
  startup_stages: z.array(z.enum(STARTUP_STAGES)).min(1),
  work_modes: z.array(z.enum(WORK_MODES)).min(1),
  preferred_cities: z.array(z.string().trim().min(1)).max(10).default([]),
  industries_include: z.array(z.string().trim().min(1)).max(12).default([]),
  industries_avoid: z.array(z.string().trim().min(1)).max(12).default([]),
  work_authorization: z.string().trim().max(160).optional().default(""),
  salary_floor: z.string().trim().max(80).optional().default(""),
  email_tone: z.enum(EMAIL_TONES).default("casual"),
});

export type CandidatePreferences = z.infer<typeof candidatePreferencesSchema>;

export const resumeAdviceSchema = z.object({
  suggestions: z.array(z.string().trim().min(10).max(320)).length(5),
});
