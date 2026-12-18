import { describe, expect, it } from "vitest";
import { areaFromSlug, bookPlacePath, cleanBookPath, emirateFromSlug, isSlug, slugify } from "./bookPlace";

describe("readable booking addresses", () => {
  it("write an emirate and an area as lowercase words", () => {
    expect(bookPlacePath("Sharjah", "Mleiha")).toBe("/book/sharjah/mleiha");
    expect(bookPlacePath("Umm Al Quwain", "Umm Al Quwain Marina")).toBe("/book/umm-al-quwain/umm-al-quwain-marina");
    expect(bookPlacePath("Abu Dhabi")).toBe("/book/abu-dhabi");
    expect(slugify("Dubai Silicon Oasis (DSO)")).toBe("dubai-silicon-oasis-dso");
    expect(slugify("Jumeirah Village Circle & Park")).toBe("jumeirah-village-circle-and-park");
  });

  it("read back into the names the form uses", () => {
    expect(emirateFromSlug("ras-al-khaimah")).toBe("Ras Al Khaimah");
    expect(emirateFromSlug("paris")).toBe("");
    expect(areaFromSlug("mleiha")).toBe("Mleiha");
    expect(areaFromSlug("al-nahda-2")).toBe("Al Nahda 2");
    expect(areaFromSlug("jvc", ["JVC", "Mleiha"])).toBe("JVC");
  });

  it("keep the old address when a clean one is not possible", () => {
    expect(bookPlacePath("Paris", "Marais")).toBe("/book?emirate=Paris&area=Marais");
    expect(bookPlacePath("Sharjah", "مليحة")).toBe("/book?emirate=Sharjah&area=%D9%85%D9%84%D9%8A%D8%AD%D8%A9");
    expect(bookPlacePath("Sharjah", "x".repeat(70))).toContain("/book?emirate=Sharjah");
  });

  it("only accept plain slugs", () => {
    expect(isSlug("al-zorah")).toBe(true);
    expect(["Al-Zorah", "al_zorah", "-x", "x-", "a--b", "", "x".repeat(61)].some(isSlug)).toBe(false);
  });
});

describe("old booking addresses", () => {
  it("move to the readable address when nothing is lost", () => {
    expect(cleanBookPath("Sharjah", "Mleiha")).toBe("/book/sharjah/mleiha");
    expect(cleanBookPath("Ajman", "Al Zorah")).toBe("/book/ajman/al-zorah");
    expect(cleanBookPath("Dubai", "")).toBe("/book/dubai");
    expect(cleanBookPath("Dubai", undefined)).toBe("/book/dubai");
    expect(cleanBookPath("Dubai", "JVC", ["JVC"])).toBe("/book/dubai/jvc");
  });

  it("stay as they are when the area would read differently or the emirate is unknown", () => {
    expect(cleanBookPath("Dubai", "JVC")).toBeNull(); // would come back as "Jvc"
    expect(cleanBookPath("Dubai", "Al Barsha 1 / South")).toBeNull();
    expect(cleanBookPath("Sharjah", "مليحة")).toBeNull();
    expect(cleanBookPath("Paris", "Marais")).toBeNull();
    expect(cleanBookPath(undefined, "Mleiha")).toBeNull();
  });
});
