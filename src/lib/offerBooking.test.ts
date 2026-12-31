import { describe, expect, it } from "vitest";
import { isOfferSlug, offerDate, offerWhatsappMessage } from "./offerBooking";

describe("offer booking page", () => {
  it("accepts only plain page addresses", () => {
    expect(isOfferSlug("referral-10-acs")).toBe(true);
    for (const bad of ["", "../x", "a/b", "A", "a--b", "-a", "a".repeat(61)]) expect(isOfferSlug(bad)).toBe(false);
  });
  it("writes the offer code into the WhatsApp message", () => {
    const offer = { code: "REF10", nameEn: "Referral offer", nameAr: "عرض الإحالة" };
    expect(offerWhatsappMessage(offer, "en")).toContain("REF10");
    expect(offerWhatsappMessage(offer, "ar", "ORD-2027-000001")).toContain("ORD-2027-000001");
  });
  it("writes the end date in the page's language", () => {
    expect(offerDate("2027-03-31", "en")).toBe("31 March 2027");
    expect(offerDate("2027-03-31", "ar")).toContain("2027");
  });
});
