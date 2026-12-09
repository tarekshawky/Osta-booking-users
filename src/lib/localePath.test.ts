import { describe, expect, it } from "vitest";
import { isPagePath, localizePath, splitLocale } from "./localePath";

describe("Arabic addresses", () => {
  it("puts /ar in front of pages, keeping query and hash", () => {
    expect(localizePath("/", "ar")).toBe("/ar");
    expect(localizePath("/services", "ar")).toBe("/ar/services");
    expect(localizePath("/book?service=x#top", "ar")).toBe("/ar/book?service=x#top");
    expect(localizePath("/?a=1", "ar")).toBe("/ar?a=1");
  });
  it("never doubles the prefix and takes it off for English", () => {
    expect(localizePath("/ar/services", "ar")).toBe("/ar/services");
    expect(localizePath("/ar", "ar")).toBe("/ar");
    expect(localizePath("/ar/services", "en")).toBe("/services");
    expect(localizePath("/ar", "en")).toBe("/");
    expect(localizePath("/ar?x=1", "en")).toBe("/?x=1");
  });
  it("leaves outside links, files, pictures and the API alone", () => {
    for (const h of ["https://example.com/a", "//cdn.example.com/a", "mailto:a@b.c", "tel:+971", "#top", "/api/v1/x", "/media/abc", "/llms.txt", "/sitemap.xml", "/knowledge.json", "/_next/static/a.js", "/icon", "/apple-icon?v=1", "/favicon.ico"]) {
      expect(localizePath(h, "ar")).toBe(h);
    }
  });
  it("does not mistake a page that merely starts with ar", () => {
    expect(splitLocale("/area-guide")).toEqual({ lang: "en", path: "/area-guide" });
    expect(localizePath("/area-guide", "ar")).toBe("/ar/area-guide");
    expect(splitLocale("/ar/area-guide")).toEqual({ lang: "ar", path: "/area-guide" });
  });
  it("tells pages from other addresses", () => {
    expect(isPagePath("/ac-services-al-ain")).toBe(true);
    expect(isPagePath("/blogs/my-post")).toBe(true);
    expect(isPagePath("/media/x")).toBe(false);
  });
});
