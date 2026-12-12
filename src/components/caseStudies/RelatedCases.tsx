import { say, type CaseCard } from "@/lib/caseStudies";
import type { SiteLang } from "@/lib/localePath";
import { CaseCardView } from "./CaseCards";

// Projects that used a service, shown on that service's page. Nothing at all when there are none.
export function RelatedCases({ items, lang, service }: { items: CaseCard[]; lang: SiteLang; service: { slug: string; en: string; ar: string } }) {
  const mine = items.filter((i) => i.services.some((s) => s.slug === service.slug)).slice(0, 3);
  if (!mine.length) return null;
  return (
    <section aria-labelledby="related-cases" className="mx-auto w-full max-w-6xl px-5 pb-14">
      <h2 id="related-cases" className="mb-4 text-2xl font-bold text-text">{lang === "ar" ? `مشاريع نفذناها: ${say(lang, service)}` : `Our projects: ${say(lang, service)}`}</h2>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{mine.map((i) => <li key={i.slug}><CaseCardView item={i} lang={lang} /></li>)}</ul>
    </section>
  );
}
