import type { BlogSummary, MaintenanceData, ServiceSummary } from "@/lib/api";
import type { CmsPage } from "@/lib/cms";
import { localizePath } from "@/lib/localePath";
import type { PublicBranch } from "@/lib/locations";
import type { SiteData } from "@/lib/site";

type Lang = "en" | "ar";
type Bi = { en?: unknown; ar?: unknown };

// True when the reader asks for Markdown at least as much as for a web page. Browsers never name text/markdown, so they always get
// the page.
export function wantsMarkdown(accept: string | null): boolean {
  const weight = new Map<string, number>();
  for (const part of (accept ?? "").toLowerCase().split(",")) {
    const [type, ...params] = part.split(";").map((x) => x.trim());
    const q = params.find((p) => p.startsWith("q="));
    const value = q ? Number(q.slice(2)) : 1;
    weight.set(type, Number.isFinite(value) ? value : 0);
  }
  const md = weight.get("text/markdown") ?? 0;
  return md > 0 && md >= (weight.get("text/html") ?? 0);
}

const WORDS = {
  en: { services: "Services", from: "from AED", plans: "Annual maintenance plans", year: "AED", quote: "price on request", rating: (v: string, n: number) => `Google rating: ${v} out of 5 from ${n} reviews.`, offices: "Offices", contact: "Contact", phone: "Phone", more: "More", book: "Book a service", prices: "Prices by emirate", areas: "Areas we serve", about: "About us", contactPage: "Contact us", policies: "Policies", terms: "Terms and conditions", blog: "Blog", full: "Full company facts, prices and policies in one text file" },
  ar: { services: "الخدمات", from: "ابتداءً من (درهم)", plans: "باقات الصيانة السنوية", year: "درهم", quote: "السعر عند الطلب", rating: (v: string, n: number) => `تقييم جوجل: ${v} من 5 من ${n} تقييم.`, offices: "المكاتب", contact: "التواصل", phone: "الهاتف", more: "المزيد", book: "احجز خدمة", prices: "الأسعار حسب الإمارة", areas: "المناطق التي نخدمها", about: "من نحن", contactPage: "تواصل معنا", policies: "السياسات", terms: "الشروط والأحكام", blog: "المدونة", full: "كل بيانات الشركة والأسعار والسياسات في ملف نصي واحد" },
};

// The homepage as Markdown, from the same data the page is drawn from.
export function homeMarkdown(o: {
  lang: Lang; siteUrl: string; title: string; description: string; site: SiteData; cms: CmsPage | null;
  services: ServiceSummary[]; posts: BlogSummary[]; plans: MaintenanceData | null; offices: PublicBranch[]; reviews: { value: number; count: number } | null;
}): string {
  const { lang, siteUrl, site } = o;
  const w = WORDS[lang];
  const ar = lang === "ar";
  const oneLine = (v: unknown) => (typeof v === "string" ? v.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim() : "");
  // Links typed in the admin as "[words](/page)" get the full address: this text is read away from the website.
  const absolute = (v: string) => v.replace(/\]\((\/(?!\/)[^)\s]*)\)/g, (_, path: string) => `](${siteUrl}${localizePath(path, lang)})`);
  const bi = (v: unknown) => { const x = (v ?? {}) as Bi; return absolute(ar ? oneLine(x.ar) || oneLine(x.en) : oneLine(x.en) || oneLine(x.ar)); };
  const pick = (en: string | null | undefined, arText: string | null | undefined) => oneLine(ar ? arText || en : en || arText);
  const link = (label: string, path: string) => `[${label.replace(/[[\]]/g, "")}](${siteUrl}${localizePath(path, lang)})`;
  const out: string[] = [];
  const add = (heading: string, lines: string[], intro = "") => { if (lines.length || intro) out.push([heading && `## ${heading}`, intro, lines.join("\n")].filter(Boolean).join("\n\n")); };

  const serviceLines = o.services.map((s) => {
    const about = pick(s.shortDescriptionEn, s.shortDescriptionAr);
    return `- ${link(pick(s.nameEn, s.nameAr), `/services/${s.slug}`)}${s.priceFrom != null ? ` (${w.from} ${s.priceFrom})` : ""}${about ? `: ${about}` : ""}`;
  });
  const planLines = (o.plans?.packages ?? []).map((p) => {
    const price = p.price === null ? pick(p.priceTextEn, p.priceTextAr) || w.quote : `${pick(p.pricePrefixEn, p.pricePrefixAr)} ${p.price} ${w.year}`.trim();
    const about = pick(p.descriptionEn, p.descriptionAr);
    return `- **${pick(p.nameEn, p.nameAr)}** (${price})${about ? `: ${about}` : ""}`;
  });
  const postLines = o.posts.map((p) => `- ${link(pick(p.titleEn, p.titleAr), `/blogs/${p.slug}`)}`);

  const blocks = (o.cms?.blocks ?? []).filter((b) => !b.hidden);
  const hero = blocks.find((b) => b.type === "mascotHero" || b.type === "hero");
  out.push(`# ${bi(hero?.props.heading) || o.title}`);
  if (o.description) out.push(`> ${oneLine(o.description)}`);

  let listed = false;
  for (const b of blocks) {
    if (b.type !== "homeSection") continue;
    const heading = bi(b.props.heading);
    const intro = bi(b.props.subtitle);
    const kind = b.props.kind;
    if (kind === "services") { listed = true; add(heading || w.services, serviceLines, intro); }
    else if (kind === "plans") { if (planLines.length) add(heading || w.plans, planLines, intro); }
    else if (kind === "reviews") { if (o.reviews) add(heading, [w.rating(o.reviews.value.toFixed(1), o.reviews.count)]); }
    else if (kind === "guides") { if (postLines.length) add(heading || w.blog, postLines); }
    else if (kind !== "cta") {
      const items = (Array.isArray(b.props.items) ? b.props.items : []) as { title?: unknown; text?: unknown }[];
      const rows = items.map((i) => ({ title: bi(i.title), text: bi(i.text) })).filter((i) => i.title || i.text);
      const lines = kind === "faq" ? rows.map((r) => `### ${r.title}\n\n${r.text}\n`) : rows.map((r) => `- ${[r.title && `**${r.title}**`, r.text].filter(Boolean).join(": ")}`);
      if (lines.length) add(heading, lines, intro);
    }
  }
  if (!listed) add(w.services, serviceLines);

  add(w.offices, o.offices.map((b) => `- **${pick(b.nameEn, b.nameAr)}**: ${[pick(b.addressEn, b.addressAr), b.phone].filter(Boolean).join(", ")}`));
  add(w.contact, [site.settings.phone && `- ${w.phone}: ${site.settings.phone}`, site.settings.whatsapp && `- WhatsApp: https://wa.me/${site.settings.whatsapp}`].filter(Boolean));
  add(w.more, [
    link(w.book, "/book"), link(w.prices, "/pricing"), link(w.areas, "/locations"), link(w.about, "/about-us"), link(w.contactPage, "/contact-us"),
    link(w.terms, "/policies/terms-and-conditions"), link(w.policies, "/policies"), link(w.blog, "/blogs"), link(w.full, "/llms-full.txt"),
  ].map((l) => `- ${l}`));
  return `${out.map((x) => x.trim()).join("\n\n")}\n`;
}
