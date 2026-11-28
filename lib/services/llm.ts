import {
  extractedProfileSchema,
  resumeAdviceSchema,
  type CandidatePreferences,
  type ExtractedProfile,
} from "@/lib/schemas/onboarding";
import {
  enrichedStartupSchema,
  normalizeDomain,
  type EnrichedStartup,
} from "@/lib/schemas/pipeline";
import {
  scoredMatchesResponseSchema,
  type ScoredMatchItem,
} from "@/lib/schemas/matching";
import {
  emailDraftOutputSchema,
  ensureOptOutLine,
  MANDATORY_OPT_OUT_LINE,
  type EmailDraftOutput,
} from "@/lib/schemas/drafts";
import type { NormalizedEvent } from "@/lib/services/news";

type LlmProvider = "gemini" | "anthropic" | "openai";

function resolveProvider(): { provider: LlmProvider; apiKey: string } {
  const configured = (process.env.LLM_PROVIDER || "").toLowerCase();
  const geminiKey = process.env.GEMINI_API_KEY;
  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;

  if (configured === "gemini" && geminiKey) {
    return { provider: "gemini", apiKey: geminiKey };
  }
  if (configured === "openai" && openaiKey) {
    return { provider: "openai", apiKey: openaiKey };
  }
  if (configured === "anthropic" && anthropicKey) {
    return { provider: "anthropic", apiKey: anthropicKey };
  }
  if (geminiKey) {
    return { provider: "gemini", apiKey: geminiKey };
  }
  if (anthropicKey) {
    return { provider: "anthropic", apiKey: anthropicKey };
  }
  if (openaiKey) {
    return { provider: "openai", apiKey: openaiKey };
  }

  throw new LlmHardError(
    "No LLM API key configured. Set GEMINI_API_KEY, ANTHROPIC_API_KEY or OPENAI_API_KEY in your environment."
  );
}

const LLM_TIMEOUT_MS = Number(process.env.LLM_TIMEOUT_MS || 25000);

/** Errors that retrying won't fix (bad key, wrong model, quota, timeout). */
export class LlmHardError extends Error {}

async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, { ...init, signal: AbortSignal.timeout(LLM_TIMEOUT_MS) });
  } catch (err) {
    if (err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError")) {
      throw new LlmHardError(
        `The AI model took longer than ${Math.round(LLM_TIMEOUT_MS / 1000)}s to answer. Please try again.`
      );
    }
    throw err;
  }
}

type LlmCallOptions = {
  /** "bulk" uses the cheap, fast model for background jobs (startup feed). */
  tier?: "default" | "bulk";
  maxTokens?: number;
};

