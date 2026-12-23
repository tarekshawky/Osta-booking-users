import { describe, expect, it } from "vitest";
import { CONTRACTS, contractDescription, contractFaq, contractFor } from "./contractPages";
import { asHome, initialForm, withServices, type Catalog } from "./amcCalc";

const CODES = ["SPLIT_AC", "PLUMBING", "ELECTRICAL", "HANDYMAN", "WATER_TANK", "DUCT_OPENING"];
const catalog = { services: CODES.map((code) => ({ code, frequencyRule: "VISITS", visitOptions: [1, 2, 4] })) } as unknown as Catalog;
const packages = [
  { nameEn: "Gold Package", nameAr: "الذهبية", price: 1749, maxAcUnits: 6 },
  { nameEn: "Essential Package", nameAr: "الأساسية", price: 749, maxAcUnits: 2 },
];

describe("maintenance contract pages", () => {
  it("covers the 18 pages, each with four inclusions and known services", () => {
    expect(Object.keys(CONTRACTS)).toHaveLength(18);
    for (const c of Object.values(CONTRACTS)) {
      expect(c.includes.en).toHaveLength(4);
      expect(c.includes.ar).toHaveLength(4);
      expect(c.services.every((s) => CODES.includes(s))).toBe(true);
      expect(c.services.length > 0).toBe(!c.noCalculator);
    }
    expect(contractFor("about-us")).toBeNull();
    expect(contractFor("toString")).toBeNull();
  });

  it("takes package prices in the answers from the live list", () => {
    const faq = contractFaq(CONTRACTS["apartment-maintenance-contract"], packages, "en");
    expect(faq[0].a).toContain("Essential Package is AED 749 per year");
    expect(contractFaq(CONTRACTS["apartment-maintenance-contract"], [], "en")).toHaveLength(2);
  });

  it("uses its own description until one is written in the admin", () => {
    const c = CONTRACTS["ac-cleaning-contract"];
    expect(contractDescription(c, "Book AC Cleaning Contract with OSTA Services across the UAE. Clear pricing and certified technicians.", "en")).toContain("recurring cleaning");
    expect(contractDescription(c, "احجز عقد تنظيف المكيفات مع خدمات آسطا في جميع أنحاء الإمارات. أسعار واضحة وفنيون معتمدون.", "ar")).toContain("تنظيف دوري");
    expect(contractDescription(c, "Our own words.", "en")).toBe("Our own words.");
  });

  it("starts the calculator with the page's services, and fills the company fields for a home", () => {
    expect(withServices(initialForm().branches[0], catalog, ["PLUMBING", "GONE"]).lines.map((l) => l.code)).toEqual(["PLUMBING"]);
    const form = initialForm();
    form.company.legalName = "Sara";
    const home = asHome(form);
    expect(home.company).toMatchObject({ contactName: "Sara", companyType: "Other" });
    expect(home.branches[0].type).toBe("Residential Accommodation");
  });
});
