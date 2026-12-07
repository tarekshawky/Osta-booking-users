import { describe, expect, it } from "vitest";
import { groupByEmirate } from "./areaFinder";
import { hasAreaPage, withOtherAreas } from "./otherAreas";
import type { PlaceRow } from "./places";

const ajman = { slug: "ajman", nameEn: "Ajman", nameAr: "عجمان", pageSlug: "ac-services-ajman" };
const row = (slug: string, nameEn: string, extra: Partial<PlaceRow> = {}): PlaceRow => ({ path: `/locations/ajman/${slug}`, kind: "area", nameEn, nameAr: nameEn, coverage: "active", noindex: false, emirate: ajman, publishedAt: "2026-12-01", ...extra });

describe("areas without a page", () => {
  it("are listed after the published ones and open the booking form with the area filled in", () => {
    const all = withOtherAreas([row("azha", "AZHA")]);
    expect(all[0].path).toBe("/locations/ajman/azha");
    const jarf = all.find((p) => p.nameEn === "Al Jarf")!;
    expect(jarf.path).toBe("/book?emirate=Ajman&area=Al%20Jarf");
    expect(hasAreaPage(jarf)).toBe(false);
    expect(groupByEmirate(all).map((e) => e.slug).sort()).toEqual(["ajman", "al-ain", "sharjah", "umm-al-quwain"]);
  });

  it("are replaced by the page once the area is published, under the same address or the same name", () => {
    const all = withOtherAreas([row("al-zorah", "Al Zorah"), row("jurf", "Al Jarf")]);
    expect(all.filter((p) => p.nameEn === "Al Zorah")).toHaveLength(1);
    expect(all.filter((p) => p.nameEn === "Al Jarf")).toHaveLength(1);
    expect(all.filter((p) => p.nameEn === "Al Jarf")[0].path).toBe("/locations/ajman/jurf");
  });

  it("never repeat, also when the list is passed through twice, and hidden pages stay hidden", () => {
    const once = withOtherAreas([row("secret", "Secret", { noindex: true })]);
    expect(once.some((p) => p.nameEn === "Secret")).toBe(false);
    expect(withOtherAreas(once)).toHaveLength(once.length);
    expect(new Set(once.map((p) => p.path)).size).toBe(once.length);
  });
});
