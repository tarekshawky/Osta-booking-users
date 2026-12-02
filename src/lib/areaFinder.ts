// Logic of the homepage "Find our services in your area" block. The areas come from Website → Location Manager (the published ones
// only, through the admin's list); nothing here names an area, an emirate or an address.
import type { PlaceRow } from "@/lib/places";

export type FinderEmirate = { slug: string; nameEn: string; nameAr: string; places: PlaceRow[] };

// A row is used only if it has a real address on this website: the page address configured in Location Manager, never one made up here.
const usable = (r: PlaceRow) => typeof r.path === "string" && r.path.startsWith("/") && !r.path.startsWith("//") && !!(r.nameEn || r.nameAr);

// The emirates that have at least one area, in the order the admin lists them, each with its areas.
export function groupByEmirate(rows: PlaceRow[]): FinderEmirate[] {
  const out: FinderEmirate[] = [];
  for (const r of rows.filter(usable)) {
    let e = out.find((x) => x.slug === r.emirate.slug);
    if (!e) { e = { slug: r.emirate.slug, nameEn: r.emirate.nameEn, nameAr: r.emirate.nameAr, places: [] }; out.push(e); }
    e.places.push(r);
  }
  return out;
}

// Lower case, no accents or Arabic marks, one kind of alef and ya, so "الشارقه" finds "الشارقة".
const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[ً-ٰٟ̀-ͯ]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/\s+/g, " ").trim();

// Areas whose name (or emirate's name) contains what was typed, names that start with it first. Empty text finds nothing.
export function searchPlaces(rows: PlaceRow[], query: string, limit = 8): PlaceRow[] {
  const q = norm(query);
  if (!q) return [];
  const scored = rows.filter(usable).flatMap((r) => {
    const names = [norm(r.nameEn), norm(r.nameAr)];
    if (names.some((n) => n.startsWith(q))) return [{ r, s: 0 }];
    if (names.some((n) => n.includes(q))) return [{ r, s: 1 }];
    if ([norm(r.emirate.nameEn), norm(r.emirate.nameAr)].some((n) => n.includes(q))) return [{ r, s: 2 }];
    return [];
  });
  return scored.sort((a, b) => a.s - b.s).slice(0, limit).map((x) => x.r);
}

export const COVERAGE_LABEL = {
  active: { en: "Active", ar: "نشط" },
  limited: { en: "Limited coverage", ar: "تغطية محدودة" },
  soon: { en: "Coming soon", ar: "قريباً" },
} as const;

export function finderWhatsAppText(area: string, emirate: string, ar: boolean): string {
  return ar ? `مرحباً أوستا، أريد حجز خدمة في ${area}، ${emirate}.` : `Hello OSTA, I would like to book a service in ${area}, ${emirate}.`;
}
