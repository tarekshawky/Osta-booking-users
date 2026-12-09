import type { Metadata } from "next";
import { localeAlternates } from "@/lib/localeMeta";
import { shareImage } from "@/lib/media";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { fetchPlace, fetchPlaces, placeJsonLd } from "@/lib/places";
import { PlacePageView } from "@/components/places/PlacePageView";
import { PlacesIndex } from "@/components/places/PlacesIndex";
import { withOtherAreas } from "@/lib/otherAreas";
import { fetchSite } from "@/lib/site";
import { SITE_URL } from "@/lib/siteUrl";
import { langHref, serverLang } from "@/lib/serverLang";

type Props = { params: Promise<{ path: string[] }> };

const addressOf = (parts: string[]) => (parts.length >= 1 && parts.length <= 3 && parts.every((s) => /^[a-z0-9-]+$/.test(s)) ? `/locations/${parts.join("/")}` : null);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { path } = await params;
  const address = addressOf(path);
  if (!address || path.length < 2) return { alternates: address ? await localeAlternates(address) : undefined };
  const [found, lang] = await Promise.all([fetchPlace(address), serverLang()]);
  if (!found || "redirect" in found) return {};
  const { page } = found;
  if (page.pending) {
    // Hidden from search until the page is published.
    const name = lang === "ar" ? `${page.nameAr}، ${page.emirate.nameAr}` : `${page.nameEn}, ${page.emirate.nameEn}`;
    return { title: lang === "ar" ? `${name}: قريباً` : `${name}: coming soon`, robots: { index: false, follow: true } };
  }
  const pick = (en: string, ar: string) => (lang === "ar" ? ar || en : en || ar);
  const title = pick(page.text.seoTitleEn, page.text.seoTitleAr) || pick(page.nameEn, page.nameAr);
  const description = pick(page.text.seoDescriptionEn, page.text.seoDescriptionAr) || undefined;
  return {
    // The admin's title is complete as written: the site name is not added after it.
    title: { absolute: title },
    description,
    alternates: await localeAlternates(page.path),
    robots: page.noindex ? { index: false, follow: true } : undefined,
    openGraph: { title, description, type: "website", url: page.path, ...(shareImage(page.imageUrl, SITE_URL) ? { images: [shareImage(page.imageUrl, SITE_URL)!] } : {}) },
  };
}

export default async function LocationRoute({ params }: Props) {
  const { path } = await params;
  const address = addressOf(path);
  if (!address) notFound();

  // /locations/{emirate}: the emirate's own page when it has one, otherwise the list of its areas.
  if (path.length === 1) {
    const places = withOtherAreas(await fetchPlaces()).filter((p) => p.emirate.slug === path[0]);
    if (!places.length) notFound();
    if (places[0].emirate.pageSlug) redirect(await langHref(`/${places[0].emirate.pageSlug}`));
    return <PlacesIndex places={places} emirate={places[0].emirate} />;
  }

  const found = await fetchPlace(address);
  if (!found) notFound();
  if ("redirect" in found) permanentRedirect(await langHref(found.redirect));
  const [site, lang] = await Promise.all([fetchSite(), serverLang()]);
  return (
    <>
      {!found.page.pending && placeJsonLd(found.page, SITE_URL, site.settings.siteNameEn, lang).map((item, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(item).replace(/</g, "\\u003c") }} />
      ))}
      <PlacePageView page={found.page} />
    </>
  );
}
