import { api, type PricingConfig } from "@/lib/api";
import { QuickBookingForm } from "@/components/booking/QuickBookingForm";
import { BookingStudio, type BookingPreset } from "@/components/booking/BookingStudio";
import { AC_TYPES, TILES, pickPrices, type AcType, type TileKey } from "@/lib/bookingEstimate";
import { bookingFaq } from "@/lib/bookingCopy";
import { serverLang } from "@/lib/serverLang";
import { SITE_URL } from "@/lib/siteUrl";
import { EMIRATES } from "@/lib/quickBooking";
import { fetchPlaces } from "@/lib/places";
import { withOtherAreas } from "@/lib/otherAreas";

export type BookQuery = { service?: string; services?: string; emirate?: string; area?: string };

type Named = { en: string; ar: string };

// A "Book" button on a service passes its address name; show that service's real name. Anything not recognised is ignored.
async function namesFor(slugs: string[], pricing: PricingConfig | null): Promise<(Named & { slug: string })[]> {
  if (!slugs.length) return [];
  const pages = await api.services().catch(() => []);
  const known = new Map<string, Named>();
  for (const s of pricing?.services ?? []) {
    if (s.slug) known.set(s.slug, { en: s.nameEn, ar: s.nameAr || s.nameEn });
  }
  for (const s of pages) known.set(s.slug, { en: s.nameEn, ar: s.nameAr || s.nameEn });
  return slugs.flatMap((slug) => (known.has(slug) ? [{ slug, ...known.get(slug)! }] : []));
}

// A service that has its own tile is ticked there; the first other one is carried as an extra line, the rest by name.
function presetFrom(slugs: string[], others: (Named & { slug: string })[]): BookingPreset {
  const tiles = new Set<TileKey>();
  let acType: AcType = "split";
  for (const slug of slugs) {
    for (const t of TILES) {
      if (typeof t.slugs === "string" && t.slugs === slug) tiles.add(t.key);
      else if (t.slugs && typeof t.slugs !== "string") {
        const type = AC_TYPES.find((a) => (t.slugs as Partial<Record<AcType, string>>)[a.key] === slug);
        if (type) { tiles.add(t.key); acType = type.key; }
      }
    }
  }
  const extraName = others.length ? { en: others.map((n) => n.en).join(" + ").slice(0, 120), ar: others.map((n) => n.ar).join(" + ").slice(0, 120) } : null;
  return { tiles: [...tiles], acType, extraSlug: others[0]?.slug ?? "", extraName };
}

// The area names the website lists (published area pages and the areas still waiting for theirs), used to read an address like /book/sharjah/mleiha back into "Mleiha".
export async function knownAreaNames(): Promise<string[]> {
  const places = await fetchPlaces();
  return [...new Set([...places, ...withOtherAreas(places)].map((p) => p.nameEn))];
}

// The booking page with the service (from ?service=) and the emirate and area (from the address) already chosen.
// They only pre-fill what the visitor can change. Prices and packages come from the admin; if it cannot be reached,
// the short form (no prices) is shown instead, so a customer can always send a request.
export async function BookView({ query, emirate, area }: { query: BookQuery; emirate: string; area: string }) {
  const slugs = (query.services ?? query.service ?? "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 6);
  const [config, packages, lang] = await Promise.all([api.pricingConfig().catch(() => null), api.maintenancePackages("").catch(() => null), serverLang()]);
  const place = { emirate, area: area.slice(0, 120) };
  if (!config) {
    const names = await namesFor(slugs, null);
    const preset = names.length ? { en: names.map((n) => n.en).join(" + ").slice(0, 120), ar: names.map((n) => n.ar).join(" + ").slice(0, 120) } : null;
    return <QuickBookingForm preset={preset} place={place} />;
  }
  const preset = presetFrom(slugs, await namesFor(slugs.filter((s) => !presetFrom([s], []).tiles.length), config));
  const data = pickPrices(config, preset.extraSlug ? [preset.extraSlug] : []);
  const faq = {
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: bookingFaq(data, lang).map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  // Who is behind the page, as written in the SEO brief for it.
  const business = {
    "@context": "https://schema.org", "@type": "HomeAndConstructionBusiness", name: "OSTA Services", alternateName: "خدمات اسطا",
    url: `${SITE_URL}${lang === "ar" ? "/ar" : ""}/book`, telephone: "+971568676036", email: "info@ostaservices.com",
    address: { "@type": "PostalAddress", streetAddress: "Paradise Lake Tower B9, Emirates City", addressLocality: "Ajman", addressCountry: "AE" },
    areaServed: EMIRATES.map((e) => e.en),
  };
  return (
    <>
      {[business, faq].map((item, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(item).replace(/</g, "\\u003c") }} />)}
      <BookingStudio data={data} packages={packages} visitFee={config.visitFeePolicy} preset={preset} place={place} />
    </>
  );
}
