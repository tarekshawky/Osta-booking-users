import { describe, expect, it } from "vitest";
import { uaeMobileDigits } from "./quickBooking";
import { isOfferSlug, isUaeMobile, offerDate, offerWhatsappMessage, withUaeCode, type OfferField } from "./offerBooking";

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
  it("keeps only the digits of a UAE mobile and sends it with +971", () => {
    for (const typed of ["0501234567", "+971 50 123 4567", "00971501234567", "٠٥٠١٢٣٤٥٦٧", "50abc1234567"]) expect(uaeMobileDigits(typed)).toBe("501234567");
    expect(uaeMobileDigits("Ahmed")).toBe("");
    expect(isUaeMobile("501234567")).toBe(true);
    for (const bad of ["", "50123456", "421234567", "1012345678"]) expect(isUaeMobile(bad)).toBe(false);
    const fields = [{ key: "mobile", type: "tel" }, { key: "name", type: "text" }] as OfferField[];
    expect(withUaeCode(fields, { mobile: "501234567", name: "Ali" })).toEqual({ mobile: "+971501234567", name: "Ali" });
    expect(withUaeCode(fields, { mobile: "", name: "Ali" })).toEqual({ mobile: "", name: "Ali" });
  });
  it("writes the end date in the page's language", () => {
    expect(offerDate("2027-03-31", "en")).toBe("31 March 2027");
    expect(offerDate("2027-03-31", "ar")).toContain("2027");
  });
});
