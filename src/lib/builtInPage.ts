import type { Metadata } from "next";
import { serverLang } from "@/lib/serverLang";
import { localeAlternates } from "@/lib/localeMeta";
import { SITE_URL } from "@/lib/siteUrl";
import { shareImage } from "@/lib/media";
import { pageTitle } from "@/lib/pageTitle";
import { fetchPublishedPage, type CmsPage } from "@/lib/cms";

// About, Contact, Services, Blog and Pricing are built into the site. If the owner has published an editable page with
// the same address in the admin, that page is shown instead; otherwise (or after unpublishing) the built-in one is.
export async function publishedOverride(slug: string): Promise<CmsPage | null> {
  const found = await fetchPublishedPage(slug);
  return found && "page" in found ? found.page : null;
}

// The public address of a built-in page is not always its name in the admin (About is /about-us, Blog is /blogs).
export async function overrideMetadata(slug: string, fallback: Metadata, path = `/${slug}`): Promise<Metadata> {
  const page = await publishedOverride(slug);
  if (!page) return { ...fallback, alternates: await localeAlternates(path) };
  const ar = (await serverLang()) === "ar";
  const title = (ar && (page.seo.titleAr || page.titleAr)) || page.seo.titleEn || page.titleEn;
  const description = (ar && page.seo.descriptionAr) || page.seo.descriptionEn || undefined;
  const alternates = await localeAlternates(path, page.seo.canonical);
  return {
    title: pageTitle(title),
    description,
    alternates,
    robots: page.seo.noindex ? { index: false, follow: false } : undefined,
    openGraph: { title, description, type: "website", url: alternates.canonical as string, locale: ar ? "ar_AE" : "en_US", ...(shareImage(page.seo.ogImage, SITE_URL) ? { images: [shareImage(page.seo.ogImage, SITE_URL)!] } : {}) },
  };
}
