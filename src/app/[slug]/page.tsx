import type { Metadata } from "next";
import { langHref, serverLang } from "@/lib/serverLang";
import { localeAlternates } from "@/lib/localeMeta";
import { SITE_URL } from "@/lib/siteUrl";
import { shareImage } from "@/lib/media";
import { pageTitle } from "@/lib/pageTitle";
import { notFound, permanentRedirect } from "next/navigation";
import { CmsPageView } from "@/components/cms/CmsPageView";
import { fetchPublishedPage, type CmsPage } from "@/lib/cms";
import { loadBlockData } from "@/lib/cms-data";
import { fetchPlaces } from "@/lib/places";
import { withOtherAreas } from "@/lib/otherAreas";

export const revalidate = 300;

async function load(slug: string): Promise<CmsPage> {
  const found = await fetchPublishedPage(slug);
  if (!found) notFound();
  if ("redirect" in found) permanentRedirect(await langHref(found.redirect));
  return found.page;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const found = await fetchPublishedPage(slug);
  if (!found || "redirect" in found) return {};
  const { page } = found;
  const ar = (await serverLang()) === "ar";
  const title = (ar && (page.seo.titleAr || page.titleAr)) || page.seo.titleEn || page.titleEn;
  const description = (ar && page.seo.descriptionAr) || page.seo.descriptionEn || undefined;
  return {
    title: pageTitle(title),
    description,
    alternates: await localeAlternates(`/${page.slug}`, page.seo.canonical),
    robots: page.seo.noindex ? { index: false, follow: false } : undefined,
    openGraph: { title, description, type: "website", locale: ar ? "ar_AE" : "en_US", ...(shareImage(page.seo.ogImage, SITE_URL) ? { images: [shareImage(page.seo.ogImage, SITE_URL)!] } : {}) },
  };
}

export default async function CmsRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await load(slug);
  const data = await loadBlockData(page.blocks);
  const areas = page.type === "area" ? withOtherAreas(await fetchPlaces()).filter((a) => a.emirate.pageSlug === page.slug) : [];
  return (
    <>
      {/* The API only sends structured data that passed validation. "<" is escaped so content can't close the script tag. */}
      {page.jsonLd?.map((item, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(item).replace(/</g, "\\u003c") }} />
      ))}
      <CmsPageView page={page} data={data} areas={areas} />
    </>
  );
}
