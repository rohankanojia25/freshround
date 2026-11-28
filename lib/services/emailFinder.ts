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

class ProspeoProvider implements EmailFinderProvider {
  readonly id = "prospeo" as const;

  private get apiKey(): string {
    return process.env.PROSPEO_API_KEY || "";
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey);
  }

  async domainSearch(domain: string): Promise<DomainCandidate[]> {
    if (!this.apiKey) return [];
    const { ok, data } = await fetchJsonWithTimeout<{
      response?: {
        email_list?: Array<{
          email?: string;
          first_name?: string;
          last_name?: string;
          position?: string;
          verification?: { status?: string };
        }>;
      };
    }>("https://api.prospeo.io/domain-search", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "X-KEY": this.apiKey,
      },
      body: JSON.stringify({ company: domain, limit: 10 }),
    });

    if (!ok || !data?.response?.email_list) return [];

    return data.response.email_list
      .filter((e) => e.email && isFounderTitle(e.position))
      .map((e) => ({
        name: `${e.first_name ?? ""} ${e.last_name ?? ""}`.trim() || "Founder",
        firstName: e.first_name ?? "",
        lastName: e.last_name ?? "",
        title: e.position ?? "Founder",
        email: e.email!.toLowerCase(),
        confidence: e.verification?.status === "VALID" ? 92 : 70,
        source: "prospeo",
      }));
  }

  async findEmail(params: {
    domain: string;
    firstName: string;
    lastName: string;
  }): Promise<EmailFindResult | null> {
    if (!this.apiKey || !params.firstName) return null;
    const { ok, data } = await fetchJsonWithTimeout<{
      response?: {
        email?: string;
        email_status?: string;
      };
    }>("https://api.prospeo.io/email-finder", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "X-KEY": this.apiKey,
      },
      body: JSON.stringify({
        first_name: params.firstName,
        last_name: params.lastName,
        company: params.domain,
      }),
    });

    if (!ok || !data?.response?.email) return null;
    return {
      email: data.response.email.toLowerCase(),
      confidence: data.response.email_status === "VALID" ? 92 : 70,
      source: "prospeo",
    };
  }

  async verifyEmail(email: string): Promise<EmailVerifyResult> {
    if (!this.apiKey) {
      return { email, status: "unknown", confidence: 0, source: "prospeo" };
    }
    const { ok, data } = await fetchJsonWithTimeout<{
      response?: { email_status?: string };
    }>("https://api.prospeo.io/email-verifier", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "X-KEY": this.apiKey,
      },
      body: JSON.stringify({ email }),
    });

    const raw = data?.response?.email_status?.toUpperCase();
    if (!ok || !raw) {
      return { email, status: "unknown", confidence: 0, source: "prospeo" };
    }

    const status: EmailVerifyResult["status"] =
      raw === "VALID"
        ? "valid"
        : raw === "CATCH_ALL"
          ? "accept_all"
          : raw === "INVALID"
            ? "invalid"
            : "unknown";

    return {
      email: email.toLowerCase(),
      status,
      confidence: status === "valid" ? 92 : status === "accept_all" ? 60 : 10,
      source: "prospeo",
    };
  }
}

export function getEmailFinderProviders(): EmailFinderProvider[] {
  const preferred = (process.env.EMAIL_FINDER_PROVIDER || "hunter").toLowerCase();
  const hunter = new HunterProvider();
  const prospeo = new ProspeoProvider();

  const ordered = preferred === "prospeo" ? [prospeo, hunter] : [hunter, prospeo];
  return ordered.filter((p) => p.isConfigured());
}
