// The live estimate on the booking page. Every figure comes from the admin's price list (by emirate, with its quantity discounts,
// minimum order and surcharges); a service without a listed price is shown as "price after inspection", never guessed.
import type { PricingConfig } from "./api";
import { priceQuote } from "./priceQuote";
import { surchargeFor } from "./pricingRules";

export type AcType = "split" | "duct" | "central";
export type PropertyType = "studio" | "apartment" | "villa" | "company";
export type TileKey = "repair" | "maintenance" | "cleaning" | "installation" | "duct" | "electrical" | "plumbing" | "painting" | "handyman" | "home" | "other";

type Named = { en: string; ar: string };

// `service` is the wording the booking request carries (the same words the admin already knows).
export const TILES: { key: TileKey; en: string; ar: string; service: string; slugs?: Partial<Record<AcType, string>> | string }[] = [
  { key: "repair", en: "AC repair", ar: "تصليح مكيفات", service: "AC Repair", slugs: { split: "split-ac-repair", duct: "duct-ac-repair", central: "central-ac-repair" } },
  { key: "maintenance", en: "AC servicing", ar: "صيانة مكيفات", service: "AC Maintenance", slugs: "ac-preventive-maintenance" },
  { key: "cleaning", en: "AC cleaning", ar: "تنظيف مكيفات", service: "AC Cleaning", slugs: { split: "ac-cleaning", central: "central-ac-cleaning" } },
  { key: "installation", en: "AC installation", ar: "تركيب مكيفات", service: "AC Installation", slugs: { split: "split-ac-installation", duct: "duct-ac-installation", central: "central-ac-installation" } },
  { key: "duct", en: "Duct cleaning", ar: "تنظيف الدكت", service: "Duct Cleaning", slugs: "duct-cleaning" },
  { key: "electrical", en: "Electrical", ar: "كهرباء", service: "Electrical" },
  { key: "plumbing", en: "Plumbing", ar: "سباكة", service: "Plumbing" },
  { key: "painting", en: "Painting", ar: "دهان", service: "Painting" },
  { key: "handyman", en: "General maintenance", ar: "صيانة عامة", service: "Handyman" },
  { key: "home", en: "Home cleaning", ar: "تنظيف منازل", service: "Home Cleaning" },
  { key: "other", en: "Other service", ar: "خدمة أخرى", service: "Other" },
];

export const AC_TYPES: { key: AcType; en: string; ar: string }[] = [
  { key: "split", en: "Split", ar: "سبليت" },
  { key: "duct", en: "Ducted", ar: "دكت" },
  { key: "central", en: "Central", ar: "مركزي" },
];

export const PRICED_SLUGS = [...new Set(TILES.flatMap((t) => (!t.slugs ? [] : typeof t.slugs === "string" ? [t.slugs] : Object.values(t.slugs))))];

export type PriceRow = PricingConfig["services"][number];
export type PriceData = {
  regions: { id: string; nameEn: string }[];
  services: PriceRow[];
  rules: PricingConfig["rules"] | null;
  tax: PricingConfig["tax"];
};

// Only the rows the page can show are sent to the browser: the whole price list is hundreds of services.
export function pickPrices(config: PricingConfig, extraSlugs: string[] = []): PriceData {
  const wanted = new Set([...PRICED_SLUGS, ...extraSlugs]);
  return {
    regions: config.regions.map((r) => ({ id: r.id, nameEn: r.nameEn })),
    services: config.services.filter((s) => wanted.has(s.slug)).map((s) => ({ ...s, descriptionEn: null, descriptionAr: null, addOns: [] })),
    rules: config.rules ?? null,
    tax: config.tax,
  };
}

const priceIn = (row: PriceRow | undefined, regionId: string | undefined): number | null =>
  !row || row.priceMode === "INSPECTION" || row.options?.length ? null : row.prices.find((p) => p.regionId === regionId)?.unitPriceFils ?? null;

const regionId = (data: PriceData, emirate: string) => data.regions.find((r) => r.nameEn === emirate)?.id;

// The lowest and highest listed price of one unit across the emirates, for the text below the form.
export function priceRange(data: PriceData | null, slug: string): { min: number; max: number } | null {
  const all = data?.services.find((s) => s.slug === slug)?.prices.map((p) => p.unitPriceFils) ?? [];
  return all.length ? { min: Math.min(...all), max: Math.max(...all) } : null;
}

export type Choice = {
  emirate: string;
  property: PropertyType;
  tiles: TileKey[];
  acType: AcType;
  units: number; // air conditioners
  rooms: number; // apartment or company
  bedrooms: number;
  majlis: number;
  living: number;
  maid: boolean;
  emergency: boolean;
  when: string; // "YYYY-MM-DDTHH:mm", UAE time, or empty
  extra?: { slug: string } | null; // a service chosen on another page
};

export type Line = {
  key: string;
  name: Named;
  quantity: number;
  unitFils: number | null; // null = priced after inspection
  discountPercent: number;
  subtotalFils: number;
  discountFils: number;
  netFils: number;
};

