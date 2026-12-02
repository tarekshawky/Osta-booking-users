import { describe, it, expect } from "vitest";
import { groupByEmirate, searchPlaces } from "./areaFinder";
import type { PlaceRow } from "./places";

const em = (slug: string, nameEn: string, nameAr: string) => ({ slug, nameEn, nameAr, pageSlug: null });
const row = (path: string, nameEn: string, nameAr: string, e: ReturnType<typeof em>, coverage: PlaceRow["coverage"] = "active"): PlaceRow =>
  ({ path, kind: "area", nameEn, nameAr, coverage, noindex: false, emirate: e, publishedAt: "" });
const ajman = em("ajman", "Ajman", "عجمان");
const sharjah = em("sharjah", "Sharjah", "الشارقة");
const rows = [
  row("/locations/ajman/al-yasmeen/", "Al Yasmeen", "الياسمين", ajman),
  row("/locations/ajman/al-helio/", "Al Helio", "الحليو", ajman, "limited"),
  row("/locations/sharjah/ajmal-makan/", "Ajmal Makan", "أجمل مكان", sharjah, "soon"),
];

describe("groupByEmirate", () => {
  it("lists each emirate once, with its areas and their count, in the admin's order", () => {
    const g = groupByEmirate(rows);
    expect(g.map((e) => [e.slug, e.places.length])).toEqual([["ajman", 2], ["sharjah", 1]]);
  });
  it("keeps the exact configured page address and drops anything without a real one", () => {
    const g = groupByEmirate([...rows, row("", "No page", "", ajman), row("https://evil.example/x", "Away", "", ajman), row("//evil.example", "Away2", "", ajman)]);
    expect(g[0].places.map((p) => p.path)).toEqual(["/locations/ajman/al-yasmeen/", "/locations/ajman/al-helio/"]);
  });
  it("is empty when there are no areas", () => expect(groupByEmirate([])).toEqual([]));
});

describe("searchPlaces", () => {
  it("finds an area by part of its name in either language, names that start with it first", () => {
    expect(searchPlaces(rows, "yas").map((r) => r.nameEn)).toEqual(["Al Yasmeen"]);
    expect(searchPlaces(rows, "الحل").map((r) => r.nameEn)).toEqual(["Al Helio"]);
    expect(searchPlaces(rows, "aj").map((r) => r.nameEn)).toEqual(["Ajmal Makan", "Al Yasmeen", "Al Helio"]);
  });
  it("ignores Arabic spelling variants", () => expect(searchPlaces(rows, "اجمل").map((r) => r.nameEn)).toEqual(["Ajmal Makan"]));
  it("finds all areas of an emirate by its name, and nothing for empty or unknown text", () => {
    expect(searchPlaces(rows, "sharjah").map((r) => r.nameEn)).toEqual(["Ajmal Makan"]);
    expect(searchPlaces(rows, "  ")).toEqual([]);
    expect(searchPlaces(rows, "zzz")).toEqual([]);
  });
});
