import type { NextConfig } from "next";
import { adminOrigins, securityHeaders } from "./src/lib/securityHeaders";
import { OLD_SITE_REDIRECTS } from "./src/lib/oldSiteRedirects";
import { ADMIN_ORIGIN } from "./src/lib/media";
import { localizePath } from "./src/lib/localePath";

// The admin that shows the website's draft preview in a frame: the API address, plus any extra addresses in ADMIN_FRAME_ORIGINS.
const framedBy = adminOrigins({ apiBase: process.env.NEXT_PUBLIC_API_BASE ?? "https://osta-invoices.com/api/v1", extra: process.env.ADMIN_FRAME_ORIGINS });

const nextConfig: NextConfig = {
  // The page's styles stay in their own two files, not inside every page: measured on the home page, putting them inside made the page about
  // 20 KB heavier on every visit and PageSpeed fell from about 95 to 90, while the files are kept by the browser between pages.
  poweredByHeader: false, // do not announce the framework in every response
  // Old addresses of the previous website lead to the matching page here (see src/lib/oldSiteRedirects.ts).
  async redirects() {
    return [
      // One address for the website: ostaservices.com without "www" is sent to www.ostaservices.com with the same path and query, so search
      // engines do not see two copies. /api is left alone (the admin calls it), and so is /.well-known (used to renew certificates).
      { source: "/:path((?!api/|\\.well-known/).*)", has: [{ type: "host" as const, value: "ostaservices\\.com" }], destination: "https://www.ostaservices.com/:path", permanent: true },
      // The deployment's own *.vercel.app address is not the website: whoever arrives there (old links, search results) is sent to the
      // company domain with the same path and query. Only this exact host; the per-deployment preview addresses are left alone.
      { source: "/:path*", has: [{ type: "host" as const, value: "osta-invoice-users.vercel.app" }], destination: "https://www.ostaservices.com/:path*", permanent: true },
      ...OLD_SITE_REDIRECTS,
      // The same old addresses under /ar (the Arabic version of the site) lead to the Arabic page.
      ...OLD_SITE_REDIRECTS.filter((r) => r.source !== "/").map((r) => ({ ...r, source: `/ar${r.source}`, destination: localizePath(r.destination, "ar") })),
    ];
  },
  // Share pictures are given to Facebook, WhatsApp and the others as www.ostaservices.com/media/<id> (see shareImage in src/lib/media.ts).
  async rewrites() {
    return [{ source: "/media/:id", destination: `${ADMIN_ORIGIN}/api/media/:id` }];
  },
  async headers() {
    // Development needs eval for hot reload, so the policy is for the real (production) site only.
    if (process.env.NODE_ENV !== "production") return [];
    return [
      { source: "/:path*", headers: securityHeaders() },
      // The Arabic font files in /public/fonts carry a fingerprint in their name, so browsers may keep them for good.
      { source: "/fonts/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      // Hostinger's temporary addresses (*.hostingersite.com) are not the website either: keep search engines from listing them beside
      // the real one.
      { source: "/:path*", has: [{ type: "host" as const, value: ".*\\.hostingersite\\.com" }], headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
      // the draft preview is shown inside the admin's page editor: only that address may frame it (later rule overrides the policy above)
      { source: "/preview/:path*", headers: securityHeaders({ framedBy }) },
    ];
  },
};

export default nextConfig;
