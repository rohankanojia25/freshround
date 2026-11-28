const DEFAULT_SITE_URL = "https://freshround.vercel.app";

function isUsable(url: string | undefined): url is string {
  if (!url) return false;
  // Never let a dev address leak into production metadata (og:image, sitemap).
  if (process.env.NODE_ENV === "production" && /localhost|127\.0\.0\.1/.test(url)) {
    return false;
  }
  return /^https?:\/\//.test(url);
}

/** Public base URL of the site, without a trailing slash. */
export function getSiteUrl(): string {
  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : undefined;

  const candidates = [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.NEXT_PUBLIC_APP_URL,
    vercelProd,
  ];

  const url = candidates.find(isUsable) ?? DEFAULT_SITE_URL;
  return url.replace(/\/+$/, "");
}
