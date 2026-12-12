import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { CasePageView } from "@/components/caseStudies/CasePageView";
import { casePath, caseJsonLd, fetchCaseStudy, say } from "@/lib/caseStudies";
import { localeAlternates } from "@/lib/localeMeta";
import { localizePath } from "@/lib/localePath";
import { shareImage } from "@/lib/media";
import { langHref, serverLang } from "@/lib/serverLang";
import { fetchSite } from "@/lib/site";
import { SITE_URL } from "@/lib/siteUrl";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [found, lang] = await Promise.all([fetchCaseStudy(slug), serverLang()]);
  if (!found || "redirect" in found) return {};
  const { page } = found;
  const seo = page.seo[lang];
  const path = casePath(page.slug);
  // A project written only in English has one address for search engines: /ar shows it, but points back to the English page.
  const arabic = page.languages.includes("ar") && !page.seo.ar.noindex && !page.seo.en.noindex;
  const alternates = seo.canonical || arabic ? await localeAlternates(path, seo.canonical || undefined) : { canonical: page.languages.includes(lang) ? localizePath(path, lang) : path };
  const image = shareImage(seo.image, SITE_URL);
  return {
    // The title is complete as written: the site name is not added after it.
    title: { absolute: seo.title },
    description: seo.description,
    keywords: seo.keywords || undefined,
    alternates,
    robots: seo.noindex || seo.nofollow ? { index: !seo.noindex, follow: !seo.nofollow } : undefined,
    openGraph: { title: seo.ogTitle, description: seo.ogDescription, type: "article", url: localizePath(path, lang), publishedTime: page.publishedAt, modifiedTime: page.updatedAt, ...(image ? { images: [{ url: image, alt: say(lang, page.image.alt) }] } : {}) },
    twitter: { card: "summary_large_image", title: seo.ogTitle, description: seo.ogDescription, ...(image ? { images: [image] } : {}) },
  };
}

export default async function CaseStudyRoute({ params }: Props) {
  const { slug } = await params;
  const found = await fetchCaseStudy(slug);
  if (!found) notFound();
  if ("redirect" in found) permanentRedirect(await langHref(found.redirect));
  const { page } = found;
  const [site, lang] = await Promise.all([fetchSite(), serverLang()]);
  const jsonLd = caseJsonLd(page, SITE_URL, site.settings.siteNameEn, lang, shareImage(page.seo[lang].image, SITE_URL), shareImage(site.settings.logoUrl, SITE_URL));
  return (
    <>
      {jsonLd.map((x, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(x).replace(/</g, "\\u003c") }} />)}
      <CasePageView page={page} lang={lang} settings={site.settings} shareUrl={`${SITE_URL}${localizePath(casePath(page.slug), page.languages.includes(lang) ? lang : "en")}`} />
    </>
  );
}
