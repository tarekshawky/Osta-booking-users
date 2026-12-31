// Case studies written in the admin (Web Management → Case Studies), shown at /case-studies.
import type { MetadataRoute } from "next";
import { API_BASE } from "@/lib/cms";
import { localizePath, type SiteLang } from "@/lib/localePath";
import { readJson } from "./media";

export type Bi = { en: string; ar: string };
export type Named = { slug: string; en: string; ar: string };
export type CasePicture = { url: string; alt: Bi; caption: Bi; width: number | null; height: number | null };
export type CaseCard = {
  slug: string; title: Bi; summary: Bi; clientName: Bi; clientLogoUrl: string; industry: Bi; category: Bi; emirate: Named | null; area: Bi;
  services: Named[]; image: CasePicture; featured: boolean; periodFrom: string; periodTo: string; publishedAt: string; updatedAt: string;
  languages: SiteLang[]; noindex: Record<SiteLang, boolean>;
};
export type CaseSeo = { title: string; description: string; keywords: string; canonical: string; ogTitle: string; ogDescription: string; image: string; noindex: boolean; nofollow: boolean };
export type CasePage = CaseCard & {
  sections: { key: string; heading: Bi; body: Bi }[];
  gallery: CasePicture[];
  kpis: { value: string; label: Bi }[];
  testimonial: { quote: Bi; name: Bi; role: Bi } | null;
  documents: { url: string; title: Bi }[];
  clientWebsite: string;
  seo: Record<SiteLang, CaseSeo>;
  emiratePath: string;
  locations: { path: string; en: string; ar: string }[];
  related: CaseCard[];
};
export type CaseListing = { heading: Bi; intro: Bi; seoTitle: Bi; seoDescription: Bi };

export const casePath = (slug: string) => `/case-studies/${slug}`;
export const say = (lang: SiteLang, b: Bi | { en: string; ar: string }) => (lang === "ar" ? b.ar || b.en : b.en || b.ar);

const FALLBACK: CaseListing = {
  heading: { en: "Case studies", ar: "دراسات الحالة" },
  intro: { en: "Projects carried out by OSTA Services.", ar: "مشاريع نفذتها خدمات آسطا." },
  seoTitle: { en: "Case Studies | OSTA Services UAE", ar: "دراسات الحالة | خدمات آسطا" },
  seoDescription: { en: "Projects carried out by OSTA Services across the UAE.", ar: "مشاريع نفذتها خدمات آسطا في الإمارات." },
};

// Tagged so that publishing in the admin refreshes these at once; otherwise within 5 minutes.
const cached = { next: { revalidate: 300, tags: ["cases"] } };

export async function fetchCaseStudies(): Promise<{ items: CaseCard[]; listing: CaseListing }> {
  try {
    const res = await fetch(`${API_BASE}/case-studies`, cached);
    if (res.ok) {
      const data = (await readJson(res))?.data;
      if (Array.isArray(data?.items)) return { items: data.items as CaseCard[], listing: (data.listing as CaseListing) ?? FALLBACK };
    }
  } catch {
    // The list shows as empty (and stays out of search results) rather than as an error.
  }
  return { items: [], listing: FALLBACK };
}

export async function fetchCaseStudy(slug: string): Promise<{ page: CasePage } | { redirect: string } | null> {
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  const res = await fetch(`${API_BASE}/case-studies/${slug}`, cached);
  if (res.status === 404) return null;
  // A failure is not "this page does not exist": let it show as an error, so a good page is never replaced by "not found".
  if (!res.ok) throw new Error(`case studies ${res.status}`);
  const data = (await readJson(res))?.data;
  if (typeof data?.redirect === "string" && data.redirect.startsWith("/")) return { redirect: data.redirect };
  return data?.page ? { page: data.page as CasePage } : null;
}

export async function fetchCasePreview(id: string, token: string): Promise<CasePage | null> {
  try {
    const res = await fetch(`${API_BASE}/case-studies/preview/${encodeURIComponent(id)}?token=${encodeURIComponent(token)}`, { cache: "no-store" });
    if (!res.ok) return null;
    return ((await readJson(res))?.data?.page as CasePage) ?? null;
  } catch {
    return null;
  }
}

// ---- the list page ----

export const PAGE_SIZE = 9;
export type CaseFilter = { q: string; industry: string; service: string; location: string; page: number };

export const keyOf = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export function readFilter(search: Record<string, string | string[] | undefined>): CaseFilter {
  const one = (k: string) => (typeof search[k] === "string" ? (search[k] as string).trim().slice(0, 100) : "");
  const page = Number(one("page"));
  return { q: one("q"), industry: one("industry"), service: one("service"), location: one("location"), page: Number.isInteger(page) && page > 1 ? page : 1 };
}
export const isFiltered = (f: CaseFilter) => !!(f.q || f.industry || f.service || f.location);

// The choices offered by the filters: only values that some published case study really has.
export function filterOptions(items: CaseCard[], lang: SiteLang) {
  const unique = (pairs: { value: string; label: string }[]) =>
    [...new Map(pairs.filter((p) => p.value).map((p) => [p.value, p])).values()].sort((a, b) => a.label.localeCompare(b.label, lang));
  return {
    industry: unique(items.map((i) => ({ value: keyOf(i.industry.en), label: say(lang, i.industry) }))),
    service: unique(items.flatMap((i) => i.services.map((s) => ({ value: s.slug, label: say(lang, s) })))),
    location: unique(items.flatMap((i) => (i.emirate ? [{ value: i.emirate.slug, label: say(lang, i.emirate) }] : []))),
  };
}

