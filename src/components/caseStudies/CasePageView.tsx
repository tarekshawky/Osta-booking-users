import Link from "@/components/LocaleLink";
import { ChevronRight, ExternalLink, FileText, MapPin, Quote } from "lucide-react";
import { MarketingNav } from "@/components/MarketingNav";
import { MarketingFooter } from "@/components/MarketingFooter";
import { RichHtml } from "@/components/cms/RichInline";
import { caseCrumbs, periodText, pictureSet, say, underSection, type CasePage } from "@/lib/caseStudies";
import type { SiteLang } from "@/lib/localePath";
import type { SiteSettings } from "@/lib/site";
import { telHref, whatsappHref } from "@/lib/site";
import { CaseCardView } from "./CaseCards";
import { Gallery } from "./Gallery";
import { ShareLinks } from "./ShareLinks";

// One project: hero, the client and project facts, the story in sections, results, gallery, documents, what is related, and how to ask for the same.
export function CasePageView({ page, lang, settings, shareUrl, banner }: { page: CasePage; lang: SiteLang; settings: SiteSettings; shareUrl: string; banner?: string }) {
  const t = (en: string, ar: string) => (lang === "ar" ? ar : en);
  const title = say(lang, page.title);
  const client = say(lang, page.clientName);
  const period = periodText(page.periodFrom, page.periodTo, lang);
  const where = [say(lang, page.area), page.emirate ? say(lang, page.emirate) : ""].filter(Boolean).join(t(", ", "، "));
  const facts = [
    [t("Client", "العميل"), client],
    [t("Industry", "القطاع"), say(lang, page.industry)],
    [t("Category", "التصنيف"), say(lang, page.category)],
    [t("Location", "الموقع"), where],
    [t("Period", "الفترة"), period],
  ].filter(([, v]) => v);
  const results = page.sections.find((s) => s.key === "results" && say(lang, s.body));
  const sections = page.sections.filter((s) => s.key !== "results" && s.key !== "conclusion" && say(lang, s.body));
  const conclusion = page.sections.find((s) => s.key === "conclusion" && say(lang, s.body));
  const wa = settings.whatsapp ? whatsappHref(settings, lang, t(`Hello OSTA Services, I read your case study "${page.title.en}" and would like a quotation.`, `مرحباً خدمات آسطا، قرأت دراسة الحالة «${title}» وأريد عرض سعر.`)) : "";
  const h2 = "text-2xl font-bold text-text";
  // Arabic wording is shown right-to-left; an English-only project read at /ar stays left-to-right.
  const bodyDir = (en: string, ar: string) => (lang === "ar" && !ar && en ? "ltr" : undefined);
  const section = (s: CasePage["sections"][number]) => (
    <section key={s.key} aria-labelledby={`s-${s.key}`}>
      <h2 id={`s-${s.key}`} className={h2}>{say(lang, s.heading)}</h2>
      <div dir={bodyDir(s.body.en, s.body.ar)} className="mt-3 text-base leading-relaxed text-text-muted"><RichHtml html={underSection(say(lang, s.body))} /></div>
    </section>
  );
  const chips = (items: { href: string; label: string }[]) => (
    <ul className="mt-3 flex flex-wrap gap-2">
      {items.map((i) => <li key={i.href}><Link href={i.href} className="inline-flex min-h-10 items-center rounded-full border border-card-border bg-card px-4 text-sm text-text hover:border-accent">{i.label}</Link></li>)}
    </ul>
  );
  const cta = "flex min-h-12 items-center justify-center rounded-xl px-6 text-sm font-semibold";
  const places = [
    ...(page.emiratePath && page.emirate ? [{ href: page.emiratePath, label: say(lang, page.emirate) }] : []),
    ...page.locations.map((l) => ({ href: l.path, label: say(lang, l) })),
  ];

  return (
    <div className="flex min-h-screen flex-col">
      {banner && <div className="bg-amber-400 px-4 py-2 text-center text-xs font-semibold text-black">{banner}</div>}
      <MarketingNav />
      <main className="flex-1">
        <header>
          <div className="mx-auto grid w-full max-w-6xl gap-8 px-5 pb-10 pt-5 lg:grid-cols-[1fr_1.1fr] lg:items-center">
            <div>
              <nav aria-label={t("Breadcrumb", "مسار الصفحة")} className="text-xs text-text-muted">
                <ol className="flex flex-wrap items-center gap-1">
                  {caseCrumbs(page, lang).map((c, i, all) => (
                    <li key={c.path} className="flex items-center gap-1">
                      {i < all.length - 1 ? <Link href={c.path} className="hover:text-text">{c.name}</Link> : <span aria-current="page" className="text-text">{c.name}</span>}
                      {i < all.length - 1 && <ChevronRight size={13} aria-hidden className="rtl:rotate-180" />}
                    </li>
                  ))}
                </ol>
              </nav>
              {say(lang, page.industry) && <p className="mt-6"><span className="inline-block rounded-full border border-card-border px-4 py-1.5 text-xs text-accent-2">{t("Case study", "دراسة حالة")} · {say(lang, page.industry)}</span></p>}
              <h1 className="mt-4 text-3xl font-extrabold leading-tight text-text sm:text-4xl">{title}</h1>
              <p className="mt-4 text-base leading-relaxed text-text-muted">{say(lang, page.summary)}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/contact-us" className={`${cta} osta-btn-primary text-white`}>{t("Request a quotation", "اطلب عرض سعر")}</Link>
                {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className={`${cta} border border-card-border text-text hover:border-accent`}>{t("WhatsApp us", "راسلنا واتساب")}</a>}
              </div>
            </div>
            {page.image.url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img {...pictureSet(page.image.url)} sizes="(min-width: 1024px) 600px, 100vw" alt={say(lang, page.image.alt) || say(lang, page.title)} width={page.image.width ?? 1200} height={page.image.height ?? 800} fetchPriority="high" className="aspect-[3/2] w-full rounded-2xl object-cover" />
            )}
          </div>
        </header>

        <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-10 lg:grid-cols-[1fr_20rem]">
          <aside className="lg:order-2">
            <div className="osta-card p-5 lg:sticky lg:top-24">
              {page.clientLogoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={pictureSet(page.clientLogoUrl).srcSet ? `${page.clientLogoUrl}?w=480` : page.clientLogoUrl} alt={client ? t(`${client} logo`, `شعار ${client}`) : t("Client logo", "شعار العميل")} width={200} height={96} className="mb-4 h-20 w-full rounded-xl bg-white object-contain p-3" />
              )}
              <h2 className="text-base font-bold text-text">{t("Project information", "معلومات المشروع")}</h2>
              <dl className="mt-3 flex flex-col gap-3">
                {facts.map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-xs text-text-faint">{k}</dt>
                    <dd className="text-sm font-medium text-text">{v}</dd>
                  </div>
                ))}
              </dl>
              {page.clientWebsite && <a href={page.clientWebsite} target="_blank" rel="noopener" className="mt-4 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-accent-2 underline underline-offset-4">{t("Client's website", "موقع العميل")} <ExternalLink size={14} aria-hidden /></a>}
              <p className="mt-4 border-t border-card-border pt-4 text-xs leading-relaxed text-text-muted">
                {t("Project delivered by OSTA Services, a home and facility maintenance company in the UAE.", "نفّذت المشروع خدمات آسطا، شركة صيانة منازل ومنشآت في الإمارات.")}{" "}
                <Link href="/about-us" className="font-semibold text-accent-2 underline">{t("About us", "من نحن")}</Link> · <Link href="/contact-us" className="font-semibold text-accent-2 underline">{t("Contact", "تواصل معنا")}</Link>
              </p>
            </div>
          </aside>

          <article className="flex min-w-0 flex-col gap-10 lg:order-1">
            {sections.map(section)}

            {!!page.services.length && (
              <section aria-labelledby="s-used">
                <h2 id="s-used" className={h2}>{t("Related services", "خدمات ذات صلة")}</h2>
                {chips(page.services.map((s) => ({ href: `/services/${s.slug}`, label: say(lang, s) })))}
              </section>
            )}

            {(results || !!page.kpis.length) && (
              <section aria-labelledby="s-results" className="osta-card osta-glow-border p-5 sm:p-7">
                <h2 id="s-results" className={h2}>{results ? say(lang, results.heading) : t("Results", "النتائج")}</h2>
                {!!page.kpis.length && (
                  <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
                    {page.kpis.map((k) => (
                      <div key={`${k.value}-${k.label.en}`} className="flex flex-col-reverse gap-1">
                        <dt className="text-xs leading-snug text-text-muted">{say(lang, k.label)}</dt>
                        <dd className="text-3xl font-extrabold text-accent-2" dir="auto">{k.value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {results && <div dir={bodyDir(results.body.en, results.body.ar)} className="mt-5 text-base leading-relaxed text-text-muted"><RichHtml html={underSection(say(lang, results.body))} /></div>}
              </section>
            )}

            {!!page.gallery.length && (
              <section aria-labelledby="s-gallery">
                <h2 id="s-gallery" className={`${h2} mb-4`}>{t("Project gallery", "صور المشروع")}</h2>
                <Gallery pictures={page.gallery} lang={lang} />
              </section>
            )}

            {page.testimonial && (
              <figure className="osta-card p-6">
                <Quote size={26} aria-hidden className="text-accent-2" />
                <blockquote className="mt-3 text-lg leading-relaxed text-text">{say(lang, page.testimonial.quote)}</blockquote>
                <figcaption className="mt-3 text-sm text-text-muted">{[say(lang, page.testimonial.name), say(lang, page.testimonial.role)].filter(Boolean).join(t(", ", "، "))}</figcaption>
              </figure>
            )}

            {conclusion && section(conclusion)}

            {!!page.documents.length && (
              <section aria-labelledby="s-docs">
                <h2 id="s-docs" className={h2}>{t("Project documents", "مستندات المشروع")}</h2>
                <ul className="mt-3 flex flex-col gap-2">
                  {page.documents.map((d) => (
                    <li key={d.url}>
                      <a href={d.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-card-border bg-card px-4 text-sm font-semibold text-text hover:border-accent"><FileText size={16} aria-hidden /> {say(lang, d.title)}</a>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {!!places.length && (
              <section aria-labelledby="s-places">
                <h2 id="s-places" className={`${h2} flex items-center gap-2`}><MapPin size={20} aria-hidden className="text-accent-2" /> {t("Related locations", "مناطق ذات صلة")}</h2>
                {chips(places)}
              </section>
            )}

            <ShareLinks url={shareUrl} title={title} lang={lang} />
          </article>
        </div>

        {!!page.related.length && (
          <section aria-labelledby="s-related" className="mx-auto w-full max-w-6xl px-5 pb-12">
            <h2 id="s-related" className={`${h2} mb-4`}>{t("Related case studies", "دراسات حالة ذات صلة")}</h2>
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{page.related.map((r) => <li key={r.slug}><CaseCardView item={r} lang={lang} /></li>)}</ul>
          </section>
        )}

        <section className="mx-auto w-full max-w-4xl px-5 pb-16 pt-4 text-center">
          <div className="osta-card osta-glow-border px-6 py-12">
            <h2 className="text-2xl font-bold text-text sm:text-3xl">{t("Need the same for your property or business?", "تحتاج نفس الخدمة لعقارك أو شركتك؟")}</h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-text-muted">{t("Tell us what you need and we will prepare a quotation.", "أخبرنا بما تحتاجه وسنجهّز لك عرض سعر.")}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href="/contact-us" className={`${cta} osta-btn-primary text-white`}>{t("Request a quotation", "اطلب عرض سعر")}</Link>
              {settings.phone && <a href={telHref(settings.phone)} className={`${cta} border border-card-border text-text hover:border-accent`}>{t("Call OSTA", "اتصل بآسطا")}</a>}
            </div>
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
