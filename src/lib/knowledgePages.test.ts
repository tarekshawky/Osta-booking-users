import { describe, expect, it } from "vitest";
import { breadcrumbJsonLd, entryJsonLd, entryLang, entryPath, pickText, safeAttachments, withLang, type KEntryPage } from "./knowledgePages";

const page = (o: Partial<KEntryPage["entry"]> = {}): KEntryPage => ({
  indexable: true, breadcrumb: [],
  entry: { slug: "r32-gas", sectionKey: "guides", sectionTitleEn: "Guides", sectionTitleAr: "أدلة", type: "GUIDE", titleEn: "R32 gas", titleAr: "غاز R32", excerptEn: "About R32.", excerptAr: "عن R32.", tags: [], langs: ["en", "ar"], updatedAt: "2026-12-01T00:00:00Z",
    htmlEn: "<p>Hello</p>", htmlAr: "<p>مرحبا</p>", sourceUrl: "/x", verifiedAt: "2026-11-30T00:00:00Z", topics: [], schemaOn: true, services: [], related: [], ...o },
});

describe("addresses and languages", () => {
  it("builds the entry address from the category and the entry's own address", () => expect(entryPath({ sectionKey: "guides", slug: "r32-gas" })).toBe("/knowledge/guides/r32-gas"));
  it("keeps the chosen language in links, and adds nothing when none was chosen", () => {
    expect(withLang("/knowledge", "ar")).toBe("/knowledge?lang=ar");
    expect(withLang("/knowledge?q=gas", "en")).toBe("/knowledge?q=gas&lang=en");
    expect(withLang("/knowledge", null)).toBe("/knowledge");
  });
  it("shows an entry in its only language when the visitor's language is missing", () => {
    expect(entryLang(["en", "ar"], "ar")).toBe("ar");
    expect(entryLang(["en"], "ar")).toBe("en");
    expect(entryLang(["ar"], "en")).toBe("ar");
  });
  it("picks the other language when one text is empty", () => expect(pickText("ar", "Hi", "")).toBe("Hi"));
});

describe("structured data", () => {
  it("describes an article and the way to it", () => {
    const [article] = entryJsonLd(page(), "en", "https://x.test", "Osta") as Record<string, unknown>[];
    expect(article).toMatchObject({ "@type": "Article", headline: "R32 gas", inLanguage: "en", url: "https://x.test/knowledge/guides/r32-gas", dateModified: "2026-12-01T00:00:00Z" });
    const crumbs = breadcrumbJsonLd([{ en: "Knowledge", ar: "المعرفة", path: "/knowledge" }, { en: "Guides", ar: "أدلة", path: "/knowledge/guides" }], "ar", "https://x.test") as { itemListElement: { name: string; item: string; position: number }[] };
    expect(crumbs.itemListElement.map((c) => [c.position, c.name, c.item])).toEqual([[1, "المعرفة", "https://x.test/knowledge"], [2, "أدلة", "https://x.test/knowledge/guides"]]);
  });
  it("adds a question page only for an FAQ the owner allowed in structured data", () => {
    expect(entryJsonLd(page({ type: "FAQ" }), "en", "https://x.test", "Osta")).toHaveLength(2);
    expect(entryJsonLd(page({ type: "FAQ", schemaOn: false }), "en", "https://x.test", "Osta")).toHaveLength(1);
    expect(entryJsonLd(page({ type: "GUIDE" }), "en", "https://x.test", "Osta")).toHaveLength(1);
  });
  it("uses the language that exists", () => {
    const [a] = entryJsonLd(page({ langs: ["ar"] }), "en", "https://x.test", "Osta") as Record<string, unknown>[];
    expect(a.inLanguage).toBe("ar");
  });
});

describe("attachments", () => {
  it("draws only safe addresses and videos with a known player", () => {
    const list = safeAttachments([
      { url: "https://x.test/a.pdf", name: "A", kind: "file" }, { url: "javascript:alert(1)", name: "bad", kind: "file" }, { url: "/img/p.png", name: "", kind: "image" },
      { url: "https://youtu.be/dQw4w9WgXcQ", name: "V", kind: "video", embed: { kind: "embed", src: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ" } },
      { url: "https://evil.test/v", name: "E", kind: "video", embed: { kind: "embed", src: "https://evil.test/embed/x" } }, { url: "https://x.test/v", name: "N", kind: "video" },
      { url: "https://x.test/c.mp4", name: "F", kind: "video", embed: { kind: "file", src: "https://x.test/c.mp4" } },
    ]);
    expect(list.map((a) => a.name)).toEqual(["A", "", "V", "F"]);
    expect(safeAttachments(undefined)).toEqual([]);
  });
});