async function callLlm(
  systemPrompt: string,
  userPrompt: string,
  options: LlmCallOptions = {}
): Promise<string> {
  const { provider, apiKey } = resolveProvider();

  if (provider === "anthropic") {
    const res = await fetchWithTimeout("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || "claude-haiku-5-5",
        max_tokens: 1400,
        temperature: 0.2,
        system: systemPrompt,
        messages: [{ role: "user", content: userPrompt }],
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new LlmHardError(`Anthropic API error (${res.status}): ${errText.slice(0, 500)}`);
    }

    const data = (await res.json()) as {
      content?: Array<{ type: string; text?: string }>;
    };
    return data.content?.find((c) => c.type === "text")?.text ?? "";
  }

  // Gemini is called through Google's OpenAI-compatible endpoint.
  const isGemini = provider === "gemini";
  const label = isGemini ? "Gemini" : "OpenAI";
  const endpoint = isGemini
    ? "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"
    : "https://api.openai.com/v1/chat/completions";
  const geminiMain = process.env.GEMINI_MODEL || "gemini-4-hydrogen";
  const geminiCandidates =
    options.tier === "bulk"
      ? [
          process.env.GEMINI_BULK_MODEL || "gemini-3.5-flash-lite",
          process.env.GEMINI_FALLBACK_MODEL,
          geminiMain,
        ]
      : [geminiMain, process.env.GEMINI_FALLBACK_MODEL || "gemini-3.5-flash-lite"];
  const models = isGemini
    ? Array.from(
        new Set(geminiCandidates.filter((m): m is string => Boolean(m && m.trim())))
      )
    : [process.env.OPENAI_MODEL || "gpt-4o-mini"];

  let lastStatus = 0;
  let lastErrText = "";

  for (const model of models) {
    const res = await fetchWithTimeout(endpoint, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: options.maxTokens ?? 4096,
        ...(isGemini ? { reasoning_effort: "low" } : {}),
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string | null }; finish_reason?: string }>;
      };
      const content = data.choices?.[0]?.message?.content ?? "";
      if (content.includes("{")) {
        return content;
      }
      // Empty or cut-off answer (often thinking used up the token budget):
      // try the next model instead of failing.
      lastStatus = 200;
      lastErrText = `empty answer (finish_reason: ${data.choices?.[0]?.finish_reason ?? "unknown"})`;
      continue;
    }

    lastStatus = res.status;
    lastErrText = await res.text();
    // Busy, rate-limited or model not found: try the next model if there is one.
    const tryNext = [404, 429, 500, 503].includes(res.status);
    if (!tryNext) break;
  }

  if (lastStatus === 200) {
    throw new LlmHardError(
      "The AI returned an empty answer. Please try again in a moment."
    );
  }
  if (lastStatus === 503 || lastStatus === 500) {
    throw new LlmHardError(
      "Our AI provider is busy right now. Please try again in a minute."
    );
  }
  if (lastStatus === 429) {
    throw new LlmHardError(
      "We've hit today's AI usage limit. Please try again later."
    );
  }
  throw new LlmHardError(
    `${label} API error (${lastStatus}): ${lastErrText.slice(0, 500)}`
  );
}

function extractJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error("No JSON object found in LLM response.");
  }
  return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
}

export async function extractProfile(text: string): Promise<ExtractedProfile> {
  const cleaned = text.trim().slice(0, 18000);
  if (cleaned.length < 20) {
    throw new Error("Please provide more detail about your background (at least 20 characters).");
  }

  const systemPrompt = [
    "You extract structured job-seeker profiles from resumes or bio text.",
    "Return ONLY valid JSON matching this exact shape (no markdown, no commentary):",
    "{",
    '  "headline": string (concise role/identity summary, max 160 chars),',
    '  "years_experience": number (0 if student/new grad),',
    '  "roles": string[] (up to 10 past/current/target role titles),',
    '  "skills": string[] (up to 25 concrete skills/tools),',
    '  "industries": string[] (up to 10 domains),',
    '  "notable_wins": string[] (up to 8 achievements, preserving numbers/metrics from text; never invent metrics),',
    '  "education": string (degrees/schools or empty string),',
    '  "location": string (city/country or empty string)',
    "}",
  ].join("\n");

  let lastError = "Unknown error";
  let retryNote = "";

  for (let attempt = 1; attempt <= 2; attempt++) {
    const userPrompt = retryNote
      ? `Candidate text:\n"""\n${cleaned}\n"""\n\nPrevious attempt failed validation: ${retryNote}\nFix the JSON and return ONLY valid JSON.`
      : `Candidate text:\n"""\n${cleaned}\n"""`;

    try {
      const raw = await callLlm(systemPrompt, userPrompt);
      const parsedJson = extractJsonObject(raw);
      const validated = extractedProfileSchema.safeParse(parsedJson);
      if (validated.success) {
        return validated.data;
      }
      lastError = validated.error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join("; ");
      retryNote = lastError;
    } catch (err) {
      if (err instanceof LlmHardError) throw err;
      lastError = err instanceof Error ? err.message : "Failed to parse JSON";
      retryNote = lastError;
    }
  }

  throw new Error(`Could not extract a valid profile after 2 attempts: ${lastError}`);
}

