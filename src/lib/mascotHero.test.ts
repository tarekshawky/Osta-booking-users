import { describe, expect, it } from "vitest";
import type { MaintenancePackage, ServiceSummary } from "./api";
import type { PublicBranch } from "./locations";
import { bookingHref, headingLines, pickPlan, pickReviews, pickService, planSentence, whatsappHref } from "./mascotHero";

const pkg = (o: Partial<MaintenancePackage>) => ({ id: "g", nameEn: "Gold Package", nameAr: "الباقة الذهبية", descriptionEn: "", descriptionAr: "", suitableEn: "up to 5 AC units", suitableAr: "", price: 1499, maxAcUnits: 6, badgeEn: "", badgeAr: "", highlighted: false, lines: Array.from({ length: 11 }, (_, i) => ({ serviceId: `s${i}`, quantityEn: "", quantityAr: "" })), ...o }) as MaintenancePackage;
const svc = (slug: string, priceFrom: number | null) => ({ slug, nameEn: slug, nameAr: slug, shortDescriptionEn: "", shortDescriptionAr: "", iconName: null, coverImageUrl: null, priceFrom, priceNote: null }) as ServiceSummary;
const branch = (areaSlug: string, rating: { value: number; count: number } | null) => ({ areaSlug, rating, reviewsUrl: "", businessProfileUrl: "", mapsUrl: "https://maps.google.com/x" }) as unknown as PublicBranch;

describe("plan block", () => {
  it("takes the recommended package, or the named one, and never swaps in another", () => {
    const all = [pkg({ id: "s", nameEn: "Silver Package" }), pkg({ highlighted: true })];
    expect(pickPlan(all, "")?.id).toBe("g");
    expect(pickPlan(all, " silver package ")?.id).toBe("s");
    expect(pickPlan(all, "Diamond")).toBeNull();
    expect(pickPlan([pkg({})], "")).toBeNull();
  });
  it("writes the numbers from the package, not from its free description", () => {
    expect(planSentence(pkg({}), "en", "24/7 emergency call reception")).toBe("Up to 6 AC units, 11 services, and 24/7 emergency call reception. AED 1,499 per year.");
    expect(planSentence(pkg({}), "en", "")).toBe("Up to 6 AC units, 11 services. AED 1,499 per year.");
    expect(planSentence(pkg({}), "ar", "")).toContain("1,499 درهم");
    expect(planSentence(pkg({ price: null, priceTextEn: "Custom quotation", maxAcUnits: null, lines: [] }), "en", "")).toBe("Custom quotation.");
  });
});

describe("service card and reviews", () => {
  it("shows a card only for a service that has a price", () => {
    const all = [svc("duct", null), svc("ac-cleaning-uae", 99)];
    expect(pickService(all, "")?.slug).toBe("ac-cleaning-uae");
    expect(pickService(all, "/services/ac-cleaning-uae")?.priceFrom).toBe(99);
    expect(pickService(all, "duct")).toBeNull();
    expect(pickService(all, "missing")).toBeNull();
  });
  it("shows the review count of the chosen location only when it has one", () => {
    expect(pickReviews([branch("ajman", { value: 5, count: 206 })], "Ajman")).toEqual({ count: 206, value: 5, url: "https://maps.google.com/x" });
    expect(pickReviews([branch("ajman", null)], "ajman")).toBeNull();
    expect(pickReviews([branch("dubai", { value: 5, count: 4 })], "ajman")).toBeNull();
  });
});

describe("text and links", () => {
  it("breaks the heading at new lines", () => expect(headingLines("Expert AC repair\n& home care\n")).toEqual(["Expert AC repair", "& home care"]));
  it("sends every Book button to the price calculator and builds the WhatsApp link from the site number", () => {
    expect([bookingHref("/orders/new"), bookingHref("/pricing")]).toEqual(["/pricing", "/pricing"]);
    expect(whatsappHref("+971 56 867 6036", "Hi")).toBe("https://wa.me/971568676036?text=Hi");
    expect(whatsappHref("", "Hi")).toBe("");
  });
});
