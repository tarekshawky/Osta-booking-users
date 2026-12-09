import type { Metadata } from "next";
import { localeAlternates } from "@/lib/localeMeta";
import { api } from "@/lib/api";
import { QuickBookingForm } from "@/components/booking/QuickBookingForm";
import { EMIRATES } from "@/lib/quickBooking";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Book a service",
    description: "Book AC repair, cleaning, electrical, plumbing and home maintenance without an account. Send your request on WhatsApp in under a minute.",
    alternates: await localeAlternates("/book"),
  };
}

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

export default async function BookPage({ searchParams }: { searchParams: Promise<{ service?: string; services?: string; emirate?: string; area?: string }> }) {
  const { service, services, emirate, area } = await searchParams;
  const slugs = (services ?? service ?? "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 6);
  const names = await namesFor(slugs);
  const preset = names.length ? { en: names.map((n) => n.en).join(" + ").slice(0, 120), ar: names.map((n) => n.ar).join(" + ").slice(0, 120) } : null;
  // An area page's "Book" button names its emirate and area. They only pre-fill two boxes the visitor can change.
  const place = { emirate: EMIRATES.find((e) => e.en === emirate)?.en ?? "", area: typeof area === "string" ? area.slice(0, 120) : "" };
  return <QuickBookingForm preset={preset} place={place} />;
}
