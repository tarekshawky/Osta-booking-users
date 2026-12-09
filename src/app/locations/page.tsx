import type { Metadata } from "next";
import { localeAlternates } from "@/lib/localeMeta";
import { fetchPlaces } from "@/lib/places";
import { PlacesIndex } from "@/components/places/PlacesIndex";
import { serverLang } from "@/lib/serverLang";

export async function generateMetadata(): Promise<Metadata> {
  const [places, lang] = await Promise.all([fetchPlaces(), serverLang()]);
  return {
    title: lang === "ar" ? "المناطق التي نخدمها" : "Areas we serve",
    description: lang === "ar" ? "المناطق التي تخدمها خدمات آسطا في الإمارات، ولكل منطقة صفحتها." : "The areas OSTA Services serves in the UAE, each with its own page.",
    alternates: await localeAlternates("/locations"),
    // An empty list is not worth a place in search results.
    ...(places.some((p) => !p.noindex) ? {} : { robots: { index: false, follow: true } }),
  };
}

export default async function LocationsPage() {
  return <PlacesIndex places={await fetchPlaces()} />;
}
