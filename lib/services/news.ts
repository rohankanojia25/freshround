import { decodeEntities } from "@/lib/text";
import { XMLParser } from "fast-xml-parser";
import { RSS_FEEDS } from "@/lib/config/news-feeds";

export type EventType = "funding" | "launch" | "hiring";

export interface NormalizedEvent {
  type: EventType;
  title: string;
  url: string;
  date: string;
  rawText: string;
  source: string;
}

const REQUEST_TIMEOUT_MS = 10000;
const USER_AGENT = "FreshroundBot/1.0 (+https://freshround.app)";

function stripHtml(input: string): string {
  // Decode twice: some feeds double-encode (e.g. &amp;#8217;).
  return decodeEntities(decodeEntities(input.replace(/<[^>]+>/g, " ")))
    .replace(/\s+/g, " ")
    .trim();
}

function safeIsoDate(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") {
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) {
      return d.toISOString();
    }
  }
  return new Date().toISOString();
}

async function fetchWithTimeout(url: string, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        "user-agent": USER_AGENT,
        ...(init?.headers ?? {}),
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchRssEvents(): Promise<{
  events: NormalizedEvent[];
  errors: string[];
}> {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: "@_",
  });
  const events: NormalizedEvent[] = [];
  const errors: string[] = [];

  await Promise.all(
    RSS_FEEDS.map(async (feed) => {
      try {
        const res = await fetchWithTimeout(feed.url);
        if (!res.ok) {
          errors.push(`RSS ${feed.id}: HTTP ${res.status}`);
          return;
        }
        const xml = await res.text();
        const parsed = parser.parse(xml) as {
          rss?: { channel?: { item?: unknown } };
          feed?: { entry?: unknown };
        };

        const rawItems =
          parsed.rss?.channel?.item ?? parsed.feed?.entry ?? [];
        const items = Array.isArray(rawItems) ? rawItems : [rawItems];

        for (const item of items.slice(0, 12)) {
          if (!item || typeof item !== "object") continue;
          const rec = item as Record<string, unknown>;
          const title = stripHtml(String(rec.title ?? "")).slice(0, 240);
          const linkObj = rec.link as
            | string
            | { "@_href"?: string }
            | Array<{ "@_href"?: string }>
            | undefined;
          const url =
            typeof linkObj === "string"
              ? linkObj.trim()
              : Array.isArray(linkObj)
                ? String(linkObj[0]?.["@_href"] ?? "").trim()
                : String(linkObj?.["@_href"] ?? "").trim();

          if (!title || !url) continue;

          const body = stripHtml(
            String(
              rec["content:encoded"] ??
                rec.description ??
                rec.summary ??
                rec.content ??
                title
            )
          ).slice(0, 4000);

          events.push({
            type: feed.defaultType,
            title,
            url,
            date: safeIsoDate(rec.pubDate ?? rec.published ?? rec.updated),
            rawText: `${title}\n${body}`,
            source: feed.id,
          });
        }
      } catch (err) {
        errors.push(
          `RSS ${feed.id}: ${err instanceof Error ? err.message : "fetch failed"}`
        );
      }
    })
  );

  return { events, errors };
}

export async function fetchYcEvents(): Promise<{
  events: NormalizedEvent[];
  errors: string[];
}> {
  // Public OSS YC company JSON endpoint; skip gracefully if unreachable or changed.
  const ycUrl =
    process.env.YC_COMPANIES_FEED_URL ||
    "https://yc-oss.github.io/api/batches/latest.json";

  try {
    const res = await fetchWithTimeout(ycUrl);
    if (!res.ok) {
      return { events: [], errors: [] };
    }

    const data = (await res.json()) as Array<{
      name?: string;
      website?: string;
      one_liner?: string;
      long_description?: string;
      batch?: string;
      industries?: string[];
      regions?: string[];
      isHiring?: boolean;
      url?: string;
    }>;

    if (!Array.isArray(data)) {
      return { events: [], errors: [] };
    }

    const events: NormalizedEvent[] = [];
    for (const company of data.slice(0, 20)) {
      if (!company.name || !company.website) continue;
      const url = company.url || company.website;
      events.push({
        type: company.isHiring ? "hiring" : "launch",
        title: `${company.name} (${company.batch || "YC"}) — ${company.one_liner || ""}`.slice(
          0,
          240
        ),
        url,
        date: new Date().toISOString(),
        rawText: [
          `Company: ${company.name}`,
          `Website: ${company.website}`,
          `Batch: ${company.batch ?? ""}`,
          `One-liner: ${company.one_liner ?? ""}`,
          `Description: ${company.long_description ?? ""}`,
          `Industries: ${(company.industries ?? []).join(", ")}`,
          `Regions: ${(company.regions ?? []).join(", ")}`,
          `Hiring: ${company.isHiring ? "yes" : "unknown"}`,
        ].join("\n"),
        source: "ycombinator",
      });
    }

    return { events, errors: [] };
  } catch {
    // Graceful skip if not accessible
    return { events: [], errors: [] };
  }
}

