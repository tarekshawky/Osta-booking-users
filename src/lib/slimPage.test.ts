import { describe, expect, it } from "vitest";
import { oneLanguage, slimBlockData } from "./slimPage";
import type { BlockData } from "./cms-data";
import type { CmsBlock } from "./cms";

const block = (type: string, props: Record<string, unknown> = {}, hidden = false) => ({ id: type, type, props, hidden }) as unknown as CmsBlock;
const post = (n: number) => ({ slug: `p${n}`, titleEn: "Title", titleAr: "عنوان", excerptEn: "Summary", excerptAr: "ملخص" });
const data = {
  services: [{ slug: "ac", nameEn: "AC", nameAr: "مكيف" }],
  posts: [1, 2, 3, 4, 5].map(post),
  locations: [{ areaSlug: "ajman", nameEn: "Ajman", nameAr: "عجمان", faqs: [{}], coverage: [{}], categories: [{}], images: ["a"], embedUrl: "https://x" }],
  maintenance: { "": { packages: [{ nameEn: "Gold", nameAr: "ذهبية" }], services: [], settings: {}, comparison: [{}], terms: { en: ["a"], ar: ["ب"] }, builder: {} } },
  places: [{ nameEn: "Mleiha", nameAr: "مليحة", services: [{ slug: "ac", nameEn: "AC", nameAr: "مكيف" }], office: null }],
} as unknown as BlockData;

describe("oneLanguage", () => {
  const value = { nameEn: "AC", nameAr: "مكيف", onlyAr: "عربي", noteEn: "", noteAr: "ملاحظة", heading: { en: "Hi", ar: "أهلاً" }, list: [{ en: "", ar: "وحدها" }] };
  it("empties the Arabic on an English page only where English is written", () => {
    expect(oneLanguage(value, "en")).toEqual({ nameEn: "AC", nameAr: "", onlyAr: "عربي", noteEn: "", noteAr: "ملاحظة", heading: { en: "Hi", ar: "" }, list: [{ en: "", ar: "وحدها" }] });
  });
  it("leaves an Arabic page as it is", () => expect(oneLanguage(value, "ar")).toBe(value));
});

describe("slimBlockData", () => {
  it("keeps what the home design shows and drops the rest", () => {
    const out = slimBlockData([block("homeSection", { kind: "guides", count: 3 }), block("blogPreview", {}, true)], data, "en");
    expect(out.posts.map((p) => [p.slug, p.titleEn, p.titleAr, p.excerptEn])).toEqual([["p1", "Title", "", ""], ["p2", "Title", "", ""], ["p3", "Title", "", ""]]);
    expect(out.locations[0]).toMatchObject({ areaSlug: "ajman", faqs: [], coverage: [], categories: [], images: [], embedUrl: "" });
    expect(out.maintenance[""]).toMatchObject({ comparison: [], terms: { en: [], ar: [] }, settings: null, builder: null });
    expect(out.maintenance[""]?.packages).toEqual([{ nameEn: "Gold", nameAr: "" }]);
    // the area finder still finds an area typed in Arabic
    expect(out.places[0]).toMatchObject({ nameAr: "مليحة", services: [{ nameAr: "" }] });
  });
  it("keeps everything a page's own blocks need", () => {
    const out = slimBlockData([block("blogPreview"), block("locations"), block("maintenancePackages")], data, "ar");
    expect(out.posts).toEqual(data.posts);
    expect(out.locations).toEqual(data.locations);
    expect(out.maintenance).toEqual(data.maintenance);
  });
});
