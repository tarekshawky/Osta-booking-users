import type { MetadataRoute } from "next";

// Pages that exist for readers but must not be advertised in the sitemap (the plain-text files for AI tools).
const LEFT_OUT = new Set(["/llms-txt", "/blogs/llms-txt"]);

// One line per address: the first one wins, but a later copy that knows the real "last changed" date fills it in.
export function tidySitemap(items: MetadataRoute.Sitemap): MetadataRoute.Sitemap {
  const byUrl = new Map<string, MetadataRoute.Sitemap[number]>();
  for (const item of items) {
    const path = new URL(item.url).pathname.replace(/\/$/, "") || "/";
    if (LEFT_OUT.has(path)) continue;
    const have = byUrl.get(item.url);
    if (!have) byUrl.set(item.url, item);
    else if (!have.lastModified && item.lastModified) byUrl.set(item.url, { ...have, lastModified: item.lastModified });
  }
  return [...byUrl.values()];
}
