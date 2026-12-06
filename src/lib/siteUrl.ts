// Public origin of this site (canonical links, sitemap, robots, structured data).
// Set SITE_URL on the host to change it; the default is the production domain.
export const PRODUCTION_ORIGIN = "https://www.ostaservices.com";

// A host's *.vercel.app address is only the way into a deployment, never the address search engines should be given:
// if SITE_URL still holds one, the company domain is used instead.
export function siteOrigin(value: string | undefined): string {
  const v = (value ?? "").trim().replace(/\/$/, "");
  if (!/^https?:\/\/[^/\s]+$/.test(v)) return PRODUCTION_ORIGIN;
  return /\.vercel\.app$/i.test(new URL(v).hostname) ? PRODUCTION_ORIGIN : v;
}

export const SITE_URL = siteOrigin(process.env.SITE_URL);
