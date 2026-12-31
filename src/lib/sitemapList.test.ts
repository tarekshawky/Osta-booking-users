import { describe, expect, it } from "vitest";
import { publicPathOf, tidySitemap, withArabicTwins } from "./sitemapList";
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

describe("booking addresses", () => {
  it("lists only /book, never its pre-filled versions", () => {
    const urls = [`${B}/book`, `${B}/book/sharjah`, `${B}/book/sharjah/mleiha`, `${B}/book?emirate=Sharjah&area=Mleiha`, `${B}/book?service=ac-cleaning`, `${B}/ar/book/sharjah/mleiha`, `${B}/booking-tips`];
    expect(tidySitemap(urls.map((url) => ({ url }))).map((i) => i.url)).toEqual([`${B}/book`, `${B}/booking-tips`]);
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

describe("withArabicTwins", () => {
  it("lists every page in English and Arabic, each naming both", () => {
    const out = withArabicTwins([{ url: `${B}/`, priority: 1 }, { url: `${B}/services/ac-repair` }], B);
    expect(out.map((i) => i.url)).toEqual([`${B}/`, `${B}/ar`, `${B}/services/ac-repair`, `${B}/ar/services/ac-repair`]);
    expect(out[1].alternates?.languages).toEqual({ "en-AE": `${B}/`, "ar-AE": `${B}/ar`, "x-default": `${B}/` });
    expect(out[1].priority).toBe(1);
  });
  it("keeps queries and leaves files and other hosts alone", () => {
    const out = withArabicTwins([{ url: `${B}/knowledge/faq?page=2` }, { url: `${B}/llms.txt` }, { url: "https://other.example/x" }], B);
    expect(out.map((i) => i.url)).toEqual([`${B}/knowledge/faq?page=2`, `${B}/ar/knowledge/faq?page=2`, `${B}/llms.txt`, "https://other.example/x"]);
  });
});
