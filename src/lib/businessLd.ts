import type { PublicBranch } from "@/lib/locations";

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
  };
}
