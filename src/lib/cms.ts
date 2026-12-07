import { readJson } from "./media";
export const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "https://osta-invoices.vercel.app/api/v1";

export type Bi = { en: string; ar: string };
export type Cta = { label: Bi; url: string };

export type CmsBlock = {
  id: string;
  type: "hero" | "servicesGrid" | "richText" | "imageText" | "image" | "columns" | "faq" | "stats" | "cta" | "form" | "blogPreview" | "jobsList" | "subPages" | "serviceCatalog" | "homeSections" | "contactCards" | "bookingCalculator" | "weather" | "aiServiceFinder" | "servicesAssistant" | "locations" | "areaFinder"
    | "heading" | "list" | "quote" | "announcement" | "gallery" | "slider" | "bgSection" | "showcase" | "cardsGrid" | "benefits" | "pricing" | "comparison" | "beforeAfter" | "promo" | "ctaButtons" | "contactBanner"
    | "mascotHero" | "homeSection" | "divider" | "steps" | "testimonials" | "logos" | "team" | "video" | "googleReviews" | "maintenancePackages" | "ductedCalculator" | "ductQuoteCalculator" | "splitQuoteCalculator" | "imagePro";
  props: Record<string, unknown>;
  hidden: boolean;
  visibility: { desktop: boolean; mobile: boolean; tablet?: boolean };
};

export type CmsSeo = {
  titleEn?: string; titleAr?: string; descriptionEn?: string; descriptionAr?: string;
  canonical?: string; noindex?: boolean; ogImage?: string;
};

export type CmsPage = {
  id: string;
  slug: string;
  type: string;
  titleEn: string;
  titleAr: string;
  blocks: CmsBlock[];
  seo: CmsSeo;
  jsonLd?: Record<string, unknown>[];
  showLastUpdated?: boolean;
  updatedAt: string;
  // Pages directly under this one (for a "Sub-pages list" block); published ones only on the live site.
  subPages?: { slug: string; titleEn: string; titleAr: string }[];
  // Emirate pages: the real branches of that emirate (shown automatically) and the page this one sits under.
  locations?: import("@/lib/locations").PublicBranch[];
  parent?: { slug: string; titleEn: string; titleAr: string } | null;
  // Custom code for this page only (raw HTML), set by the owner.
  code?: { headCode: string; headCodeConsent: string; bodyCode: string; bodyCodeConsent: string };
};

export type CmsLookup = { page: CmsPage } | { redirect: string } | null;

// Server-side fetch of a published page. Cached 5 minutes with the same "site" tag as the header/footer data, so one ping from
// the admin refreshes both and a menu link and the page it points to appear and disappear together.
// A page or a redirect can only have a slug like this (the admin refuses anything else), so any other address is a probe
// (bots asking for wp-login.php, .env, uppercase guesses...): answer "not found" here instead of asking the admin each time.
export const isPageSlug = (slug: string) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);

export async function fetchPublishedPage(slug: string): Promise<CmsLookup> {
  if (!isPageSlug(slug)) return null;
  try {
    const res = await fetch(`${API_BASE}/cms/pages/${encodeURIComponent(slug)}`, { next: { revalidate: 300, tags: ["site"] } });
    if (!res.ok) return null;
    const json = await readJson(res);
    if (json?.data?.notFound) return null;
    if (json?.data?.redirect) return { redirect: json.data.redirect as string };
    return json?.data ? { page: json.data as CmsPage } : null;
  } catch {
    return null;
  }
}

// The editable homepage, once the owner has published it. null (404) means "keep using the built-in homepage".
export async function fetchHomepage(): Promise<CmsPage | null> {
  try {
    const res = await fetch(`${API_BASE}/cms/home`, { next: { revalidate: 300, tags: ["site"] } });
    if (!res.ok) return null;
    const data = (await readJson(res))?.data;
    return data && !data.notFound ? (data as CmsPage) : null;
  } catch {
    return null;
  }
}

export async function fetchPreviewPage(id: string, token: string): Promise<CmsPage | null> {
  try {
    const res = await fetch(`${API_BASE}/cms/preview/${encodeURIComponent(id)}?token=${encodeURIComponent(token)}`, { cache: "no-store" });
    if (!res.ok) return null;
    return ((await readJson(res))?.data as CmsPage) ?? null;
  } catch {
    return null;
  }
}

export async function fetchPublishedList(): Promise<{ slug: string; showInSitemap: boolean; noindex?: boolean; updatedAt: string }[]> {
  try {
    const res = await fetch(`${API_BASE}/cms/pages`, { next: { revalidate: 300 } });
    if (!res.ok) return [];
    return (await readJson(res)).data ?? [];
  } catch {
    return [];
  }
}
