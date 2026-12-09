import Link from "@/components/LocaleLink";
import { ChevronRight, Search } from "lucide-react";
import { MarketingFooter } from "@/components/MarketingFooter";
import { MarketingNav } from "@/components/MarketingNav";
import { withLang, type KCategory, type Lang } from "@/lib/knowledgePages";

export type Crumb = { en: string; ar: string; path: string };

// The frame of every /knowledge page: the site's header and footer, the language switch (?lang=), the way back up and the search box.
// Rendered on the server, so everything on it is in the page that search engines read.
export function KnowledgeFrame({ lang, explicit, here, crumbs, categories, children, q = "" }: {
  lang: Lang; explicit: Lang | null; here: string; crumbs: Crumb[]; categories: KCategory[]; children: React.ReactNode; q?: string;
}) {
  const ar = lang === "ar";
  const t = (en: string, arText: string) => (ar ? arText : en);
  const top = categories.filter((c) => c.parentKey === null);
  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav />
      <main className="flex-1" dir={ar ? "rtl" : "ltr"} lang={lang}>
        <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <nav aria-label={t("Breadcrumb", "مسار التنقل")} className="min-w-0 flex-1">
              <ol className="flex flex-wrap items-center gap-1 text-sm text-text-muted">
                {crumbs.map((c, i) => (
                  <li key={c.path} className="flex items-center gap-1">
                    {i > 0 && <ChevronRight size={14} aria-hidden className={ar ? "rotate-180" : ""} />}
                    {i === crumbs.length - 1 ? <span aria-current="page" className="font-semibold text-text">{t(c.en, c.ar || c.en)}</span> : <Link href={withLang(c.path, explicit)} className="hover:text-text">{t(c.en, c.ar || c.en)}</Link>}
                  </li>
                ))}
              </ol>
            </nav>
            <div className="flex gap-2">
              {(["en", "ar"] as const).map((l) => (
                <Link key={l} href={`${here}${here.includes("?") ? "&" : "?"}lang=${l}`} hrefLang={l} prefetch={false} className={`rounded-lg px-3 py-2 text-sm font-semibold ${lang === l ? "bg-accent text-white" : "border border-card-border text-text-muted hover:text-text"}`}>{l === "en" ? "English" : "العربية"}</Link>
              ))}
            </div>
          </div>

          <form action="/knowledge" method="get" role="search" className="mt-5 flex items-center gap-2">
            {explicit && <input type="hidden" name="lang" value={explicit} />}
            <label className="relative flex-1">
              <span className="sr-only">{t("Search the Knowledge Center", "ابحث في مركز المعرفة")}</span>
              <Search size={18} aria-hidden className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-text-muted ${ar ? "right-4" : "left-4"}`} />
              <input type="search" name="q" defaultValue={q} minLength={2} placeholder={t("Search articles, guides and answers", "ابحث في المقالات والأدلة والإجابات")} className={`min-h-12 w-full rounded-full border border-card-border bg-card py-3 text-sm text-text outline-none focus:border-accent ${ar ? "pr-11 pl-4" : "pl-11 pr-4"}`} />
            </label>
            <button type="submit" className="min-h-12 rounded-full bg-accent px-6 text-sm font-semibold text-white">{t("Search", "بحث")}</button>
          </form>

          <div className="mt-8 grid items-start gap-8 lg:grid-cols-[15rem_minmax(0,1fr)]">
            {top.length > 0 && (
              <nav aria-label={t("Categories", "التصنيفات")} className="lg:sticky lg:top-24">
                <h2 className="text-xs font-bold uppercase tracking-wide text-text-faint">{t("Categories", "التصنيفات")}</h2>
                <ul className="mt-2 flex flex-wrap gap-2 lg:flex-col lg:gap-1">
                  {top.map((c) => (
                    <li key={c.key}>
                      <Link href={withLang(`/knowledge/${c.key}`, explicit)} className="flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm text-text hover:bg-card">
                        <span>{t(c.titleEn, c.titleAr)}</span><span className="text-xs text-text-faint">{c.count}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
            <div className="min-w-0">{children}</div>
          </div>
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}
