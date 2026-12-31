import type { MetadataRoute } from "next";
import { isPagePath, localizePath } from "@/lib/localePath";

// Pages that exist for readers but must not be advertised in the sitemap (the plain-text files for AI tools).
// /contact is left out too: it redirects to /contact-us.
const LEFT_OUT = new Set(["/llms-txt", "/blogs/llms-txt", "/contact"]);

// The booking form is listed once, as /book. Its pre-filled versions (/book/sharjah/mleiha, /book?service=…) are the same form, not pages to find.
const BOOKING_VARIANT = /^\/(?:ar\/)?book(?:\/|\?)/;

// Built-in pages whose public address differs from their name in the admin (About is /about-us, Blog is /blogs).
export const publicPathOf = (slug: string): string => ({ about: "/about-us", blog: "/blogs" } as Record<string, string>)[slug] ?? `/${slug}`;

// One line per address: the first one wins, but a later copy that knows the real "last changed" date fills it in.
export function tidySitemap(items: MetadataRoute.Sitemap): MetadataRoute.Sitemap {
  const byUrl = new Map<string, MetadataRoute.Sitemap[number]>();
  for (const item of items) {
    const u = new URL(item.url);
    const path = u.pathname.replace(/\/$/, "") || "/";
    if (LEFT_OUT.has(path) || BOOKING_VARIANT.test(path + u.search)) continue;
    const have = byUrl.get(item.url);
    if (!have) byUrl.set(item.url, item);
    else if (!have.lastModified && item.lastModified) byUrl.set(item.url, { ...have, lastModified: item.lastModified });
  }
  return [...byUrl.values()];
}

// Every page is listed twice, English and Arabic (/ar/...), each entry naming both versions, which is how a sitemap says "these are the same page in
// two languages". Files and other addresses that are not pages stay as they are.
export function withArabicTwins(items: MetadataRoute.Sitemap, origin: string): MetadataRoute.Sitemap {
  const out: MetadataRoute.Sitemap = [];
  for (const item of items) {
    const u = new URL(item.url);
    const path = u.pathname.replace(/\/$/, "") + u.search || "/";
    if (u.origin !== origin || !isPagePath(path)) {
      out.push(item);
      continue;
    }
    const en = `${origin}${localizePath(path, "en")}`;
    const ar = `${origin}${localizePath(path, "ar")}`;
    const alternates = { languages: { "en-AE": en, "ar-AE": ar, "x-default": en } };
    out.push({ ...item, url: en, alternates }, { ...item, url: ar, alternates });
  }
  return out;
}