export type Estimate = {
  lines: Line[];
  grossFils: number;
  discountFils: number;
  netFils: number;
  topUpFils: number;
  surchargeFils: number;
  surchargePercent: number;
  surchargeKind: "OFF_HOURS" | "HOLIDAY" | null;
  vatFils: number;
  totalFils: number;
  unpriced: number;
};

// Duct cleaning is priced per room.
export function ductRooms(c: Choice): number {
  const maid = c.maid && (c.property === "apartment" || c.property === "villa") ? 1 : 0;
  if (c.property === "villa") return c.bedrooms + c.majlis + c.living + maid;
  return c.rooms + maid;
}

export function estimate(data: PriceData | null, c: Choice, now: string): Estimate {
  const region = data ? regionId(data, c.emirate) : undefined;
  const lines: Line[] = [];

  const add = (key: string, name: Named, slug: string | undefined, quantity: number) => {
    const row = data?.services.find((s) => s.slug === slug);
    const unit = priceIn(row, region);
    if (!data || !row || unit === null || quantity < Math.max(1, row.minQuantity)) {
      lines.push({ key, name, quantity, unitFils: null, discountPercent: 0, subtotalFils: 0, discountFils: 0, netFils: 0 });
      return;
    }
    const tiers = row.tiers.map((t) => ({ ...t, startsAt: t.startsAt ? new Date(t.startsAt) : null, endsAt: t.endsAt ? new Date(t.endsAt) : null }));
    const q = priceQuote({ unitPriceFils: unit, quantity, minQuantity: row.minQuantity, tiers, bookingFeeFils: 0, vat: { ratePercent: 0, pricesIncludeVat: true } });
    lines.push({ key, name, quantity, unitFils: unit, discountPercent: q.discountPercent, subtotalFils: q.subtotalFils, discountFils: q.discountFils, netFils: q.serviceNetFils });
  };

  for (const t of TILES) {
    if (!c.tiles.includes(t.key)) continue;
    const slug = typeof t.slugs === "string" ? t.slugs : t.slugs?.[c.acType];
    const usesType = !!t.slugs && typeof t.slugs !== "string";
    const type = AC_TYPES.find((a) => a.key === c.acType)!;
    const name = usesType ? { en: `${t.en} (${type.en})`, ar: `${t.ar} (${type.ar})` } : { en: t.en, ar: t.ar };
    add(t.key, name, slug, t.key === "duct" ? ductRooms(c) : t.slugs ? c.units : 1);
  }
  if (c.extra) {
    const row = data?.services.find((s) => s.slug === c.extra!.slug);
    if (row) add(`extra:${row.slug}`, { en: row.nameEn, ar: row.nameAr || row.nameEn }, row.slug, Math.max(1, row.minQuantity));
  }

  const grossFils = lines.reduce((s, l) => s + l.subtotalFils, 0);
  const discountFils = lines.reduce((s, l) => s + l.discountFils, 0);
  const netFils = grossFils - discountFils;
  const minimum = data?.rules?.minimumOrderFils ?? 0;
  const topUpFils = netFils > 0 ? Math.max(0, minimum - netFils) : 0;
  const extraCharge = data?.rules && netFils > 0 ? surchargeFor(data.rules, c.emergency ? "EMERGENCY" : "STANDARD", c.when || now) : null;
  const surchargePercent = extraCharge?.percent ?? 0;
  const surchargeFils = Math.floor(((netFils + topUpFils) * surchargePercent + 50) / 100);
  const before = netFils + topUpFils + surchargeFils;
  const rate = data?.tax.vatRatePercent ?? 0;
  const included = data?.tax.pricesIncludeVat ?? true;
  const vatFils = included ? Math.round((before * rate) / (100 + rate)) : Math.round((before * rate) / 100);

  return {
    lines, grossFils, discountFils, netFils, topUpFils, surchargeFils, surchargePercent, surchargeKind: extraCharge?.kind ?? null,
    vatFils, totalFils: included ? before : before + vatFils, unpriced: lines.filter((l) => l.unitFils === null).length,
  };
}

// Which annual package suits the home, by the limits written on the packages (cheapest first). Companies get a contract instead.
export function suggestPackage<P extends { maxAcUnits: number | null; price: number | null }>(packages: P[], c: Choice): P | null {
  if (c.property === "company" || !c.tiles.includes("cleaning")) return null;
  const sorted = [...packages].filter((p) => p.price !== null && p.maxAcUnits !== null).sort((a, b) => a.price! - b.price!);
  if (sorted.length < 4) return sorted.find((p) => c.units <= p.maxAcUnits!) ?? null;
  const [essential, silver, gold, platinum] = sorted;
  const fits = (p: P) => c.units <= p.maxAcUnits!;
  if (c.property === "villa") return fits(gold) && c.bedrooms <= 6 ? gold : fits(platinum) ? platinum : null;
  if (fits(essential)) return essential;
  return c.property === "apartment" && fits(silver) && c.rooms <= 2 ? silver : null;
}
