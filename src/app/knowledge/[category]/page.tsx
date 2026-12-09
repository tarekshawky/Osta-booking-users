import type { Metadata } from "next";
import { localeAlternates } from "@/lib/localeMeta";
import Link from "@/components/LocaleLink";
import { notFound } from "next/navigation";
import { EntryCards, Pager } from "@/components/knowledge/EntryCards";
import { KnowledgeFrame } from "@/components/knowledge/KnowledgeFrame";
import { breadcrumbJsonLd, fetchKnowledgeCategory, fetchKnowledgeIndex, pickText, withLang, type Lang } from "@/lib/knowledgePages";
import { pick, serverLang } from "@/lib/serverLang";
import { SITE_URL } from "@/lib/siteUrl";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ category: string }>; searchParams: Promise<{ lang?: string; page?: string }> };
const langOf = async (sp: { lang?: string }): Promise<{ lang: Lang; explicit: Lang | null }> => {
  const explicit = sp.lang === "ar" || sp.lang === "en" ? sp.lang : null;
  return { lang: explicit ?? (await serverLang()), explicit };
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ category }, sp] = await Promise.all([params, searchParams]);
  const [{ lang }, data] = await Promise.all([langOf(sp), fetchKnowledgeCategory(decodeURIComponent(category), Number(sp.page) || 1)]);
  if (!data) return { robots: { index: false, follow: false } };
  const c = data.category;
  return {
    title: pick(lang, c.titleEn, c.titleAr),
    description: pick(lang, c.descriptionEn, c.descriptionAr) || pick(lang, `Articles and answers about ${c.titleEn}, from Osta Services.`, `مقالات وإجابات عن ${c.titleAr} من خدمات آسطا.`),
    alternates: await localeAlternates(`/knowledge/${c.key}${data.page > 1 ? `?page=${data.page}` : ""}`),
    ...(!data.indexable ? { robots: { index: false, follow: false } } : {}),
  };
}

export default async function KnowledgeCategoryPage({ params, searchParams }: Props) {
  const [{ category }, sp] = await Promise.all([params, searchParams]);
  const key = decodeURIComponent(category);
  const [{ lang, explicit }, data, index] = await Promise.all([langOf(sp), fetchKnowledgeCategory(key, Number(sp.page) || 1), fetchKnowledgeIndex()]);
  if (!data) notFound();
  const t = (en: string, ar: string) => pickText(lang, en, ar);
  const c = data.category;
  const crumbs = [
    { en: "Home", ar: "الرئيسية", path: "/" }, { en: "Knowledge Center", ar: "مركز المعرفة", path: "/knowledge" },
    ...data.breadcrumb.map((b) => ({ en: b.titleEn, ar: b.titleAr, path: `/knowledge/${b.key}` })),
  ];
  return (
    <KnowledgeFrame lang={lang} explicit={explicit} here={`/knowledge/${c.key}`} crumbs={crumbs} categories={index?.categories ?? data.siblings}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd(crumbs, lang, SITE_URL)).replace(/</g, "\\u003c") }} />
      <h1 className="text-3xl font-bold text-text">{t(c.titleEn, c.titleAr)}</h1>
      {(c.descriptionEn || c.descriptionAr) && <p className="mt-2 max-w-2xl text-sm leading-6 text-text-muted">{t(c.descriptionEn, c.descriptionAr)}</p>}
      {data.children.length > 0 && (
        <section aria-labelledby="sub" className="mt-6">
          <h2 id="sub" className="sr-only">{t("Subcategories", "التصنيفات الفرعية")}</h2>
          <ul className="flex flex-wrap gap-2">
            {data.children.map((s) => <li key={s.key}><Link href={withLang(`/knowledge/${s.key}`, explicit)} className="inline-flex items-center gap-2 rounded-full border border-card-border px-4 py-2 text-sm text-text hover:bg-card">{t(s.titleEn, s.titleAr)} <span className="text-xs text-text-faint">{s.count}</span></Link></li>)}
          </ul>
        </section>
      )}
      {data.entries.length > 0 ? <div className="mt-6"><EntryCards entries={data.entries} lang={lang} explicit={explicit} showSection={false} /></div> : data.children.length === 0 && <p className="mt-6 text-sm text-text-muted">{t("Nothing here yet.", "لا يوجد محتوى هنا بعد.")}</p>}
      <Pager page={data.page} pages={data.pages} base={`/knowledge/${c.key}`} explicit={explicit} lang={lang} />
    </KnowledgeFrame>
  );
}
