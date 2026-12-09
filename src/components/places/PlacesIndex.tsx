"use client";

import Link from "@/components/LocaleLink";
import { MarketingNav } from "@/components/MarketingNav";
import { MarketingFooter } from "@/components/MarketingFooter";
import { useLanguage } from "@/lib/language-context";
import { hasAreaPage, withOtherAreas } from "@/lib/otherAreas";
import type { PlaceEmirate, PlaceRow } from "@/lib/places";

// Every area we list, by emirate: the ones with their own page, and the others, which open the booking form.
export function PlacesIndex({ places, emirate }: { places: PlaceRow[]; emirate?: PlaceEmirate }) {
  const { lang } = useLanguage();
  const t = (en: string, ar: string) => (lang === "ar" ? ar || en : en || ar);
  const shown = withOtherAreas(places).filter((p) => !emirate || p.emirate.slug === emirate.slug);
  const groups = [...new Map(shown.map((p) => [p.emirate.slug, p.emirate])).values()];
  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav />
      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-10">
        <h1 className="text-3xl font-extrabold text-text">{emirate ? t(`Areas we serve in ${emirate.nameEn}`, `المناطق التي نخدمها في ${emirate.nameAr}`) : t("Areas we serve", "المناطق التي نخدمها")}</h1>
        {!shown.length && <p className="mt-4 text-sm text-text-muted">{t("Area pages are being prepared. Message us to ask about your area.", "نجهّز صفحات المناطق. راسلنا للسؤال عن منطقتك.")}</p>}
        {groups.map((g) => (
          <section key={g.slug} className="mt-8">
            {!emirate && <h2 className="text-xl font-bold text-text"><Link prefetch={false} href={g.pageSlug ? `/${g.pageSlug}` : `/locations/${g.slug}`} className="hover:text-accent-2">{t(g.nameEn, g.nameAr)}</Link></h2>}
            <ul className="mt-3 flex flex-wrap gap-2">
              {shown.filter((p) => p.emirate.slug === g.slug).map((p) => (
                <li key={p.path}><Link prefetch={false} href={p.path} rel={hasAreaPage(p) ? undefined : "nofollow"} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-card-border bg-card px-4 text-sm text-text hover:border-accent"><span aria-hidden className={`h-2 w-2 rounded-full ${p.coverage === "limited" ? "bg-amber-400" : p.coverage === "soon" ? "bg-slate-400" : "bg-emerald-500"}`} />{t(p.nameEn, p.nameAr)}</Link></li>
              ))}
            </ul>
          </section>
        ))}
        {emirate?.pageSlug && <p className="mt-8"><Link prefetch={false} href={`/${emirate.pageSlug}`} className="text-sm font-semibold text-accent-2 underline underline-offset-4">{t(`All our services in ${emirate.nameEn}`, `كل خدماتنا في ${emirate.nameAr}`)}</Link></p>}
      </main>
      <MarketingFooter />
    </div>
  );
}