export async function getResumeAdvice(
  profile: ExtractedProfile,
  preferences?: Partial<CandidatePreferences>
): Promise<string[]> {
  const systemPrompt = [
    "You are a concise, practical startup career advisor.",
    "Given a candidate's structured profile, give exactly 5 specific, actionable suggestions to strengthen their resume or positioning for early-stage startup founders.",
    "Do NOT rewrite the whole resume. Do NOT promise jobs or visa sponsorship.",
    "Return ONLY valid JSON: { \"suggestions\": [string, string, string, string, string] }.",
  ].join("\n");

  const userPrompt = JSON.stringify({ profile, preferences: preferences ?? {} });

  let lastError = "Unknown error";
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const raw = await callLlm(systemPrompt, userPrompt);
      const parsedJson = extractJsonObject(raw);
      const validated = resumeAdviceSchema.safeParse(parsedJson);
      if (validated.success) {
        return validated.data.suggestions;
      }
      lastError = validated.error.issues
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ");
    } catch (err) {
      if (err instanceof LlmHardError) throw err;
      lastError = err instanceof Error ? err.message : "Failed to parse JSON";
    }
  }

  throw new Error(`Could not generate resume advice: ${lastError}`);
}

export async function enrichStartupEvent(
  event: NormalizedEvent
): Promise<EnrichedStartup> {
  const systemPrompt = [
    "You classify news/launch/hiring items and extract structured startup metadata.",
    "Set is_startup=false if this is a public mega-cap (Google, Meta, Amazon, etc.), VC fund announcement, generic opinion piece, or non-startup.",
    "Return ONLY valid JSON matching:",
    "{",
    '  "is_startup": boolean,',
    '  "name": string,',
    '  "domain": string (company website domain e.g. "acme.ai", or "" if unknown),',
    '  "description": string (1-2 concise sentences),',
    '  "stage": "pre-seed" | "seed" | "series-a" | "series-b" | "later" | "unknown",',
    '  "amount_raised": string | null (e.g. "$4M", "₹25 Cr", or null),',
    '  "funding_date": string | null (YYYY-MM-DD if known, else null),',
    '  "location": string (city/country or ""),',
    '  "remote_friendly": boolean,',
    '  "industries": string[],',
    '  "hiring_signals": string[] (e.g. ["hiring founding engineer", "expanding engineering"])',
    "}",
  ].join("\n");

  const userPrompt = [
    `Source: ${event.source}`,
    `Type: ${event.type}`,
    `Title: ${event.title}`,
    `URL: ${event.url}`,
    `Date: ${event.date}`,
    `Text:\n${event.rawText.slice(0, 3500)}`,
  ].join("\n");

  const raw = await callLlm(systemPrompt, userPrompt);
  const parsedJson = extractJsonObject(raw);
  const validated = enrichedStartupSchema.parse(parsedJson);

  return {
    ...validated,
    domain: normalizeDomain(validated.domain),
  };
}

/**
 * Classify many news items in ONE AI request (free-tier friendly).
 * Returns one entry per input event, or null when the model skipped/garbled it.
 */
export async function enrichStartupEventsBatch(
  events: NormalizedEvent[]
): Promise<Array<EnrichedStartup | null>> {
  if (events.length === 0) return [];

  const systemPrompt = [
    "You classify news/launch/hiring items and extract structured startup metadata.",
    "For EACH numbered item, set is_startup=false if it is a public mega-cap (Google, Meta, Amazon, etc.), a VC fund announcement, a generic opinion piece, or not about a specific startup.",
    "Never invent facts. Use \"\" or null when unknown.",
    'Return ONLY valid JSON: {"items": [ {"index": number, ...fields} ]} with exactly one entry per input item, where fields are:',
    '  "is_startup": boolean,',
    '  "name": string,',
    '  "domain": string (the company\'s official website domain e.g. "acme.ai"; if the item does not state it but you are confident of the official domain for that exact company, give it; otherwise ""),',
    '  "description": string (1-2 concise sentences),',
    '  "stage": "pre-seed" | "seed" | "series-a" | "series-b" | "later" | "unknown",',
    '  "amount_raised": string | null (e.g. "$4M", "₹25 Cr"),',
    '  "funding_date": string | null (YYYY-MM-DD),',
    '  "location": string,',
    '  "remote_friendly": boolean,',
    '  "industries": string[] (max 5),',
    '  "hiring_signals": string[] (max 5)',
    "Startups include young private companies at pre-seed to Series B, and newly launched products from small teams (e.g. Product Hunt, YC, Hacker News hiring posts).",
  ].join("\n");

  const userPrompt = events
    .map((event, index) =>
      [
        `### Item ${index}`,
        `Source: ${event.source} | Type: ${event.type} | Date: ${event.date}`,
        `Title: ${event.title}`,
        `URL: ${event.url}`,
        `Text: ${event.rawText.replace(/\s+/g, " ").slice(0, 1200)}`,
      ].join("\n")
    )
    .join("\n\n");

  const raw = await callLlm(systemPrompt, userPrompt, {
    tier: "bulk",
    maxTokens: Math.min(8000, 400 + events.length * 300),
  });
  const parsed = extractJsonObject(raw) as { items?: unknown };
  const items = Array.isArray(parsed?.items) ? parsed.items : [];

  const results: Array<EnrichedStartup | null> = events.map(() => null);
  items.forEach((item, position) => {
    if (!item || typeof item !== "object") return;
    const rawIndex = (item as { index?: unknown }).index;
    const index = typeof rawIndex === "number" ? rawIndex : position;
    if (index < 0 || index >= events.length) return;
    const validated = enrichedStartupSchema.safeParse(item);
    if (!validated.success) return;
    results[index] = {
      ...validated.data,
      domain: normalizeDomain(validated.data.domain),
    };
  });
  return results;
}

