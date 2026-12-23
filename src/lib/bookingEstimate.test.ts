import { describe, expect, it } from "vitest";
import { ductRooms, estimate, pickPrices, suggestPackage, type Choice, type PriceData, type PriceRow } from "./bookingEstimate";
import type { PricingConfig } from "./api";

const row = (slug: string, fils: number, extra: Partial<PriceRow> = {}): PriceRow => ({
  id: slug, slug, nameEn: slug, nameAr: slug, descriptionEn: null, descriptionAr: null, imageUrl: null, pricingUnit: "AC_UNIT",
  minQuantity: 1, pricesIncludeVat: null, prices: [{ regionId: "aj", unitPriceFils: fils }], tiers: [], addOns: [], ...extra,
});
const data: PriceData = {
  regions: [{ id: "aj", nameEn: "Ajman" }],
  services: [
    row("ac-cleaning", 10000, { tiers: [{ minQty: 10, maxQty: 10, percent: 45, startsAt: null, endsAt: null }] }),
    row("duct-cleaning", 18000),
    row("ac-preventive-maintenance", 5000),
  ],
  rules: { minimumOrderFils: 10000, offHoursPercent: 50, holidayPercent: 25, normalStart: "08:00", normalEnd: "18:00", holidays: ["2027-01-01"] },
  tax: { vatRatePercent: 0, pricesIncludeVat: true },
};
const base: Choice = { emirate: "Ajman", property: "villa", tiles: ["cleaning"], acType: "split", units: 10, rooms: 2, bedrooms: 4, majlis: 1, living: 1, maid: true, emergency: false, when: "2026-12-23T10:00", extra: null };
const NOW = "2026-12-23T10:00";

describe("booking estimate", () => {
  it("uses the emirate's price and the quantity discount", () => {
    const e = estimate(data, base, NOW);
    expect(e).toMatchObject({ grossFils: 100000, discountFils: 45000, totalFils: 55000, unpriced: 0 });
  });

  it("counts a villa's rooms for duct cleaning, with the maid's room", () => {
    expect(ductRooms(base)).toBe(7);
    expect(ductRooms({ ...base, property: "apartment" })).toBe(3);
    expect(ductRooms({ ...base, property: "company" })).toBe(2);
    expect(estimate(data, { ...base, tiles: ["duct"] }, NOW).totalFils).toBe(7 * 18000);
  });

  it("never guesses a price", () => {
    for (const c of [{ tiles: ["electrical"] as const }, { acType: "duct" as const }, { emirate: "Dubai" }]) {
      const e = estimate(data, { ...base, ...c } as Choice, NOW);
      expect(e).toMatchObject({ totalFils: 0, unpriced: 1 });
    }
    expect(estimate(null, base, NOW)).toMatchObject({ totalFils: 0, unpriced: 1 });
  });

  it("tops a small order up to the minimum, once for the whole order", () => {
    expect(estimate(data, { ...base, tiles: ["maintenance"], units: 1 }, NOW)).toMatchObject({ netFils: 5000, topUpFils: 5000, totalFils: 10000 });
  });

  it("adds the emergency surcharge only outside normal hours, and the holiday one on a listed day", () => {
    expect(estimate(data, { ...base, emergency: true }, NOW).surchargeFils).toBe(0);
    expect(estimate(data, { ...base, emergency: true, when: "2026-12-23T22:00" }, NOW)).toMatchObject({ surchargePercent: 50, totalFils: 82500 });
    expect(estimate(data, { ...base, emergency: true, when: "" }, "2026-12-23T22:00").surchargePercent).toBe(50);
    expect(estimate(data, { ...base, when: "2027-01-01T10:00" }, NOW)).toMatchObject({ surchargePercent: 25, surchargeKind: "HOLIDAY" });
  });

  it("sends the browser only the services the page shows", () => {
    const config = { regions: [{ id: "aj", slug: "ajman", nameEn: "Ajman", nameAr: "عجمان" }], services: [row("ac-cleaning", 1), row("villa-painting", 1), row("shower-installation", 1)], tax: data.tax, bookingTypes: [], visitFeePolicy: null } as PricingConfig;
    expect(pickPrices(config, ["shower-installation"]).services.map((s) => s.slug)).toEqual(["ac-cleaning", "shower-installation"]);
  });

  it("suggests the package whose limits fit the home", () => {
    const packs = [749, 1249, 1749, 2299].map((price, i) => ({ price, maxAcUnits: [2, 4, 6, 10][i] }));
    expect(suggestPackage(packs, { ...base, units: 6 })?.price).toBe(1749);
    expect(suggestPackage(packs, base)?.price).toBe(2299);
    expect(suggestPackage(packs, { ...base, units: 11 })).toBeNull();
    expect(suggestPackage(packs, { ...base, property: "apartment", units: 4 })?.price).toBe(1249);
    expect(suggestPackage(packs, { ...base, property: "studio", units: 2 })?.price).toBe(749);
    expect(suggestPackage(packs, { ...base, property: "company" })).toBeNull();
  });
});
