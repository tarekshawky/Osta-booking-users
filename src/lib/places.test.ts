import { describe, expect, it } from "vitest";
import { breadcrumbs, placeBookLink, placeJsonLd, type Place } from "./places";

const text = { h1En: "AC Repair in Test Area", h1Ar: "تصليح المكيفات في منطقة", answerEn: "", answerAr: "", introEn: "", introAr: "", localEn: "", localAr: "", imageAltEn: "", imageAltAr: "", seoTitleEn: "T", seoTitleAr: "ت", seoDescriptionEn: "D", seoDescriptionAr: "و" };
const place: Place = {
  path: "/locations/ajman/test-area", kind: "area", nameEn: "Test Area", nameAr: "منطقة", coverage: "active", noindex: false,
  emirate: { slug: "ajman", nameEn: "Ajman", nameAr: "عجمان", pageSlug: "ac-services-ajman" }, publishedAt: "", verifiedAt: "", parent: null, text,
  facts: [], faqs: [{ questionEn: "Do you come here?", questionAr: "", answerEn: "Yes.", answerAr: "" }], imageUrl: "", services: [], nearby: [], compounds: [], office: null,
};

describe("area page links", () => {
  it("walks from home down to the area", () => {
    expect(breadcrumbs(place).map((c) => c.href)).toEqual(["/", "/locations", "/locations/ajman", "/locations/ajman/test-area"]);
    expect(breadcrumbs({ ...place, parent: { path: "/locations/ajman/big", nameEn: "Big", nameAr: "كبيرة" } })).toHaveLength(5);
  });
  it("opens the booking form with the area written", () => expect(placeBookLink(place)).toBe("/book?emirate=Ajman&area=Test%20Area"));
});

describe("area page structured data", () => {
  const data = JSON.stringify(placeJsonLd(place, "https://example.test", "OSTA Services"));
  it("is a service reaching the area, with breadcrumbs and the visible questions", () => {
    for (const t of ['"Service"', '"BreadcrumbList"', '"FAQPage"', "Do you come here?", "Test Area, Ajman"]) expect(data).toContain(t);
  });
  it("claims no business address for the area", () => {
    for (const t of ["LocalBusiness", "PostalAddress", "GeoCoordinates"]) expect(data).not.toContain(t);
  });
  it("has no question block without questions", () => expect(JSON.stringify(placeJsonLd({ ...place, faqs: [] }, "https://example.test", "OSTA"))).not.toContain("FAQPage"));
});