export function filterCases(items: CaseCard[], f: CaseFilter): CaseCard[] {
  const q = f.q.toLowerCase();
  return items.filter(
    (i) =>
      (!f.industry || keyOf(i.industry.en) === f.industry) &&
      (!f.service || i.services.some((s) => s.slug === f.service)) &&
      (!f.location || i.emirate?.slug === f.location) &&
      (!q ||
        [i.title, i.summary, i.clientName, i.industry, i.category, i.area, ...i.services, ...(i.emirate ? [i.emirate] : [])]
          .some((b) => b.en.toLowerCase().includes(q) || b.ar.toLowerCase().includes(q)))
  );
}

// What one page of the list shows. Up to two featured projects sit on top of the first page and are not repeated below.
// `exists` is false for a page number past the last one.
export function listPage(items: CaseCard[], f: CaseFilter) {
  const filtered = isFiltered(f);
  const top = filtered ? [] : items.filter((i) => i.featured).slice(0, 2);
  const matches = filtered ? filterCases(items, f) : items.filter((i) => !top.includes(i));
  const pages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const page = Math.min(f.page, pages);
  return { filtered, featured: page === 1 ? top : [], matches: matches.length, shown: matches.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), pages, page, exists: f.page <= pages };
}

export function listHref(f: CaseFilter, page: number): string {
  const q = new URLSearchParams();
  for (const k of ["q", "industry", "service", "location"] as const) if (f[k]) q.set(k, f[k]);
  if (page > 1) q.set("page", String(page));
  const text = q.toString();
  return text ? `/case-studies?${text}` : "/case-studies";
}

// ---- one case study ----

export function periodText(from: string, to: string, lang: SiteLang): string {
  const month = (v: string) => (v ? new Intl.DateTimeFormat(lang === "ar" ? "ar-AE-u-nu-latn" : "en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${v}-01T00:00:00Z`)) : "");
  const a = month(from);
  const b = month(to);
  return a && b && a !== b ? `${a} – ${b}` : a || b;
}

// Inside a section, the editor's headings sit under the section's own H2.
export const underSection = (html: string) => html.replace(/<(\/?)h([23])(?=[\s>])/g, (_, slash, level) => `<${slash}h${Number(level) + 1}`);

// Library pictures exist in several widths; other addresses are used as they are.
export function pictureSet(url: string): { src: string; srcSet?: string } {
  if (!/\/api\/media\/[^/?]+$/.test(url)) return { src: url };
  return { src: `${url}?w=960`, srcSet: [480, 960, 1600].map((w) => `${url}?w=${w} ${w}w`).join(", ") };
}

export function caseCrumbs(page: Pick<CaseCard, "slug" | "title">, lang: SiteLang) {
  return [
    { name: lang === "ar" ? "الرئيسية" : "Home", path: "/" },
    { name: lang === "ar" ? "دراسات الحالة" : "Case studies", path: "/case-studies" },
    { name: say(lang, page.title), path: casePath(page.slug) },
  ];
}

export function caseJsonLd(page: CasePage, siteUrl: string, siteName: string, lang: SiteLang, image: string | undefined, logo: string | undefined) {
  const arabic = lang === "ar" && page.languages.includes("ar");
  const url = `${siteUrl}${localizePath(casePath(page.slug), arabic ? "ar" : "en")}`;
  const org = { "@type": "Organization", name: siteName, url: `${siteUrl}/`, ...(logo ? { logo } : {}) };
  const keywords = page.seo[lang].keywords;
  return [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: say(lang, page.title).slice(0, 110),
      description: page.seo[lang].description,
      datePublished: page.publishedAt,
      dateModified: page.updatedAt,
      inLanguage: arabic ? "ar" : "en",
      mainEntityOfPage: url,
      author: org,
      publisher: org,
      ...(image ? { image: [image] } : {}),
      ...(say(lang, page.industry) ? { articleSection: say(lang, page.industry) } : {}),
      ...(keywords ? { keywords } : {}),
      ...(say(lang, page.clientName) ? { about: { "@type": "Organization", name: say(lang, page.clientName), ...(page.clientWebsite ? { url: page.clientWebsite } : {}) } } : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: caseCrumbs(page, lang).map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: `${siteUrl}${localizePath(c.path, lang)}` })),
    },
  ];
}

// Sitemap lines. Arabic is listed only for case studies written in Arabic, and a language hidden from search is left out. The list
// page is offered only when there is something on it.
export function caseSitemap(items: CaseCard[], base: string, twins: boolean): MetadataRoute.Sitemap {
  const out: MetadataRoute.Sitemap = [];
  const add = (path: string, langs: SiteLang[], lastModified: string, priority: number) => {
    const url = (l: SiteLang) => `${base}${localizePath(path, l)}`;
    const alternates = langs.length === 2 ? { languages: { "en-AE": url("en"), "ar-AE": url("ar"), "x-default": url("en") } } : undefined;
    for (const l of langs) out.push({ url: url(l), lastModified, changeFrequency: "monthly", priority, ...(alternates ? { alternates } : {}) });
  };
  const listed = items.map((i) => ({ i, langs: (twins ? i.languages : (["en"] as SiteLang[])).filter((l) => !i.noindex[l]) })).filter((x) => x.langs.length);
  if (!listed.length) return out;
  add("/case-studies", twins ? ["en", "ar"] : ["en"], listed.map((x) => x.i.updatedAt).sort().at(-1)!, 0.7);
  for (const x of listed) add(casePath(x.i.slug), x.langs, x.i.updatedAt, 0.6);
  return out;
}
