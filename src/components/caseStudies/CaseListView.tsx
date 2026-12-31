import Link from "@/components/LocaleLink";
import { Search } from "lucide-react";
import { MarketingNav } from "@/components/MarketingNav";
import { MarketingFooter } from "@/components/MarketingFooter";
import { filterOptions, listHref, listPage, say, type CaseCard, type CaseFilter, type CaseListing } from "@/lib/caseStudies";
import { localizePath, type SiteLang } from "@/lib/localePath";
import { CaseCardView } from "./CaseCards";

// The /case-studies page: featured projects, then all of them with search and filters. Everything is plain links and a plain form,
// so it works without scripts and search engines can follow it.
export function CaseListView({ items, listing, filter, lang }: { items: CaseCard[]; listing: CaseListing; filter: CaseFilter; lang: SiteLang }) {
  const t = (en: string, ar: string) => (lang === "ar" ? ar : en);
  const { filtered, featured, matches, shown, pages, page } = listPage(items, filter);
  const options = filterOptions(items, lang);
  const field = "osta-input min-h-11 w-full rounded-xl px-3 text-sm";
  const select = (name: "industry" | "service" | "location", label: string, all: string) => (
    <label className="flex flex-col gap-1 text-xs font-medium text-text-muted">
      {label}
      <select name={name} defaultValue={filter[name]} className={field}>
        <option value="">{all}</option>
        {options[name].map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
  const pageLink = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-card-border bg-card px-3 text-sm font-semibold text-text hover:border-accent";

  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav />
      <main className="flex-1">
        <header>
          <div className="mx-auto w-full max-w-6xl px-5 pt-8">
            <p className="text-xs text-text-muted"><Link href="/" className="hover:text-text">{t("Home", "الرئيسية")}</Link> / <span className="text-text">{t("Case studies", "دراسات الحالة")}</span></p>
          </div>
          <div className="mx-auto w-full max-w-6xl px-5 pt-8 text-center">
            <h1 className="mx-auto max-w-3xl text-3xl font-extrabold leading-tight text-text sm:text-4xl">{say(lang, listing.heading)}</h1>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-text-muted">{say(lang, listing.intro)}</p>
          </div>
        </header>

        <div className="mx-auto w-full max-w-6xl px-5 py-10">
          {!items.length ? (
            <div className="osta-card p-8 text-center">
              <h2 className="text-xl font-bold text-text">{t("Our first case studies are being prepared", "نجهّز أولى دراسات الحالة")}</h2>
              <p className="mt-2 text-sm text-text-muted">{t("In the meantime, tell us about your project.", "في الوقت الحالي، حدّثنا عن مشروعك.")}</p>
              <Link href="/contact-us" className="mt-5 inline-flex min-h-12 items-center osta-btn-primary rounded-xl px-6 text-sm font-semibold text-white">{t("Contact OSTA", "تواصل مع آسطا")}</Link>
            </div>
          ) : (
            <>
              {!!featured.length && (
                <section aria-labelledby="featured" className="mb-10">
                  <h2 id="featured" className="mb-4 text-2xl font-bold text-text">{t("Featured projects", "مشاريع مميزة")}</h2>
                  <ul className="flex flex-col gap-5">{featured.map((i, n) => <li key={i.slug}><CaseCardView item={i} lang={lang} large eager={n === 0} /></li>)}</ul>
                </section>
              )}

              <form action={localizePath("/case-studies", lang)} role="search" className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto]">
                <label className="flex flex-col gap-1 text-xs font-medium text-text-muted">
                  {t("Search", "بحث")}
                  <input type="search" name="q" defaultValue={filter.q} placeholder={t("Client, service, area…", "عميل، خدمة، منطقة…")} className={field} />
                </label>
                {select("industry", t("Industry", "القطاع"), t("All industries", "كل القطاعات"))}
                {select("service", t("Service", "الخدمة"), t("All services", "كل الخدمات"))}
                {select("location", t("Location", "الموقع"), t("All locations", "كل المواقع"))}
                <button type="submit" className="inline-flex min-h-11 items-center justify-center gap-2 osta-btn-primary rounded-xl px-5 text-sm font-semibold text-white"><Search size={16} aria-hidden /> {t("Show", "اعرض")}</button>
              </form>
              {filtered && <p className="mt-3 text-sm text-text-muted">{t(matches === 1 ? "1 matching project." : `${matches} matching projects.`, `عدد المشاريع المطابقة: ${matches}.`)} <Link href="/case-studies" className="font-semibold text-accent-2 underline">{t("Clear filters", "مسح الفلاتر")}</Link></p>}

              {!!shown.length && (
                <section aria-labelledby="all" className="mt-8">
                  <h2 id="all" className="mb-4 text-2xl font-bold text-text">{filtered ? t("Results", "النتائج") : t("All projects", "كل المشاريع")}</h2>
                  <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{shown.map((i) => <li key={i.slug}><CaseCardView item={i} lang={lang} /></li>)}</ul>
                </section>
              )}
              {pages > 1 && (
                <nav aria-label={t("Pages", "الصفحات")} className="mt-8 flex flex-wrap justify-center gap-2">
                  {Array.from({ length: pages }, (_, n) => n + 1).map((n) =>
                    n === page ? <span key={n} aria-current="page" className="inline-flex min-h-11 min-w-11 items-center justify-center osta-btn-primary rounded-xl px-3 text-sm font-semibold text-white">{n}</span>
                      : <Link key={n} href={listHref(filter, n)} className={pageLink}>{n}</Link>
                  )}
                </nav>
              )}
            </>
          )}
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}