export interface MatchCandidateCompany {
  id: string;
  name: string;
  domain: string;
  description: string;
  stage: string;
  amount_raised: string | null;
  funding_date: string | null;
  location: string;
  remote_friendly: boolean;
  industries: string[];
  hiring_signals: string[];
}

export async function scoreCompanyMatches(
  profile: ExtractedProfile,
  preferences: Record<string, unknown>,
  companies: MatchCandidateCompany[]
): Promise<ScoredMatchItem[]> {
  if (companies.length === 0) return [];

  const systemPrompt = [
    "You score early-stage startups against a candidate's background and preferences.",
    "For each company, assign an integer score (0-100) and write a specific 1-2 sentence reason connecting the candidate's real work/skills to the startup's recent funding, launch, or hiring signal.",
    'Example reason style: "You scaled a B2B onboarding flow at X; they just raised a seed round for onboarding software."',
    "Never invent candidate metrics. Never promise jobs or visa sponsorship.",
    "Respect any negative_signals in preferences (penalize companies matching skipped patterns).",
    "Score honestly, using this scale:",
    "- 80-100: the candidate's real skills or past work clearly fit what the company builds, AND stage/location/remote preferences fit.",
    "- 60-79: good overlap with one notable gap (e.g. adjacent domain, or location needs relocation).",
    "- 40-59: weak or generic overlap (e.g. only 'both use JavaScript').",
    "- 0-39: little real overlap, or a clear mismatch with preferences (wrong country without remote, far larger/later-stage than preferred).",
    "Large or late-stage companies (Series C+, public, or very well known) score at most 50 unless the candidate prefers them.",
    "The reason must name one specific item from the candidate's background and one specific fact about the company. Do not mention the score.",
    'Return ONLY valid JSON: { "matches": [{ "company_id": string, "score": number, "reason": string }] }.',
  ].join("\n");

  const userPrompt = JSON.stringify({
    candidate: profile,
    preferences,
    companies,
  });

  const raw = await callLlm(systemPrompt, userPrompt);
  const parsedJson = extractJsonObject(raw);
  const validated = scoredMatchesResponseSchema.parse(parsedJson);

  const validIds = new Set(companies.map((c) => c.id));
  return validated.matches
    .filter((m) => validIds.has(m.company_id))
    .sort((a, b) => b.score - a.score);
}

export async function extractFounderFromPageText(
  companyName: string,
  pageText: string
): Promise<{ name: string; title: string } | null> {
  const cleaned = pageText.trim().slice(0, 6000);
  if (cleaned.length < 40) return null;

  const systemPrompt = [
    "Extract the primary Founder, Co-founder, CEO, or CTO from the startup's website text.",
    "Only return a name that explicitly appears in the text. Never guess.",
    'Return ONLY valid JSON: { "found": boolean, "name": string, "title": string }.',
  ].join("\n");

  const userPrompt = `Startup: ${companyName}\nWebsite text:\n"""\n${cleaned}\n"""`;

  try {
    const raw = await callLlm(systemPrompt, userPrompt);
    const json = extractJsonObject(raw) as {
      found?: boolean;
      name?: string;
      title?: string;
    };
    if (!json.found || !json.name || json.name.trim().length < 3) {
      return null;
    }
    return {
      name: json.name.trim(),
      title: (json.title || "Founder").trim(),
    };
  } catch {
    return null;
  }
}

