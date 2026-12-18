import { api } from "@/lib/api";
import { QuickBookingForm } from "@/components/booking/QuickBookingForm";
import { fetchPlaces } from "@/lib/places";
import { withOtherAreas } from "@/lib/otherAreas";

export type BookQuery = { service?: string; services?: string; emirate?: string; area?: string };

type Named = { en: string; ar: string };

// A "Book" button on a service passes its address name; show that service's real name. Anything not recognised is ignored.
async function namesFor(slugs: string[]): Promise<Named[]> {
  if (!slugs.length) return [];
  const [pages, pricing] = await Promise.all([api.services().catch(() => []), api.pricingConfig().catch(() => null)]);
  const known = new Map<string, Named>();
  for (const s of pricing?.services ?? []) {
    if (s.slug) known.set(s.slug, { en: s.nameEn, ar: s.nameAr || s.nameEn });
  }
  for (const s of pages) known.set(s.slug, { en: s.nameEn, ar: s.nameAr || s.nameEn });
  return slugs.map((s) => known.get(s)).filter((n): n is Named => !!n);
}

// The area names the website lists (published area pages and the areas still waiting for theirs), used to read an address like /book/sharjah/mleiha back into "Mleiha".
export async function knownAreaNames(): Promise<string[]> {
  const places = await fetchPlaces();
  return [...new Set([...places, ...withOtherAreas(places)].map((p) => p.nameEn))];
}

// The booking form with the service (from ?service=) and the emirate and area (from the address) already written.
// They only pre-fill boxes the visitor can change.
export async function BookView({ query, emirate, area }: { query: BookQuery; emirate: string; area: string }) {
  const slugs = (query.services ?? query.service ?? "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 6);
  const names = await namesFor(slugs);
  const preset = names.length ? { en: names.map((n) => n.en).join(" + ").slice(0, 120), ar: names.map((n) => n.ar).join(" + ").slice(0, 120) } : null;
  return <QuickBookingForm preset={preset} place={{ emirate, area: area.slice(0, 120) }} />;
}
