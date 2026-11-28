export interface DomainCandidate {
  name: string;
  firstName: string;
  lastName: string;
  title: string;
  email: string;
  confidence: number;
  source: string;
}

export interface EmailFindResult {
  email: string;
  confidence: number;
  source: string;
}

export interface EmailVerifyResult {
  email: string;
  status: "valid" | "accept_all" | "invalid" | "unknown";
  confidence: number;
  source: string;
}

export interface EmailFinderProvider {
  readonly id: "hunter" | "prospeo";
  isConfigured(): boolean;
  domainSearch(domain: string): Promise<DomainCandidate[]>;
  findEmail(params: {
    domain: string;
    firstName: string;
    lastName: string;
  }): Promise<EmailFindResult | null>;
  verifyEmail(email: string): Promise<EmailVerifyResult>;
}

const TIMEOUT_MS = 10000;

async function fetchJsonWithTimeout<T>(
  url: string,
  init?: RequestInit
): Promise<{ ok: boolean; status: number; data: T | null }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    const data = (await res.json().catch(() => null)) as T | null;
    return { ok: res.ok, status: res.status, data };
  } finally {
    clearTimeout(timer);
  }
}

export function isFounderTitle(title?: string | null): boolean {
  if (!title) return false;
  return /(founder|co-founder|cofounder|ceo|chief executive|cto|chief technology)/i.test(
    title
  );
}

export function isReliableVerification(res: EmailVerifyResult): boolean {
  return res.status === "valid" && res.confidence >= 80;
}

class HunterProvider implements EmailFinderProvider {
  readonly id = "hunter" as const;

  private get apiKey(): string {
    return process.env.HUNTER_API_KEY || "";
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey);
  }

  async domainSearch(domain: string): Promise<DomainCandidate[]> {
    if (!this.apiKey) return [];
    const url = `https://api.hunter.io/v2/domain-search?domain=${encodeURIComponent(
      domain
    )}&limit=10&api_key=${encodeURIComponent(this.apiKey)}`;

    const { ok, data } = await fetchJsonWithTimeout<{
      data?: {
        emails?: Array<{
          value?: string;
          first_name?: string;
          last_name?: string;
          position?: string;
          confidence?: number;
        }>;
      };
    }>(url);

    if (!ok || !data?.data?.emails) return [];

    return data.data.emails
      .filter((e) => e.value && isFounderTitle(e.position))
      .map((e) => ({
        name: `${e.first_name ?? ""} ${e.last_name ?? ""}`.trim() || "Founder",
        firstName: e.first_name ?? "",
        lastName: e.last_name ?? "",
        title: e.position ?? "Founder",
        email: e.value!.toLowerCase(),
        confidence: Number(e.confidence ?? 0),
        source: "hunter",
      }));
  }

  async findEmail(params: {
    domain: string;
    firstName: string;
    lastName: string;
  }): Promise<EmailFindResult | null> {
    if (!this.apiKey || !params.firstName) return null;
    const qs = new URLSearchParams({
      domain: params.domain,
      first_name: params.firstName,
      last_name: params.lastName,
      api_key: this.apiKey,
    });
    const url = `https://api.hunter.io/v2/email-finder?${qs.toString()}`;

    const { ok, data } = await fetchJsonWithTimeout<{
      data?: { email?: string; score?: number };
    }>(url);

    if (!ok || !data?.data?.email) return null;
    return {
      email: data.data.email.toLowerCase(),
      confidence: Number(data.data.score ?? 0),
      source: "hunter",
    };
  }

  async verifyEmail(email: string): Promise<EmailVerifyResult> {
    if (!this.apiKey) {
      return { email, status: "unknown", confidence: 0, source: "hunter" };
    }
    const url = `https://api.hunter.io/v2/email-verifier?email=${encodeURIComponent(
      email
    )}&api_key=${encodeURIComponent(this.apiKey)}`;

    const { ok, data } = await fetchJsonWithTimeout<{
      data?: { status?: string; score?: number };
    }>(url);

    if (!ok || !data?.data) {
      return { email, status: "unknown", confidence: 0, source: "hunter" };
    }

    const rawStatus = data.data.status;
    const status: EmailVerifyResult["status"] =
      rawStatus === "valid"
        ? "valid"
        : rawStatus === "accept_all"
          ? "accept_all"
          : rawStatus === "invalid"
            ? "invalid"
            : "unknown";

    return {
      email: email.toLowerCase(),
      status,
      confidence: Number(data.data.score ?? 0),
      source: "hunter",
    };
  }
}

type ProspeoPerson = {
  person_id?: string;
  first_name?: string | null;
  last_name?: string | null;
  full_name?: string | null;
  current_job_title?: string | null;
  email?: { status?: string | null; revealed?: boolean; email?: string | null } | null;
};

