"use client";

import Link from "@/components/LocaleLink";
import { CalendarCheck, ChevronRight, MapPin, MessageCircle, Phone } from "lucide-react";
import { MarketingNav } from "@/components/MarketingNav";
import { MarketingFooter } from "@/components/MarketingFooter";
import { useLanguage } from "@/lib/language-context";
import { useSite } from "@/lib/site-context";
import { whatsappHref } from "@/lib/mascotHero";
import { COVERAGE_TEXT, breadcrumbs, placeBookLink, type Place, type PlaceLink } from "@/lib/places";

const TONE = { active: "bg-emerald-500", limited: "bg-amber-400", soon: "bg-slate-400" } as const;

// One area page, in the order set for these pages: heading and short answer, who we are here and how we cover it, local
// details, services, questions, why us, booking buttons, and links to the pages around it.
export function PlacePageView({ page, banner }: { page: Place; banner?: string }) {
  const { lang } = useLanguage();
  const { settings } = useSite();
  const t = (en: string, ar: string) => (lang === "ar" ? ar || en : en || ar);
  const x = (key: "h1" | "answer" | "intro" | "local" | "imageAlt") => t(page.text[`${key}En`], page.text[`${key}Ar`]);
  const name = t(page.nameEn, page.nameAr);
  const emirate = t(page.emirate.nameEn, page.emirate.nameAr);
  const heading = x("h1") || name;
  const book = placeBookLink(page);
  const wa = whatsappHref(settings.whatsapp, t(`Hello OSTA Services, I am in ${page.nameEn}, ${page.emirate.nameEn}.`, `مرحباً خدمات آسطا، أنا في ${page.nameAr}، ${page.emirate.nameAr}.`));
  const phone = page.office?.telHref || (settings.phone ? `tel:${settings.phone.replace(/[^\d+]/g, "")}` : "");
  const facts = page.facts.map((f) => t(f.textEn, f.textAr)).filter(Boolean);
  const faqs = page.faqs.map((f) => ({ q: t(f.questionEn, f.questionAr), a: t(f.answerEn, f.answerAr) })).filter((f) => f.q && f.a);
  const emirateHref = page.emirate.pageSlug ? `/${page.emirate.pageSlug}` : `/locations/${page.emirate.slug}`;
  // The media library serves several widths: a phone gets a small picture instead of the 190 KB one meant for a wide screen.
  const fromLibrary = /\/api\/media\/[^/?]+$/.test(page.imageUrl);
  const image = fromLibrary ? `${page.imageUrl}?w=960` : page.imageUrl;
  const imageSet = fromLibrary ? [480, 640, 960, 1600].map((w) => `${page.imageUrl}?w=${w} ${w}w`).join(", ") : undefined;

  const chips = (items: PlaceLink[]) => (
    <ul className="mt-3 flex flex-wrap gap-2">
      {items.map((i) => <li key={i.path}><Link href={i.path} className="inline-flex min-h-10 items-center rounded-full border border-card-border bg-card px-4 text-sm text-text hover:border-accent">{t(i.nameEn, i.nameAr)}</Link></li>)}
    </ul>
  );
  const buttons = (
    <>
      <Link href={book} className="osta-btn-primary flex min-h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-bold text-white sm:flex-none sm:px-7"><CalendarCheck size={17} aria-hidden /> {t("Book now", "احجز الآن")}</Link>
      {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="flex min-h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#128c4b] px-4 text-sm font-bold text-white sm:flex-none sm:px-6"><MessageCircle size={17} aria-hidden /> {t("WhatsApp", "واتساب")}</a>}
      {phone && <a href={phone} className="flex min-h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-card-border bg-card px-4 text-sm font-bold text-text sm:flex-none sm:px-6"><Phone size={17} aria-hidden /> {t("Call", "اتصل")}</a>}
    </>
  );
  const h2 = "text-xl font-bold text-text sm:text-2xl";
  const crumbs = (
    <nav aria-label={t("Breadcrumb", "مسار الصفحة")} className="text-xs text-text-muted">
      <ol className="flex flex-wrap items-center gap-1">
        {breadcrumbs(page).map((c, i, all) => (
          <li key={c.href} className="flex items-center gap-1">
            {i < all.length - 1 ? <Link href={c.href} className="hover:text-accent-2">{t(c.en, c.ar)}</Link> : <span aria-current="page" className="text-text">{t(c.en, c.ar)}</span>}
            {i < all.length - 1 && <ChevronRight size={13} aria-hidden className="rtl:rotate-180" />}
          </li>
        ))}
      </ol>
    </nav>
  );

  // Not published yet: the name, that it is coming, and how to ask. No services, facts or promises.
  if (page.pending) {
    return (
      <div className="flex min-h-screen flex-col pb-20 sm:pb-0">
        {banner && <div className="bg-amber-400 px-4 py-2 text-center text-xs font-semibold text-black">{banner}</div>}
        <MarketingNav />
        <main className="mx-auto w-full max-w-2xl flex-1 px-5 pb-12 pt-5">
          {/* The list of areas and the emirate's list may not exist yet, so only pages that surely do are linked. */}
          <p className="text-xs text-text-muted"><Link href="/" className="hover:text-accent-2">{t("Home", "الرئيسية")}</Link></p>
          <h1 className="mt-6 text-3xl font-extrabold leading-tight text-text sm:text-4xl">{t(`${page.nameEn}, ${page.emirate.nameEn}`, `${page.nameAr}، ${page.emirate.nameAr}`)}</h1>
          <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-card-border bg-card px-4 py-1.5 text-sm font-medium text-text">
            <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${TONE.soon}`} /> {t(COVERAGE_TEXT.soon.en, COVERAGE_TEXT.soon.ar)}
          </p>
          <p className="mt-4 text-base leading-relaxed text-text-muted">{t(`We are preparing the page for ${page.nameEn}. Send us your request and we will confirm whether we can visit your address.`, `نجهّز صفحة ${page.nameAr}. أرسل طلبك وسنؤكد لك إن كنا نستطيع زيارة عنوانك.`)}</p>
          <div className="mt-6 hidden flex-wrap gap-3 sm:flex">{buttons}</div>
          {page.emirate.pageSlug && <p className="mt-8"><Link href={`/${page.emirate.pageSlug}`} className="text-sm font-semibold text-accent-2 underline underline-offset-4">{t(`All our services in ${emirate}`, `كل خدماتنا في ${emirate}`)}</Link></p>}
        </main>
        <MarketingFooter />
        <div className="osta-place-bar fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-card-border bg-bg-elevated/95 p-2 backdrop-blur sm:hidden">{buttons}</div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col pb-20 sm:pb-0">
      {banner && <div className="bg-amber-400 px-4 py-2 text-center text-xs font-semibold text-black">{banner}</div>}
      <MarketingNav />
      <main className="mx-auto w-full max-w-4xl flex-1 px-5 pb-12 pt-5">
        {crumbs}

        <h1 className="mt-5 text-3xl font-extrabold leading-tight text-text sm:text-4xl">{heading}</h1>
        {x("answer") && <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-text-muted">{x("answer")}</p>}
        <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-card-border bg-card px-4 py-1.5 text-sm font-medium text-text">
          <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${TONE[page.coverage]}`} /> {t(COVERAGE_TEXT[page.coverage].en, COVERAGE_TEXT[page.coverage].ar)}
        </p>
        <div className="mt-5 hidden flex-wrap gap-3 sm:flex">{buttons}</div>
        {image && (
          // The picture is the page's largest paint, so it loads first. Its space is kept (3:2 until the real shape is known) so the text below does not jump.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} srcSet={imageSet} sizes="(min-width: 896px) 856px, calc(100vw - 2.5rem)" alt={x("imageAlt") || x("h1")} fetchPriority="high" decoding="async" className="mt-6 h-auto w-full rounded-2xl border border-card-border [aspect-ratio:auto_3/2]" />
        )}

        {x("intro") && (
          <section className="mt-10">
            <h2 className={h2}>{t(`OSTA Services in ${page.nameEn}`, `خدمات آسطا في ${page.nameAr}`)}</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-text-muted sm:text-base">{x("intro")}</p>
          </section>
        )}
        {(x("local") || facts.length > 0) && (
          <section className="mt-10">
            <h2 className={h2}>{t(`About ${page.nameEn}`, `عن ${page.nameAr}`)}</h2>
            {x("local") && <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-text-muted sm:text-base">{x("local")}</p>}
            {facts.length > 0 && <ul className="mt-3 list-disc space-y-1.5 ps-5 text-sm leading-relaxed text-text-muted sm:text-base">{facts.map((f) => <li key={f}>{f}</li>)}</ul>}
          </section>
        )}
        {page.services.length > 0 && (
          <section className="mt-10">
            <h2 className={h2}>{t(`Services in ${page.nameEn}`, `خدماتنا في ${page.nameAr}`)}</h2>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {page.services.map((s) => (
                <li key={s.slug}><Link href={`/services/${s.slug}`} className="osta-card osta-pick flex min-h-14 items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-text">{t(s.nameEn, s.nameAr)} <ChevronRight size={16} aria-hidden className="shrink-0 text-accent-2 rtl:rotate-180" /></Link></li>
              ))}
            </ul>
          </section>
        )}
        {faqs.length > 0 && (
          <section className="mt-10">
            <h2 className={h2}>{t(`Questions about ${page.nameEn}`, `أسئلة عن ${page.nameAr}`)}</h2>
            <div className="mt-3 flex flex-col gap-2">
              {faqs.map((f, i) => (
                <details key={f.q} open={i === 0} className="osta-card px-4 py-3">
                  <summary className="cursor-pointer text-sm font-semibold text-text">{f.q}</summary>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-text-muted">{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        )}

        {/* The same words on every area page, written here once. Nothing in it is a promise that differs by place. */}
        <section className="mt-10">
          <h2 className={h2}>{t("Why OSTA Services", "لماذا خدمات آسطا")}</h2>
          <ul className="mt-3 list-disc space-y-1.5 ps-5 text-sm leading-relaxed text-text-muted sm:text-base">
            <li>{t("You see the price before work starts.", "ترى السعر قبل بدء العمل.")}</li>
            <li>{t("Book without an account: send your request on WhatsApp.", "احجز دون حساب: أرسل طلبك عبر واتساب.")}</li>
            <li>{t("Support in English and Arabic.", "دعم بالعربية والإنجليزية.")}</li>
            <li><Link href="/policies" className="text-accent-2 underline underline-offset-4">{t("Our written terms and warranty policy", "شروطنا المكتوبة وسياسة الضمان")}</Link></li>
          </ul>
        </section>

        <section className="mt-10 rounded-2xl border border-card-border bg-card p-5">
          <h2 className={h2}>{t(`Book a visit in ${page.nameEn}`, `احجز زيارة في ${page.nameAr}`)}</h2>
          <div className="mt-4 flex flex-wrap gap-3">{buttons}</div>
        </section>

        <section className="mt-10" aria-label={t("Related pages", "صفحات مرتبطة")}>
          {page.compounds.length > 0 && (<><h2 className={h2}>{t(`Inside ${page.nameEn}`, `داخل ${page.nameAr}`)}</h2>{chips(page.compounds)}</>)}
          {page.nearby.length > 0 && (<div className="mt-6"><h2 className={h2}>{t("Nearby areas", "مناطق قريبة")}</h2>{chips(page.nearby)}</div>)}
          <p className="mt-6"><Link href={emirateHref} className="text-sm font-semibold text-accent-2 underline underline-offset-4">{t(`All our services in ${emirate}`, `كل خدماتنا في ${emirate}`)}</Link></p>
          {page.office && (
            <div className="osta-card mt-5 p-4 text-sm text-text-muted">
              <p className="text-xs font-semibold uppercase tracking-wide text-text-faint">{t("Nearest office", "أقرب مكتب")}</p>
              <p className="mt-1 font-semibold text-text">{t(page.office.nameEn, page.office.nameAr)}</p>
              <p className="mt-1 flex gap-2"><MapPin size={15} aria-hidden className="mt-0.5 shrink-0 text-accent-2" />{t(page.office.addressEn, page.office.addressAr)}</p>
              <p className="mt-2 flex flex-wrap gap-4">
                {page.office.phone && <a href={page.office.telHref} className="font-medium text-accent-2" dir="ltr">{page.office.phone}</a>}
                {(page.office.businessProfileUrl || page.office.mapsUrl) && <a href={page.office.businessProfileUrl || page.office.mapsUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-accent-2">{t("Open in Google Maps", "افتح في خرائط جوجل")}</a>}
              </p>
            </div>
          )}
        </section>
      </main>
      <MarketingFooter />
      {/* Phones: booking, WhatsApp and call stay within reach. */}
      <div className="osta-place-bar fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-card-border bg-bg-elevated/95 p-2 backdrop-blur sm:hidden">{buttons}</div>
    </div>
  );
}
