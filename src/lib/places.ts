// The area pages made in the admin's Location Manager (/locations/{emirate}/{area}).
import { API_BASE } from "@/lib/cms";
import { readJson } from "./media";
import { bookPlacePath } from "./bookPlace";

export type PlaceLink = { path: string; nameEn: string; nameAr: string };
export type PlaceEmirate = { slug: string; nameEn: string; nameAr: string; pageSlug: string | null };
export type PlaceRow = {
  path: string; kind: "area" | "compound"; nameEn: string; nameAr: string; coverage: "active" | "limited" | "soon"; noindex: boolean; emirate: PlaceEmirate; publishedAt: string;
  // Sent by the admin's list for the homepage area finder (older versions of the admin do not send them).
  services?: { slug: string; nameEn: string; nameAr: string }[];
  office?: { nameEn: string; nameAr: string; addressEn: string; addressAr: string } | null;
};
export type Place = PlaceRow & {
  parent: PlaceLink | null;
  text: Record<"h1En" | "h1Ar" | "answerEn" | "answerAr" | "introEn" | "introAr" | "localEn" | "localAr" | "imageAltEn" | "imageAltAr" | "seoTitleEn" | "seoTitleAr" | "seoDescriptionEn" | "seoDescriptionAr", string>;
  facts: { textEn: string; textAr: string }[];
  faqs: { questionEn: string; questionAr: string; answerEn: string; answerAr: string }[];
  imageUrl: string;
  services: { slug: string; nameEn: string; nameAr: string }[];
  nearby: PlaceLink[];
  compounds: PlaceLink[];
  office: { nameEn: string; nameAr: string; addressEn: string; addressAr: string; phone: string; telHref: string; mapsUrl: string; businessProfileUrl: string } | null;
  verifiedAt: string;
  pending?: boolean; // not published yet: only "coming soon"
};

// Tagged so that publishing in the admin refreshes these at once; otherwise within 5 minutes.
const cached = { next: { revalidate: 300, tags: ["places"] } };

export async function fetchPlaces(): Promise<PlaceRow[]> {
  try {
    const res = await fetch(`${API_BASE}/places`, cached);
    if (!res.ok) return [];
    const data = (await readJson(res))?.data;
    return Array.isArray(data) ? (data as PlaceRow[]) : [];
  } catch {
    return [];
  }
}

export async function fetchPlace(path: string): Promise<{ page: Place } | { redirect: string } | null> {
  const res = await fetch(`${API_BASE}/places/page?path=${encodeURIComponent(path)}`, cached);
  // A failure is not "this page does not exist": let it show as an error, so a good page is never replaced by "not found".
  if (!res.ok) throw new Error(`places ${res.status}`);
  const data = (await readJson(res))?.data;
  if (data?.redirect && typeof data.redirect === "string" && data.redirect.startsWith("/")) return { redirect: data.redirect };
  return data?.page ? { page: data.page as Place } : null;
}

export async function fetchPlacePreview(id: string, token: string): Promise<Place | null> {
  try {
    const res = await fetch(`${API_BASE}/places/preview/${encodeURIComponent(id)}?token=${encodeURIComponent(token)}`, { cache: "no-store" });
    if (!res.ok) return null;
    return ((await readJson(res))?.data?.page as Place) ?? null;
  } catch {
    return null;
  }
}

export const COVERAGE_TEXT = {
  active: { en: "We serve this area", ar: "نخدم هذه المنطقة" },
  limited: { en: "Limited coverage: ask us before you book", ar: "تغطية محدودة: تواصل معنا قبل الحجز" },
  soon: { en: "Coming soon", ar: "قريباً" },
} as const;

// "Book" from an area page opens the quick form with the area already written, at a readable address: /book/sharjah/mleiha.
export const placeBookLink = (p: { emirate: { nameEn: string }; nameEn: string }) => bookPlacePath(p.emirate.nameEn, p.nameEn);

// Structured data for what is visible on the page. No business address is claimed for the area: it is a service that
// reaches it. "<" is escaped where this is written into the page.
export function placeJsonLd(p: Place, siteUrl: string, siteName: string, lang: "en" | "ar" = "en"): object[] {
  const pick = (en: string, ar: string) => (lang === "ar" ? ar || en : en || ar);
  const url = `${siteUrl}${p.path}`;
  const crumbs = breadcrumbs(p).map((c, i) => ({ "@type": "ListItem", position: i + 1, name: pick(c.en, c.ar), item: `${siteUrl}${c.href === "/" ? "" : c.href}` || siteUrl }));
  const out: object[] = [
    {
      "@context": "https://schema.org", "@type": "Service", name: pick(p.text.h1En, p.text.h1Ar), url,
      description: pick(p.text.seoDescriptionEn, p.text.seoDescriptionAr),
      provider: { "@type": "Organization", name: siteName, url: siteUrl },
      areaServed: { "@type": "Place", name: `${pick(p.nameEn, p.nameAr)}, ${pick(p.emirate.nameEn, p.emirate.nameAr)}` },
    },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: crumbs },
  ];
  const questions = p.faqs.map((f) => ({ q: pick(f.questionEn, f.questionAr), a: pick(f.answerEn, f.answerAr) })).filter((f) => f.q && f.a);
  if (questions.length) out.push({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: questions.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) });
  return out;
}

export function breadcrumbs(p: Place): { en: string; ar: string; href: string }[] {
  return [
    { en: "Home", ar: "الرئيسية", href: "/" },
    { en: "Locations", ar: "المناطق", href: "/locations" },
    { en: p.emirate.nameEn, ar: p.emirate.nameAr, href: `/locations/${p.emirate.slug}` },
    ...(p.parent ? [{ en: p.parent.nameEn, ar: p.parent.nameAr, href: p.parent.path }] : []),
    { en: p.nameEn, ar: p.nameAr, href: p.path },
  ];
}