/**
 * Prospeo (current API): /search-person finds people at a company,
 * /enrich-person reveals a verified email. Docs: https://prospeo.io/api-docs
 */
class ProspeoProvider implements EmailFinderProvider {
  readonly id = "prospeo" as const;

  // Emails Prospeo already verified during this request (enrich with only_verified_email).
  private verified = new Map<string, number>();

  private get apiKey(): string {
    return process.env.PROSPEO_API_KEY || "";
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey);
  }

  private async post<T>(path: string, body: unknown) {
    return fetchJsonWithTimeout<T & { error?: boolean; error_code?: string }>(
      `https://api.prospeo.io/${path}`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "X-KEY": this.apiKey,
        },
        body: JSON.stringify(body),
      }
    );
  }

  /** Reveal a verified email for one person. Costs 1 credit only when found. */
  private async enrich(data: Record<string, string>): Promise<ProspeoPerson | null> {
    const { ok, data: res } = await this.post<{ person?: ProspeoPerson }>(
      "enrich-person",
      { only_verified_email: true, data }
    );
    if (!ok || !res || res.error || !res.person) return null;
    const email = res.person.email?.email?.trim().toLowerCase();
    const status = (res.person.email?.status || "").toUpperCase();
    if (email && email.includes("@") && status === "VERIFIED") {
      this.verified.set(email, 95);
      return { ...res.person, email: { ...res.person.email, email } };
    }
    return null;
  }

  private async searchPeople(domain: string): Promise<ProspeoPerson[]> {
    const attempts = [
      { person_seniority: { include: ["Founder/Owner"] } },
      {
        person_job_title: {
          include: ["founder", "ceo", "cto", "chief executive"],
          match_mode: "CONTAINS",
        },
      },
    ];
    for (const extra of attempts) {
      const { ok, data } = await this.post<{
        results?: Array<{ person?: ProspeoPerson }>;
      }>("search-person", {
        page: 1,
        filters: { company: { websites: { include: [domain] } }, ...extra },
      });
      const people = (ok && data?.results ? data.results : [])
        .map((r) => r.person)
        .filter((p): p is ProspeoPerson => Boolean(p?.person_id));
      if (people.length > 0) return people;
    }
    return [];
  }

  async domainSearch(domain: string): Promise<DomainCandidate[]> {
    if (!this.apiKey) return [];
    const people = await this.searchPeople(domain);
    // Founders first; only reveal up to 2 to keep credit use low.
    const ranked = [...people].sort(
      (a, b) =>
        Number(isFounderTitle(b.current_job_title)) -
        Number(isFounderTitle(a.current_job_title))
    );
    const out: DomainCandidate[] = [];
    for (const person of ranked.slice(0, 2)) {
      const enriched = await this.enrich({ person_id: person.person_id! });
      const email = enriched?.email?.email;
      if (!enriched || !email) continue;
      const first = enriched.first_name ?? person.first_name ?? "";
      const last = enriched.last_name ?? person.last_name ?? "";
      out.push({
        name: (enriched.full_name || `${first} ${last}`).trim() || "Founder",
        firstName: first,
        lastName: last,
        title: enriched.current_job_title || person.current_job_title || "Founder",
        email,
        confidence: 95,
        source: "prospeo",
      });
      break; // one verified founder is enough
    }
    return out;
  }

  async findEmail(params: {
    domain: string;
    firstName: string;
    lastName: string;
  }): Promise<EmailFindResult | null> {
    if (!this.apiKey || !params.firstName || !params.lastName) return null;
    const person = await this.enrich({
      first_name: params.firstName,
      last_name: params.lastName,
      company_website: params.domain,
    });
    const email = person?.email?.email;
    if (!email) return null;
    return { email, confidence: 95, source: "prospeo" };
  }

  async verifyEmail(email: string): Promise<EmailVerifyResult> {
    const key = email.trim().toLowerCase();
    const confidence = this.verified.get(key);
    // Prospeo only returns emails it has verified (only_verified_email: true).
    if (confidence) {
      return { email: key, status: "valid", confidence, source: "prospeo" };
    }
    return { email: key, status: "unknown", confidence: 0, source: "prospeo" };
  }
}

export function getEmailFinderProviders(): EmailFinderProvider[] {
  const preferred = (process.env.EMAIL_FINDER_PROVIDER || "hunter").toLowerCase();
  const hunter = new HunterProvider();
  const prospeo = new ProspeoProvider();

  const ordered = preferred === "prospeo" ? [prospeo, hunter] : [hunter, prospeo];
  return ordered.filter((p) => p.isConfigured());
}
