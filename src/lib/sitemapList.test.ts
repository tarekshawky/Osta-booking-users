import { describe, expect, it } from "vitest";
import { tidySitemap } from "./sitemapList";
import { siteOrigin } from "./siteUrl";

const B = "https://www.ostaservices.com";

describe("tidySitemap", () => {
  it("lists an address once and keeps a real last-changed date", () => {
    const out = tidySitemap([{ url: `${B}/about` }, { url: `${B}/blog/a` }, { url: `${B}/about`, lastModified: "2026-12-01" }]);
    expect(out.map((i) => i.url)).toEqual([`${B}/about`, `${B}/blog/a`]);
    expect(out[0].lastModified).toBe("2026-12-01");
  });
  it("leaves out the plain-text AI pages", () => {
    expect(tidySitemap([{ url: `${B}/llms-txt` }, { url: `${B}/blog/llms-txt` }, { url: `${B}/blog/x` }]).map((i) => i.url)).toEqual([`${B}/blog/x`]);
  });
});

describe("siteOrigin", () => {
  it("never gives search engines a vercel.app address", () => {
    expect(siteOrigin("https://osta-invoice-users.vercel.app")).toBe(B);
    expect(siteOrigin("https://osta-invoice-users.vercel.app/")).toBe(B);
  });
  it("uses the company domain by default and honours another real domain", () => {
    expect(siteOrigin(undefined)).toBe(B);
    expect(siteOrigin("not a url")).toBe(B);
    expect(siteOrigin("https://example.com/")).toBe("https://example.com");
  });
});
