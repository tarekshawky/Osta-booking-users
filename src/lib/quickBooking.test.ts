import { describe, expect, it } from "vitest";
import { bookServiceLink, bookingLink, emirateFromPath, formProblems, linkInside, normalisePhone, uaeMobileDigits, whatsappMessage, whatsappUrl, type BookingForm } from "./quickBooking";

const form: BookingForm = { service: "AC Repair", fullName: "Test Person", phone: "050 123 4567", emirate: "Ajman", area: "Al Rashidiya", unit: "", address: "", mapUrl: "", details: "" };

describe("where Book buttons lead", () => {
  it("sends old booking and sign-up addresses to the quick form", () => {
    expect(bookingLink("/orders/new")).toBe("/book");
    expect(bookingLink("/signup")).toBe("/book");
  });
  it("sends a price-page button only when it says book", () => {
    expect(bookingLink("/pricing", "Book a Service")).toBe("/book");
    expect(bookingLink("/pricing?service=split", "احجز الآن")).toBe("/book?service=split");
    expect(bookingLink("/pricing", "Pricing")).toBe("/pricing");
    expect(bookingLink("/pricing", "Pricing and booking")).toBe("/pricing");
    expect(bookingLink("/pricing", "الأسعار والحجز")).toBe("/pricing");
    expect(bookingLink("/pricing", "Choose plan")).toBe("/pricing");
  });
  it("leaves every other link alone", () => {
    for (const url of ["/contact", "https://wa.me/971500000000", "tel:+971500000000", "/pricing-guide", ""]) expect(bookingLink(url, "Book")).toBe(url);
  });
  it("carries the chosen services", () => {
    expect(bookServiceLink([])).toBe("/book");
    expect(bookServiceLink(["a b"])).toBe("/book?service=a%20b");
    expect(bookServiceLink(["a", "b"])).toBe("/book?services=a,b");
  });
});

describe("emirateFromPath", () => {
  it("reads the emirate from a page address", () => {
    expect(emirateFromPath("/ac-services-ajman")).toBe("Ajman");
    expect(emirateFromPath("/ac-water-leakage-repair-umm-al-quwain")).toBe("Umm Al Quwain");
    expect(emirateFromPath("/ac-service-al-ain")).toBe("Al Ain");
    expect(emirateFromPath("/ac-services-al-ain")).toBe("Al Ain");
    expect(emirateFromPath("/blog/ajmanish")).toBe("");
    expect(emirateFromPath("/")).toBe("");
  });
});

describe("checks", () => {
  it("accepts the short form", () => expect(formProblems(form)).toEqual([]));
  it("names what is missing, in the order of the form", () => {
    expect(formProblems({ ...form, service: "", area: "", emirate: "", fullName: "", phone: "1" })).toEqual(["service", "location", "emirate", "fullName", "phone"]);
  });
  it("takes a map link in place of an address, from Google only", () => {
    expect(formProblems({ ...form, area: "", mapUrl: "https://maps.app.goo.gl/abc" })).toEqual([]);
    expect(formProblems({ ...form, mapUrl: "https://example.com/x" })).toEqual(["mapUrl"]);
    expect(linkInside("My home https://maps.app.goo.gl/abc")).toBe("https://maps.app.goo.gl/abc");
  });
  it("reads Arabic digits", () => expect(normalisePhone("٠٥٠١٢٣٤٥٦٧")).toBe("+971501234567"));
  it("keeps only the digits that follow +971", () => {
    for (const typed of ["501234567", "050 123 4567", "+971 50 123 4567", "00971501234567", "٠٥٠١٢٣٤٥٦٧"]) expect(uaeMobileDigits(typed), typed).toBe("501234567");
    expect(uaeMobileDigits("abc+-")).toBe("");
    expect(uaeMobileDigits("5012345678999")).toBe("501234567");
  });
});

describe("the WhatsApp message", () => {
  it("lists only what was given, with the reference first", () => {
    const text = whatsappMessage("en", { ...form, details: "Not cooling" }, { reference: "QB-2026-000001", photos: 2 });
    expect(text.split("\n")[2]).toBe("*Reference:* QB-2026-000001");
    expect(text).toContain("*Mobile / WhatsApp:* +971501234567");
    expect(text).toContain("*Problem:* Not cooling");
    expect(text).toContain("*Photos uploaded with the request:* 2");
    expect(text).not.toContain("Building");
  });
  it("links to the saved photos, ahead of the map so WhatsApp previews a photo", () => {
    const photosUrl = "https://admin.test/booking-photos/abc?k=xyz";
    const text = whatsappMessage("en", { ...form, mapUrl: "https://www.google.com/maps?q=25.4,55.5" }, { reference: "QB-2026-000001", photos: 2, photosUrl });
    expect(text).toContain(`*Photos (2):* ${photosUrl}`);
    expect(text.indexOf(photosUrl)).toBeLessThan(text.indexOf("google.com/maps"));
    expect(text).not.toContain("Photos uploaded");
    expect(whatsappMessage("en", form, { reference: "", photos: 2, photosUrl })).not.toContain(photosUrl);
  });
  it("is in Arabic for an Arabic visitor, and says to send photos when nothing was saved", () => {
    const text = whatsappMessage("ar", form, { reference: "", photos: 1 });
    expect(text).toContain("*الإمارة:* عجمان");
    expect(text).not.toContain("رقم الطلب");
    expect(text).toContain("عندي صور");
  });
  it("opens the business number", () => {
    expect(whatsappUrl("+971 56 867 6036", "hi there")).toBe("https://wa.me/971568676036?text=hi%20there");
    expect(whatsappUrl("", "x")).toBe("https://wa.me/971568676036?text=x");
  });
});
