"use client";

import Link from "@/components/LocaleLink";
import { useMemo, useState } from "react";
import { MapPin, MessageCircle, Search } from "lucide-react";
import { useBi } from "@/components/cms/blockShared";
import { RichLine } from "@/components/cms/RichInline";
import { useLanguage } from "@/lib/language-context";
import { useSite } from "@/lib/site-context";
import { whatsappHref } from "@/lib/site";
import { COVERAGE_LABEL, finderWhatsAppText, groupByEmirate, searchPlaces } from "@/lib/areaFinder";
import type { Bi } from "@/lib/cms";
import { hasAreaPage, withOtherAreas } from "@/lib/otherAreas";
import type { PlaceRow } from "@/lib/places";
// Class names are written as s.name and become "af-name" (global rules in globals.css).
const s = new Proxy({} as Record<string, string>, { get: (_t, k) => `af-${String(k)}` });

// "Find our services in your area". Published areas, with their services, office and page, come from Website → Location Manager
// (passed in as `places`); areas without a page yet are added by name from lib/otherAreas and lead to the booking form.
export function AreaFinder({ p, places }: { p: Record<string, unknown>; places: PlaceRow[] }) {
  const bi = useBi();
  const { lang } = useLanguage();
  const { settings } = useSite();
  const ar = lang === "ar";
  const all = useMemo(() => withOtherAreas(places), [places]);
  const emirates = useMemo(() => groupByEmirate(all), [all]);
  const [emirateSlug, setEmirateSlug] = useState<string | null>(null);
  const [placePath, setPlacePath] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  if (emirates.length === 0) return null;
  const name = (x: { nameEn: string; nameAr: string }) => (ar ? x.nameAr || x.nameEn : x.nameEn || x.nameAr);
  const emirate = emirates.find((e) => e.slug === emirateSlug) ?? emirates[0];
  const place = placePath ? emirates.flatMap((e) => e.places).find((x) => x.path === placePath) ?? null : null;
  const results = searchPlaces(all, query);
  const heading = bi(p.heading as Bi);
  const subtitle = bi(p.subtitle as Bi);
  const label = (c: PlaceRow["coverage"]) => (ar ? COVERAGE_LABEL[c].ar : COVERAGE_LABEL[c].en);

  const choose = (x: PlaceRow) => { setEmirateSlug(x.emirate.slug); setPlacePath(x.path); setQuery(""); };
  const wa = place && settings.whatsapp ? whatsappHref(settings, lang, finderWhatsAppText(name(place), name(place.emirate), ar)) : "";

  return (
    <section className={s.root} aria-labelledby="area-finder-title">
      <div className={s.inner}>
        <header className={s.head}>
          <h2 id="area-finder-title" className={s.title}>{heading}</h2>
          {subtitle && <RichLine className={s.subtitle} text={subtitle} />}
          <div className={s.search}>
            <Search size={18} aria-hidden />
            <input id="area-search"
              type="search" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" enterKeyHint="search"
              placeholder={ar ? "ابحث عن منطقة أو مجمع سكني" : "Search for an area or community"}
              aria-label={ar ? "ابحث عن منطقة" : "Search for an area"}
              onKeyDown={(e) => { if (e.key === "Enter" && results[0]) { e.preventDefault(); choose(results[0]); } }}
            />
            {query.trim() && (
              <ul className={s.results} aria-label={ar ? "نتائج البحث" : "Search results"}>
                {results.length === 0 && <li className={s.none}>{ar ? "لا توجد نتائج" : "No area found"}</li>}
                {results.map((r) => (
                  <li key={r.path}>
                    <button type="button" onClick={() => choose(r)}>
                      <span className={`${s.dot} ${s[r.coverage]}`} aria-hidden />
                      <span>{name(r)}</span>
                      <small>{name(r.emirate)}</small>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </header>

        <div className={s.grid}>
          <div className={s.emirates} role="group" aria-label={ar ? "الإمارات" : "Emirates"}>
            {emirates.map((e) => (
              <button key={e.slug} type="button" aria-pressed={e.slug === emirate.slug} className={`${s.emirate} ${e.slug === emirate.slug ? s.on : ""}`} onClick={() => { setEmirateSlug(e.slug); if (place && place.emirate.slug !== e.slug) setPlacePath(null); }}>
                <span>{name(e)}</span>
                <small>{ar ? `${e.places.length} ${e.places.length === 1 ? "منطقة" : "مناطق"}` : `${e.places.length} ${e.places.length === 1 ? "area" : "areas"}`}</small>
              </button>
            ))}
          </div>

          <div className={s.areas}>
            {/* Every emirate's areas stay in the page (the other lists are only hidden), so search engines read every area link. */}
            {emirates.map((e) => (
              <div key={e.slug} hidden={e.slug !== emirate.slug} className={s.areaList} role="group" aria-label={name(e)}>
                {e.places.map((x) => (
                  <a
                    key={x.path} href={x.path} rel={hasAreaPage(x) ? undefined : "nofollow"} aria-current={x.path === placePath ? "true" : undefined} className={`${s.area} ${x.path === placePath ? s.on : ""}`}
                    onClick={(ev) => { if (ev.button === 0 && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey && !ev.altKey) { ev.preventDefault(); setPlacePath(x.path); } }}
                  >
                    <span className={`${s.dot} ${s[x.coverage]}`} aria-hidden />
                    <span>{name(x)}</span>
                  </a>
                ))}
              </div>
            ))}
            <p className={s.legend} aria-hidden>
              <span><i className={`${s.dot} ${s.active}`} />{label("active")}</span>
              <span><i className={`${s.dot} ${s.limited}`} />{label("limited")}</span>
              <span><i className={`${s.dot} ${s.soon}`} />{label("soon")}</span>
            </p>
          </div>

          <aside className={s.panel} aria-live="polite" aria-label={ar ? "تفاصيل المنطقة" : "Selected area"}>
            {!place ? (
              <p className={s.hint}><MapPin size={22} aria-hidden />{ar ? "اختر منطقة لعرض خدماتها وطريقة الحجز." : "Choose an area to see its services and how to book."}</p>
            ) : (
              <>
                <p className={s.where}>{name(place.emirate)}</p>
                <h3 className={s.areaName}>{name(place)}</h3>
                <p className={`${s.badge} ${s[place.coverage]}`}><span className={`${s.dot} ${s[place.coverage]}`} aria-hidden />{label(place.coverage)}</p>
                {(place.services?.length ?? 0) > 0 && (
                  <>
                    <h4 className={s.label}>{ar ? "الخدمات المتاحة" : "Available services"}</h4>
                    <ul className={s.services}>
                      {place.services!.map((sv) => <li key={sv.slug}><Link href={`/services/${sv.slug}`}>{name(sv)}</Link></li>)}
                    </ul>
                  </>
                )}
                {place.office && (
                  <>
                    <h4 className={s.label}>{ar ? "أقرب مكتب" : "Nearest office"}</h4>
                    <p className={s.office}><strong>{name(place.office)}</strong>{(ar ? place.office.addressAr || place.office.addressEn : place.office.addressEn || place.office.addressAr) && <span>{ar ? place.office.addressAr || place.office.addressEn : place.office.addressEn || place.office.addressAr}</span>}</p>
                  </>
                )}
                <div className={s.actions}>
                  <Link href={place.path} className={s.primary}>{hasAreaPage(place) ? (ar ? "افتح صفحة المنطقة" : "Open Area Page") : ar ? "احجز الآن" : "Book now"}</Link>
                  {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className={s.secondary}><MessageCircle size={16} aria-hidden />WhatsApp</a>}
                </div>
              </>
            )}
          </aside>
        </div>
      </div>
    </section>
  );
}
