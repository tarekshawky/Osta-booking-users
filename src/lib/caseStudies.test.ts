import { describe, expect, it } from "vitest";
import { caseSitemap, filterCases, filterOptions, listHref, listPage, periodText, pictureSet, readFilter, underSection, type CaseCard } from "./caseStudies";

const card = (slug: string, over: Partial<CaseCard> = {}): CaseCard => ({
  slug, title: { en: slug, ar: "" }, summary: { en: "Cooling work", ar: "" }, clientName: { en: "Client", ar: "" }, clientLogoUrl: "",
  industry: { en: "Retail", ar: "تجارة التجزئة" }, category: { en: "", ar: "" }, emirate: { slug: "ajman", en: "Ajman", ar: "عجمان" }, area: { en: "", ar: "" },
  services: [{ slug: "ac-repair", en: "AC repair", ar: "إصلاح المكيفات" }], image: { url: "", alt: { en: "", ar: "" }, caption: { en: "", ar: "" }, width: null, height: null },
  featured: false, periodFrom: "", periodTo: "", publishedAt: "2026-12-01T00:00:00.000Z", updatedAt: "2026-12-02T00:00:00.000Z", languages: ["en"], noindex: { en: false, ar: false }, ...over,
});

describe("case study list", () => {
  const items = [card("one"), card("two", { industry: { en: "Hospitality", ar: "" }, emirate: { slug: "dubai", en: "Dubai", ar: "دبي" }, services: [] })];
  it("filters by industry, service, location and words", () => {
    const find = (o: Record<string, string>) => filterCases(items, readFilter(o)).map((i) => i.slug);
    expect(find({ industry: "retail" })).toEqual(["one"]);
    expect(find({ service: "ac-repair" })).toEqual(["one"]);
    expect(find({ location: "dubai" })).toEqual(["two"]);
    expect(find({ q: "عجمان" })).toEqual(["one"]);
    expect(find({ q: "cooling" })).toEqual(["one", "two"]);
    expect(find({})).toEqual(["one", "two"]);
  });
  it("offers only values that exist, and keeps filters in the page links", () => {
    expect(filterOptions(items, "en").location.map((o) => o.value)).toEqual(["ajman", "dubai"]);
    expect(listHref(readFilter({ industry: "retail" }), 2)).toBe("/case-studies?industry=retail&page=2");
    expect(listHref(readFilter({ page: "abc" }), 1)).toBe("/case-studies");
  });
});

describe("case study list pages", () => {
  const many = Array.from({ length: 21 }, (_, n) => card(`c${n}`, { featured: n === 3 || n === 8 || n === 12 }));
  it("puts two featured projects on top of the first page only, never twice", () => {
    const first = listPage(many, readFilter({}));
    expect(first.featured.map((i) => i.slug)).toEqual(["c3", "c8"]);
    expect(first.shown).toHaveLength(9);
    expect(first.shown.map((i) => i.slug)).not.toContain("c3");
    expect(first.pages).toBe(3);
    expect(listPage(many, readFilter({ page: "2" })).featured).toEqual([]);
  });
  it("has no page past the last one", () => {
    expect(listPage(many, readFilter({ page: "3" })).exists).toBe(true);
    expect(listPage(many, readFilter({ page: "4" })).exists).toBe(false);
  });
});

describe("case study sitemap", () => {
  it("is empty when nothing can be indexed", () => {
    expect(caseSitemap([], "https://x.test", true)).toEqual([]);
    expect(caseSitemap([card("a", { noindex: { en: true, ar: true } })], "https://x.test", true)).toEqual([]);
  });
  it("lists Arabic only for case studies written in Arabic", () => {
    const urls = caseSitemap([card("en-only"), card("both", { languages: ["en", "ar"] })], "https://x.test", true).map((e) => e.url);
    expect(urls).toContain("https://x.test/ar/case-studies");
    expect(urls).toContain("https://x.test/case-studies/en-only");
    expect(urls).not.toContain("https://x.test/ar/case-studies/en-only");
    expect(urls).toContain("https://x.test/ar/case-studies/both");
  });
});

describe("case study page helpers", () => {
  it("keeps headings in order and serves library pictures in widths", () => {
    expect(underSection('<h2>A</h2><h3 style="x">B</h3><hr>')).toBe('<h3>A</h3><h4 style="x">B</h4><hr>');
    expect(pictureSet("https://a.test/api/media/abc").srcSet).toContain("?w=1600 1600w");
    expect(pictureSet("https://other.test/p.jpg")).toEqual({ src: "https://other.test/p.jpg" });
  });
  it("writes the project period", () => {
    expect(periodText("2026-03", "2026-05", "en")).toBe("March 2026 – May 2026");
    expect(periodText("2026-03", "", "en")).toBe("March 2026");
    expect(periodText("", "", "ar")).toBe("");
  });
});