export async function fetchProductHuntEvents(): Promise<{
  events: NormalizedEvent[];
  errors: string[];
}> {
  const token = process.env.PRODUCT_HUNT_TOKEN;
  if (!token) {
    return { events: [], errors: [] };
  }

  try {
    const query = `
      query {
        posts(first: 15, order: VOTES) {
          edges {
            node {
              id
              name
              tagline
              url
              website
              createdAt
              topics {
                edges {
                  node { name }
                }
              }
            }
          }
        }
      }
    `;

    const res = await fetchWithTimeout("https://api.producthunt.com/v2/api/graphql", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ query }),
    });

    if (!res.ok) {
      return {
        events: [],
        errors: [`Product Hunt API: HTTP ${res.status}`],
      };
    }

    const json = (await res.json()) as {
      data?: {
        posts?: {
          edges?: Array<{
            node?: {
              name?: string;
              tagline?: string;
              url?: string;
              website?: string;
              createdAt?: string;
              topics?: { edges?: Array<{ node?: { name?: string } }> };
            };
          }>;
        };
      };
    };

    const edges = json.data?.posts?.edges ?? [];
    const events: NormalizedEvent[] = [];

    for (const edge of edges) {
      const node = edge.node;
      if (!node?.name || !node?.url) continue;
      const topics = (node.topics?.edges ?? [])
        .map((t) => t.node?.name)
        .filter(Boolean)
        .join(", ");

      events.push({
        type: "launch",
        title: `${node.name}: ${node.tagline ?? ""}`.slice(0, 240),
        url: node.url,
        date: safeIsoDate(node.createdAt),
        rawText: [
          `Product: ${node.name}`,
          `Tagline: ${node.tagline ?? ""}`,
          `Website: ${node.website ?? ""}`,
          `Topics: ${topics}`,
        ].join("\n"),
        source: "product-hunt",
      });
    }

    return { events, errors: [] };
  } catch (err) {
    return {
      events: [],
      errors: [
        `Product Hunt API: ${err instanceof Error ? err.message : "failed"}`,
      ],
    };
  }
}

export async function fetchHnWhoIsHiringEvents(): Promise<{
  events: NormalizedEvent[];
  errors: string[];
}> {
  try {
    const userRes = await fetchWithTimeout(
      "https://hacker-news.firebaseio.com/v0/user/whoishiring.json"
    );
    if (!userRes.ok) {
      return {
        events: [],
        errors: [`HN API user: HTTP ${userRes.status}`],
      };
    }

    const user = (await userRes.json()) as { submitted?: number[] };
    const candidateIds = (user.submitted ?? []).slice(0, 5);

    let threadKids: number[] = [];
    let threadId = 0;

    for (const id of candidateIds) {
      const itemRes = await fetchWithTimeout(
        `https://hacker-news.firebaseio.com/v0/item/${id}.json`
      );
      if (!itemRes.ok) continue;
      const item = (await itemRes.json()) as {
        title?: string;
        kids?: number[];
      };
      if (
        item.title &&
        item.title.toLowerCase().includes("who is hiring") &&
        Array.isArray(item.kids)
      ) {
        threadKids = item.kids.slice(0, 25);
        threadId = id;
        break;
      }
    }

    if (threadKids.length === 0) {
      return { events: [], errors: [] };
    }

    const events: NormalizedEvent[] = [];
    await Promise.all(
      threadKids.map(async (commentId) => {
        try {
          const res = await fetchWithTimeout(
            `https://hacker-news.firebaseio.com/v0/item/${commentId}.json`
          );
          if (!res.ok) return;
          const comment = (await res.json()) as {
            text?: string;
            time?: number;
            deleted?: boolean;
            dead?: boolean;
          };
          if (!comment.text || comment.deleted || comment.dead) return;
          const clean = stripHtml(comment.text);
          if (clean.length < 40) return;
          const firstLine = clean.split("|")[0]?.trim() || clean.slice(0, 120);

          events.push({
            type: "hiring",
            title: `HN Hiring (${threadId}): ${firstLine}`.slice(0, 240),
            url: `https://news.ycombinator.com/item?id=${commentId}`,
            date: safeIsoDate((comment.time ?? Date.now() / 1000) * 1000),
            rawText: clean.slice(0, 4000),
            source: "hn-who-is-hiring",
          });
        } catch {
          // Skip individual comment timeout
        }
      })
    );

    return { events, errors: [] };
  } catch (err) {
    return {
      events: [],
      errors: [`HN API: ${err instanceof Error ? err.message : "failed"}`],
    };
  }
}

export async function collectAllEvents(): Promise<{
  events: NormalizedEvent[];
  errors: string[];
}> {
  const results = await Promise.allSettled([
    fetchRssEvents(),
    fetchYcEvents(),
    fetchProductHuntEvents(),
    fetchHnWhoIsHiringEvents(),
  ]);

  const events: NormalizedEvent[] = [];
  const errors: string[] = [];

  for (const res of results) {
    if (res.status === "fulfilled") {
      events.push(...res.value.events);
      errors.push(...res.value.errors);
    } else {
      errors.push(
        res.reason instanceof Error ? res.reason.message : "Ingestor failed"
      );
    }
  }

  return { events, errors };
}
