import type { Metadata } from "next";
import { localeAlternates } from "@/lib/localeMeta";
import Link from "@/components/LocaleLink";
import { notFound } from "next/navigation";
import { EntryCards, Pager } from "@/components/knowledge/EntryCards";
import { KnowledgeFrame } from "@/components/knowledge/KnowledgeFrame";
import { breadcrumbJsonLd, fetchKnowledgeIndex, fetchKnowledgeSearch, pickText, withLang, type Lang } from "@/lib/knowledgePages";
import { pick, serverLang } from "@/lib/serverLang";
import { SITE_URL } from "@/lib/siteUrl";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ lang?: string; q?: string; page?: string }> };
const langOf = async (sp: { lang?: string }): Promise<{ lang: Lang; explicit: Lang | null }> => {
  const explicit = sp.lang === "ar" || sp.lang === "en" ? sp.lang : null;
  return { lang: explicit ?? (await serverLang()), explicit };
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const [{ lang }, index] = await Promise.all([langOf(sp), fetchKnowledgeIndex()]);
  if (!index) return { robots: { index: false, follow: false } };
  const searching = !!sp.q?.trim();
  return {
    title: searching ? pick(lang, `Search: ${sp.q}`, `بحث: ${sp.q}`) : pick(lang, "Knowledge Center | Guides and answers", "مركز المعرفة | أدلة وإجابات"),
    description: pick(lang, "Guides, answers and verified information about air conditioning and home maintenance in the UAE, from Osta Services.", "أدلة وإجابات ومعلومات موثقة عن التكييف وصيانة المنازل في الإمارات من خدمات آسطا."),
    alternates: await localeAlternates("/knowledge"),
    // Search results are never put in search engines, and the whole area waits for the owner's permission to be indexed.
    ...(!index.indexable || searching ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function KnowledgeIndexPage({ searchParams }: Props) {
  const sp = await searchParams;
  const [{ lang, explicit }, index] = await Promise.all([langOf(sp), fetchKnowledgeIndex()]);
  if (!index) notFound();
  const q = (sp.q ?? "").trim();
  const results = q ? await fetchKnowledgeSearch(q, Number(sp.page) || 1) : null;
  const t = (en: string, ar: string) => pickText(lang, en, ar);
  const crumbs = [{ en: "Home", ar: "الرئيسية", path: "/" }, { en: "Knowledge Center", ar: "مركز المعرفة", path: "/knowledge" }];

  return (
    <KnowledgeFrame lang={lang} explicit={explicit} here={q ? `/knowledge?q=${encodeURIComponent(q)}` : "/knowledge"} crumbs={crumbs} categories={index.categories} q={q}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd(crumbs, lang, SITE_URL)).replace(/</g, "\\u003c") }} />
      {results ? (
        <section aria-labelledby="results">
          <h1 id="results" className="text-2xl font-bold text-text">{t(`Results for “${q}”`, `نتائج «${q}»`)}</h1>
          <p className="mt-1 text-sm text-text-muted">{results.total === 0 ? t("Nothing found. Try other words.", "لا توجد نتائج. جرّب كلمات أخرى.") : t(`${results.total} found`, `${results.total} نتيجة`)}</p>
          {results.entries.length > 0 && <div className="mt-5"><EntryCards entries={results.entries} lang={lang} explicit={explicit} /></div>}
          <Pager page={results.page} pages={results.pages} base={`/knowledge?q=${encodeURIComponent(q)}`} explicit={explicit} lang={lang} />
        </section>
      ) : (
        <>
          <h1 className="text-3xl font-bold text-text">{t("Knowledge Center", "مركز المعرفة")}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-text-muted">{t("Guides, answers and verified facts about air conditioning and home maintenance in the UAE. Every article names its source and when it was last checked.", "أدلة وإجابات وحقائق موثقة عن التكييف وصيانة المنازل في الإمارات. كل مقال يذكر مصدره وتاريخ آخر مراجعة.")}</p>
          <section aria-labelledby="cats" className="mt-8">
            <h2 id="cats" className="text-lg font-bold text-text">{t("Browse by category", "تصفح حسب التصنيف")}</h2>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2">
              {index.categories.filter((c) => c.parentKey === null).map((c) => (
                <li key={c.key} className="osta-card p-5">
                  <h3 className="text-base font-bold text-text"><Link href={withLang(`/knowledge/${c.key}`, explicit)} className="hover:text-accent-2">{t(c.titleEn, c.titleAr)}</Link></h3>
                  {(c.descriptionEn || c.descriptionAr) && <p className="mt-1 text-sm text-text-muted">{t(c.descriptionEn, c.descriptionAr)}</p>}
                  <p className="mt-2 text-xs text-text-faint">{t(`${c.count} ${c.count === 1 ? "article" : "articles"}`, `${c.count} ${c.count === 1 ? "مقال" : "مقالات"}`)}</p>
                </li>
              ))}
            </ul>
          </section>
          {index.latest.length > 0 && (
            <section aria-labelledby="latest" className="mt-10">
              <h2 id="latest" className="text-lg font-bold text-text">{t("Recently updated", "آخر التحديثات")}</h2>
              <div className="mt-4"><EntryCards entries={index.latest} lang={lang} explicit={explicit} /></div>
            </section>
          )}
        </>
      )}
    </KnowledgeFrame>
  );
}
