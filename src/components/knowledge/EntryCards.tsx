import Link from "@/components/LocaleLink";
import { entryLang, entryPath, pickText, withLang, type KCard, type Lang } from "@/lib/knowledgePages";

// A list of entries as cards: the title, the start of the text and where it sits. Real links, so every entry is found by crawlers.
export function EntryCards({ entries, lang, explicit, showSection = true }: { entries: KCard[]; lang: Lang; explicit: Lang | null; showSection?: boolean }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {entries.map((e) => {
        const shown = entryLang(e.langs, lang);
        return (
          <li key={`${e.sectionKey}/${e.slug}`} className="osta-card flex flex-col gap-2 p-5" lang={shown} dir={shown === "ar" ? "rtl" : "ltr"}>
            {showSection && <p className="text-xs font-semibold text-accent-2">{pickText(lang, e.sectionTitleEn, e.sectionTitleAr)}</p>}
            <h3 className="text-base font-bold leading-snug text-text"><Link href={withLang(entryPath(e), explicit)} className="hover:text-accent-2">{pickText(shown, e.titleEn, e.titleAr)}</Link></h3>
            <p className="text-sm leading-6 text-text-muted">{pickText(shown, e.excerptEn, e.excerptAr)}</p>
          </li>
        );
      })}
    </ul>
  );
}

export function Pager({ page, pages, base, explicit, lang }: { page: number; pages: number; base: string; explicit: Lang | null; lang: Lang }) {
  if (pages <= 1) return null;
  const href = (p: number) => withLang(`${base}${base.includes("?") ? "&" : "?"}page=${p}`, explicit);
  const ar = lang === "ar";
  return (
    <nav aria-label={ar ? "الصفحات" : "Pages"} className="mt-8 flex items-center justify-center gap-3 text-sm">
      {page > 1 ? <Link href={href(page - 1)} rel="prev" className="rounded-full border border-card-border px-4 py-2 text-text hover:bg-card">{ar ? "السابق" : "Previous"}</Link> : null}
      <span className="text-text-muted">{ar ? `صفحة ${page} من ${pages}` : `Page ${page} of ${pages}`}</span>
      {page < pages ? <Link href={href(page + 1)} rel="next" className="rounded-full border border-card-border px-4 py-2 text-text hover:bg-card">{ar ? "التالي" : "Next"}</Link> : null}
    </nav>
  );
}
