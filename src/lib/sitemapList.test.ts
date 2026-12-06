import { describe, expect, it } from "vitest";
import { publicPathOf, tidySitemap } from "./sitemapList";
import { siteOrigin } from "./siteUrl";

const B = "https://www.ostaservices.com";

describe("tidySitemap", () => {
  it("lists an address once and keeps a real last-changed date", () => {
    const out = tidySitemap([{ url: `${B}/about` }, { url: `${B}/blogs/a` }, { url: `${B}/about`, lastModified: "2026-12-01" }]);
    expect(out.map((i) => i.url)).toEqual([`${B}/about`, `${B}/blogs/a`]);
    expect(out[0].lastModified).toBe("2026-12-01");
  });
  it("leaves out the plain-text AI pages", () => {
    expect(tidySitemap([{ url: `${B}/llms-txt` }, { url: `${B}/blogs/llms-txt` }, { url: `${B}/blogs/x` }]).map((i) => i.url)).toEqual([`${B}/blogs/x`]);
  });
});

describe("publicPathOf", () => {
  it("lists a built-in page under the address it has on the website", () => {
    expect(publicPathOf("about")).toBe("/about-us");
    expect(publicPathOf("blog")).toBe("/blogs");
    expect(publicPathOf("contact")).toBe("/contact");
    expect(publicPathOf("ac-repair-dubai")).toBe("/ac-repair-dubai");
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
