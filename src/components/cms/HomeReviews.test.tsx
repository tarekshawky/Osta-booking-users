import { describe, it, expect } from "vitest";
import { renderToString } from "react-dom/server";
import { LanguageProvider } from "@/lib/language-context";
import { SiteProvider } from "@/lib/site-context";
import { DEFAULT_SITE } from "@/lib/site";
import { BlockRenderer } from "@/components/cms/BlockRenderer";
import type { CmsBlock } from "@/lib/cms";

const section = (props: Record<string, unknown>): CmsBlock => ({ id: "r", type: "homeSection", props: { kind: "reviews", reviewsBranch: "ajman", heading: { en: "What customers say", ar: "آراء العملاء" }, ...props }, hidden: false, visibility: { desktop: true, mobile: true } });
const branch = { slug: "ajman", areaSlug: "ajman", rating: { value: 5, count: 206 }, reviewsUrl: "https://example.test/reviews", businessProfileUrl: "", mapsUrl: "" };
const draw = (lang: "en" | "ar", b: CmsBlock, locations: unknown[]) => {
  const data = { services: [], posts: [], sections: [], locations } as never;
  return renderToString(<LanguageProvider initialLang={lang}><SiteProvider site={DEFAULT_SITE}><BlockRenderer blocks={[b]} data={data} /></SiteProvider></LanguageProvider>);
};

describe("Google reviews card on the homepage", () => {
  it("shows the location's current rating and count", () => {
    const html = draw("en", section({}), [branch]);
    expect(html).toContain("206");
    expect(html).toContain("5.0");
    expect(html).toContain("https://example.test/reviews");
    expect(draw("en", section({}), [{ ...branch, rating: { value: 4.8, count: 1234 } }])).toContain("1,234");
  });
  it("shows the newest reviewers' photos from Google, or their initial", () => {
    const reviewers = [{ name: "Mona", photoUrl: "https://lh3.googleusercontent.com/a/x" }, { name: "sara", photoUrl: "" }];
    const html = draw("en", section({}), [{ ...branch, reviewers }]);
    expect(html).toContain("https://lh3.googleusercontent.com/a/x");
    expect(html).toContain(">S</b>");
    expect(html).toContain("Updates automatically from Google");
    expect(draw("en", section({}), [branch])).not.toContain("Updates automatically");
  });
  it("draws nothing without numbers, or when switched off", () => {
    expect(draw("en", section({}), [])).not.toContain("What customers say");
    expect(draw("en", section({ googleFigures: "no" }), [branch])).not.toContain("206");
  });
});