const DRAFT_STYLE_GUIDE = [
  "Write a short cold email from a job seeker to a startup founder.",
  "Follow EVERY rule strictly:",
  "- 90 to 140 words total, plain text only, no markdown, no links unless the candidate explicitly provided a portfolio/LinkedIn link.",
  '- Greeting: if founder.name is provided, start with "Hi <first name>," (e.g. "Hi Llion,"). Otherwise start with "Hi there,". Never just "Hi,".',
  "- Open with something specific and recent about the company (from recent company_events), NOT generic flattery. Describe the news accurately: only call it a funding round if the event says so.",
  "- Include 1-2 concrete proof points from the candidate's notable_wins with real numbers (never invent numbers).",
  '- End the pitch with a clear small ask: "Open to a 15-minute call next week?"',
  "- Mention work authorization ONLY if relevant to the company's location and the candidate provided it; NEVER ask for sponsorship directly; NEVER promise jobs or visa sponsorship.",
  '- BANNED phrases (never use): "I hope this email finds you well", "I am writing to express", "passionate", "synergy", "leverage", "delve", or em-dash chains.',
  "- Subject: under 7 words, specific, lowercase-friendly.",
  `- End the email on its own final line with: "${MANDATORY_OPT_OUT_LINE}"`,
  'Return ONLY valid JSON: { "subject": string, "body": string }.',
].join("\n");

export async function generateColdEmailDraft(params: {
  candidateProfile: ExtractedProfile;
  preferences: Record<string, unknown>;
  company: {
    name: string;
    domain: string;
    description: string;
    stage: string;
    amount_raised: string | null;
    location: string;
  };
  recentEvents: Array<{ type: string; title: string; date: string }>;
  founder?: { name: string; title: string } | null;
  matchReason: string;
}): Promise<EmailDraftOutput> {
  const userPrompt = JSON.stringify(params);
  const raw = await callLlm(DRAFT_STYLE_GUIDE, userPrompt);
  const parsed = emailDraftOutputSchema.parse(extractJsonObject(raw));
  return {
    subject: parsed.subject,
    body: ensureOptOutLine(parsed.body),
  };
}

export async function refineColdEmailDraft(params: {
  subject: string;
  body: string;
  instruction: string;
  candidateProfile?: ExtractedProfile | null;
}): Promise<EmailDraftOutput> {
  const systemPrompt = [
    DRAFT_STYLE_GUIDE,
    "Apply the user's edit instruction to the existing subject and body while keeping all style rules and the mandatory opt-out line.",
  ].join("\n");

  const userPrompt = JSON.stringify({
    current_subject: params.subject,
    current_body: params.body,
    instruction: params.instruction,
    candidate_profile: params.candidateProfile ?? null,
  });

  const raw = await callLlm(systemPrompt, userPrompt);
  const parsed = emailDraftOutputSchema.parse(extractJsonObject(raw));
  return {
    subject: parsed.subject,
    body: ensureOptOutLine(parsed.body),
  };
}

export async function generateFollowupDraft(params: {
  originalSubject: string;
  originalBody: string;
  followupNumber: 1 | 2;
}): Promise<string> {
  const systemPrompt = [
    "Write a brief, polite cold-email follow-up (2-3 short lines, plain text only).",
    "Do not guilt-trip or use flattery. Reference the previous note naturally.",
    `End on a separate final line with: "${MANDATORY_OPT_OUT_LINE}"`,
    'Return ONLY valid JSON: { "body": string }.',
  ].join("\n");

  const userPrompt = JSON.stringify({
    followup_number: params.followupNumber,
    original_subject: params.originalSubject,
    original_body: params.originalBody,
  });

  const raw = await callLlm(systemPrompt, userPrompt);
  const parsed = extractJsonObject(raw) as { body?: string };
  const body = (parsed.body || "").trim();
  if (body.length < 20) {
    throw new Error("Generated follow-up was too short.");
  }
  return ensureOptOutLine(body);
}
