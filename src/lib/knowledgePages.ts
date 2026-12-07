// The public Knowledge Center pages (/knowledge). The ERP answers with only what is published, checked, complete and marked Public:
// categories, a page of entries, one entry, search, and the list of addresses for the sitemap.
import { API_BASE } from "@/lib/cms";
import { richToText } from "@/lib/richText";
import { readJson } from "./media";

export type Lang = "en" | "ar";
export type KCategory = { key: string; parentKey: string | null; titleEn: string; titleAr: string; descriptionEn: string; descriptionAr: string; count: number; directCount: number };
export type KCard = { slug: string; sectionKey: string; sectionTitleEn: string; sectionTitleAr: string; type: string; titleEn: string; titleAr: string; excerptEn: string; excerptAr: string; tags: string[]; langs: Lang[]; updatedAt: string };
export type KEntry = KCard & { htmlEn: string; htmlAr: string; sourceUrl: string; verifiedAt: string | null; topics: string[]; schemaOn: boolean; services: { slug: string; nameEn: string; nameAr: string }[]; related: KCard[]; attachments?: KAttachment[] };

export type KAttachment = { url: string; name: string; kind: "file" | "video" | "image"; embed?: { kind: "embed" | "file"; src: string } };
export type KIndex = { indexable: boolean; categories: KCategory[]; latest: KCard[]; total: number };
export type KCategoryPage = { indexable: boolean; category: KCategory; breadcrumb: KCategory[]; children: KCategory[]; siblings: KCategory[]; entries: KCard[]; page: number; pages: number; total: number };
export type KEntryPage = { indexable: boolean; entry: KEntry; breadcrumb: KCategory[] };
export type KSearch = { indexable: boolean; q: string; entries: KCard[]; page: number; pages: number; total: number };
export type KSitemap = { indexable: boolean; items: { path: string; lastmod: string | null }[] };

// Refreshed within 5 minutes, and at once when something is saved in the admin (the "site" tag).
const cached = { next: { revalidate: 300, tags: ["site"] } };

async function get<T>(params: Record<string, string>, init: RequestInit | { next: { revalidate: number; tags: string[] } } = cached): Promise<T | null> {
  try {
    const res = await fetch(`${API_BASE}/knowledge/pages?${new URLSearchParams(params)}`, init as RequestInit);
    if (!res.ok) return null;
    const data = (await readJson(res))?.data;
    return data && !data.notFound ? (data as T) : null;
  } catch {
    return null;
  }
}

export const fetchKnowledgeIndex = () => get<KIndex>({ view: "index" });
export const fetchKnowledgeCategory = (key: string, page = 1) => get<KCategoryPage>({ view: "category", key, page: String(page) });
export const fetchKnowledgeEntry = (section: string, slug: string) => get<KEntryPage | { redirect: string }>({ view: "entry", section, slug });
export const fetchKnowledgeSearch = (q: string, page = 1) => get<KSearch>({ view: "search", q, page: String(page) }, { cache: "no-store" });
export const fetchKnowledgeSitemap = () => get<KSitemap>({ view: "sitemap" });

// ---- what the pages need to say ------------------------------------------------------------------------------------------------

export const pickText = (lang: Lang, en: string, ar: string) => (lang === "ar" ? ar || en : en || ar);

// A page in the visitor's language, or in the other one when the entry exists in one language only.
export function entryLang(langs: Lang[], wanted: Lang): Lang {
  return langs.includes(wanted) ? wanted : langs[0] ?? wanted;
}

// Links keep the language the visitor chose with ?lang= (the language switch), and add nothing when they did not.
export const withLang = (path: string, explicit: Lang | null) => (explicit ? `${path}${path.includes("?") ? "&" : "?"}lang=${explicit}` : path);

export const categoryPath = (key: string) => `/knowledge/${key}`;
export const entryPath = (c: { sectionKey: string; slug: string }) => `/knowledge/${c.sectionKey}/${c.slug}`;

type Crumb = { en: string; ar: string; path: string };

export function breadcrumbJsonLd(crumbs: Crumb[], lang: Lang, siteUrl: string) {
  return {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: pickText(lang, c.en, c.ar), item: `${siteUrl}${c.path === "/" ? "" : c.path}` || siteUrl })),
  };
}

export function entryJsonLd(page: KEntryPage, lang: Lang, siteUrl: string, siteName: string): object[] {
  const e = page.entry;
  const shown = entryLang(e.langs, lang);
  const title = pickText(shown, e.titleEn, e.titleAr);
  const html = shown === "ar" ? e.htmlAr : e.htmlEn;
  const url = `${siteUrl}${entryPath(e)}`;
  const out: object[] = [
    {
      "@context": "https://schema.org", "@type": e.type === "FAQ" ? "WebPage" : "Article", headline: title, name: title, inLanguage: shown, url, mainEntityOfPage: url,
      description: pickText(shown, e.excerptEn, e.excerptAr), dateModified: e.updatedAt, ...(e.verifiedAt ? { datePublished: e.verifiedAt } : {}),
      author: { "@type": "Organization", name: siteName }, publisher: { "@type": "Organization", name: siteName, url: siteUrl },
    },
  ];
  if (e.type === "FAQ" && e.schemaOn) out.push({ "@context": "https://schema.org", "@type": "FAQPage", inLanguage: shown, mainEntity: [{ "@type": "Question", name: title, acceptedAnswer: { "@type": "Answer", text: richToText(html) } }] });
  return out;
}

const SAFE_ADDRESS = /^(https:\/\/\S+|\/(?!\/)\S*)$/;
// The attachments of an entry that are safe to draw: https or site addresses only, and a video only with a player address of a known kind.
export function safeAttachments(list: KAttachment[] | undefined): KAttachment[] {
  return (list ?? []).filter((a) => SAFE_ADDRESS.test(a.url) && (a.kind !== "video" || (!!a.embed && SAFE_ADDRESS.test(a.embed.src) && (a.embed.kind === "file" || /^https:\/\/(www\.youtube-nocookie\.com\/embed\/|player\.vimeo\.com\/video\/)/.test(a.embed.src)))));
}
