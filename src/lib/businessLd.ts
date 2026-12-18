import type { PublicBranch } from "@/lib/locations";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

// The head office's opening hours as schema.org rows. Only well-formed rows count; midnight closing is written 23:59. A row that closes
// after midnight (closing time earlier than opening) is written as two: the opening day until 23:59, and the next day from 00:00 until it
// closes. No hours entered in Website → Locations means no opening hours claimed.
export function hoursLd(hours: PublicBranch["hours"]): Record<string, unknown>[] {
  if (!Array.isArray(hours)) return [];
  const spec = (days: number[], opens: string, closes: string) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: days.map((d) => DAYS[d]), opens, closes });
  return hours.flatMap((h) => {
    const days = Array.isArray(h?.days) ? [...new Set(h.days)].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).sort((a, b) => a - b) : [];
    const closes = h?.closes === "24:00" ? "23:59" : h?.closes;
    if (!days.length || !TIME.test(String(h?.opens)) || !TIME.test(String(closes))) return [];
    if (closes === h.opens) return [];
    if (closes! < h.opens) return [spec(days, h.opens, "23:59"), spec(days.map((d) => (d + 1) % 7).sort((a, b) => a - b), "00:00", closes!)];
    return [spec(days, h.opens, closes!)];
  });
}

// The company's real head office (the first active office in Website → Locations), for the homepage's structured data. Only real
// offices ever get an address there; nothing is made up when there is no office yet.
export function officeLd(b: PublicBranch | undefined): Record<string, unknown> {
  if (!b || !(b.streetEn || b.addressEn)) return {};
  return {
    address: {
      "@type": "PostalAddress",
      streetAddress: b.streetEn || b.addressEn,
      addressLocality: b.localityEn || b.areaNameEn,
      addressRegion: b.areaNameEn,
      ...(b.postalCode ? { postalCode: b.postalCode } : {}),
      addressCountry: "AE",
    },
    ...(Number.isFinite(b.latitude) && Number.isFinite(b.longitude) ? { geo: { "@type": "GeoCoordinates", latitude: b.latitude, longitude: b.longitude } } : {}),
    ...(b.mapsUrl ? { hasMap: b.mapsUrl } : {}),
    ...(hoursLd(b.hours).length ? { openingHoursSpecification: hoursLd(b.hours) } : {}),
  };
}
