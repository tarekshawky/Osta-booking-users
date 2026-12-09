"use client";

import { PREFILL_KEY, type Prefill } from "@/lib/quickBooking";
import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Minus, Plus } from "lucide-react";
import { useLanguage, useLocaleRouter } from "@/lib/language-context";
import type { TranslationKey } from "@/lib/i18n";
import type { PricingConfig } from "@/lib/api";
import { priceQuote, type Quote } from "@/lib/priceQuote";
import { track } from "@/lib/analytics";
import { ExtraServices } from "@/components/booking/ExtraServices";
import { ServicePicker } from "@/components/booking/ServicePicker";
import { bookingFee, extraQuote, fromPrice, hasOptions, isInspection, type ExtraLine, optionNote, optionQuestion, optionsIn, isSingleUnit, PriceDisclaimer, PriceLines, ruleInputs, typeText, workFils, ServiceNoteBox, serviceNote, unitLabel, unitPriceFor } from "@/components/booking/shared";

// Public, no-login price calculator: emirate -> service -> quantity -> booking type -> summary -> consent -> book.
// Prices here are a preview; the server prices the order again when it is placed.
export function BookingCalculator({ config }: { config: PricingConfig }) {
  // useSearchParams needs a Suspense boundary: "?service=<slug>" (the Book buttons) opens this with that service already chosen.
  return <Suspense fallback={null}><Calculator config={config} /></Suspense>;
}

function Calculator({ config }: { config: PricingConfig }) {
  const router = useLocaleRouter();
  // "?service=<slug>" (a Book button) or "?services=a,b,c" (the basket on the Services page) opens this with those services chosen:
  // the first is the main one, the others are added to the same visit.
  const params = useSearchParams();
  const wantedSlugs = [...new Set([params.get("service") ?? "", ...(params.get("services") ?? "").split(",")].map((x) => x.trim()).filter(Boolean))];
  const presets = wantedSlugs.map((slug) => config.services.find((s) => s.slug === slug)).filter((s): s is PricingConfig["services"][number] => !!s);
  const preset = presets[0];
  const { t, lang } = useLanguage();
  const ar = lang === "ar";

  const [regionId, setRegionId] = useState("");
  const [serviceId, setServiceId] = useState(preset?.id ?? "");
  const [typeId, setTypeId] = useState("");
  const [optionId, setOptionId] = useState("");
  const [qty, setQty] = useState(preset?.minQuantity ?? 1);
  const [addOnIds, setAddOnIds] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  // The other services of this visit (a service that needs an option is added from the picker, where the option can be chosen).
  const [extra, setExtra] = useState<ExtraLine[]>(() => presets.slice(1).filter((s) => !hasOptions(s)).map((s) => ({ serviceId: s.id, qty: s.minQuantity })));

  const name = (x: { nameEn: string; nameAr: string }) => (ar ? x.nameAr : x.nameEn);
  const aed = (fils: number) => `${(fils / 100).toFixed(2)} ${t("common.aed")}`;

  const service = config.services.find((s) => s.id === serviceId);
  const opts = service ? optionsIn(service, regionId) : [];
  const needsOption = !!service && hasOptions(service);
  const option = opts.find((o) => o.id === optionId);
  // With options, nothing below the option step is shown until one is chosen.
  const ready = !!service && (!needsOption || !!option);
  const inspection = !!service && isInspection(service); // "price after inspection": no quantity step
  const noQty = inspection || (!!service && isSingleUnit(service)); // no quantity to choose: skip that step
  const n = (needsOption ? 1 : 0) - (noQty ? 1 : 0); // later headings shift when the option step is added or the quantity step is skipped
  const type = config.bookingTypes.find((b) => b.id === typeId);
  const policy = config.visitFeePolicy;
  const fill = (text: string) => text.replaceAll("{amount}", policy ? String(policy.amountFils / 100) : "");
  const addOns = service ? service.addOns.filter((a) => a.prices.some((p) => p.regionId === regionId)) : [];

  const quote = useMemo((): Quote | null => {
    if (!service || !type || !regionId) return null;
    try {
      return priceQuote({
        unitPriceFils: unitPriceFor(service, regionId, optionId),
        quantity: qty,
        minQuantity: service.minQuantity,
        tiers: service.tiers.map((x) => ({
          ...x,
          startsAt: x.startsAt ? new Date(x.startsAt) : null,
          endsAt: x.endsAt ? new Date(x.endsAt) : null,
        })),
        bookingFeeFils: bookingFee(type, service.id, regionId),
        addOns: addOns
          .filter((a) => addOnIds.includes(a.id))
          .map((a) => ({ id: a.id, priceFils: a.prices.find((p) => p.regionId === regionId)!.priceFils })),
        vat: { ratePercent: config.tax.vatRatePercent, pricesIncludeVat: service.pricesIncludeVat ?? config.tax.pricesIncludeVat },
        // The minimum order covers the whole booking; the surcharge depends on the time, which is chosen after logging in.
        minimumOrderFils: isInspection(service) ? 0 : ruleInputs(config, type.code, undefined).minimumOrderFils,
        otherLinesFils: extra.reduce((sum, l) => sum + workFils(extraQuote(config, regionId, l)), 0),
      });
    } catch {
      return null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [service, type, regionId, qty, addOnIds, optionId, config.tax, extra]);

  const qtyLabel = service?.pricingUnit === "AC_UNIT" ? t("booking.qtyAc") : service?.pricingUnit === "ROOM" ? t("booking.qtyRoom") : t("booking.qtyUnit");
  const card = (selected: boolean, disabled = false) =>
    `osta-card osta-pick w-full p-4 text-start ${selected ? "osta-glow-border" : ""} ${disabled ? "opacity-45" : ""}`;
  const heading = (n: number, text: string) => (
    <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-text">
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-xs font-bold text-white">{n}</span>
      {text}
    </h2>
  );

  function book() {
    if (!service || !type || !quote || !consent || (needsOption && !option)) return;
    const region = config.regions.find((r) => r.id === regionId);
    const others = extra.map((l) => config.services.find((v) => v.id === l.serviceId)).filter((x) => !!x).map((x) => name(x));
    const total = quote.totalFils + extra.reduce((sum, l) => sum + (extraQuote(config, regionId, l)?.totalFils ?? 0), 0);
    const prefill: Prefill = {
      service: [name(service), ...others].join(" + ").slice(0, 120),
      emirate: region?.nameEn,
      priceNote: [`${noQty ? "" : `× ${qty} · `}${name(type)}`, inspection ? "" : aed(total)].filter(Boolean).join(" · "),
    };
    try {
      window.sessionStorage.setItem(PREFILL_KEY, JSON.stringify(prefill));
    } catch {
      // The form simply starts empty.
    }
    track("booking_started");
    router.push("/book");
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-5 pb-20">
      {service && !regionId && (
        <div className="osta-card osta-glow-border p-4">
          <p className="text-[11px] text-text-faint">{t("booking.presetService")}</p>
          <p className="text-sm font-semibold text-text">{name(service)}</p>
          {extra.length > 0 && <p className="mt-1 text-xs text-text-muted">+ {extra.map((l) => { const x = config.services.find((v) => v.id === l.serviceId); return x ? name(x) : ""; }).filter(Boolean).join(" · ")}</p>}
        </div>
      )}

      <section>
        {heading(1, t("booking.chooseEmirate"))}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {config.regions.map((r) => (
            <button
              key={r.id}
              type="button"
              aria-pressed={regionId === r.id}
              onClick={() => { setRegionId(r.id); if (!(service && fromPrice(service, r.id) !== null)) setServiceId(""); setExtra((e) => e.filter((l) => { const x = config.services.find((v) => v.id === l.serviceId); return !!x && fromPrice(x, r.id) !== null; })); setOptionId(""); setAddOnIds([]); setConsent(false); }}
              className={card(regionId === r.id)}
            >
              <span className="text-sm font-medium text-text">{name(r)}</span>
            </button>
          ))}
        </div>
      </section>

      {regionId && (
        <section>
          {heading(2, t("booking.chooseService"))}
          <ServicePicker
            services={config.services}
            regionId={regionId}
            selectedId={serviceId}
            aed={aed}
            card={card}
            onPick={(s) => { setServiceId(s.id); setOptionId(""); setQty(s.minQuantity); setAddOnIds([]); setExtra((e) => e.filter((l) => l.serviceId !== s.id)); setConsent(false); }}
          />
        </section>
      )}

      {ready && service && inspection && <ServiceNoteBox note={serviceNote(service, ar) || t("booking.inspectionNote")} />}

      {needsOption && (
        <section>
          {heading(3, optionQuestion(service!, ar, t("booking.chooseOption")))}
          <div className="flex flex-col gap-3">
            {opts.map((o) => (
              <button key={o.id} type="button" aria-pressed={optionId === o.id} onClick={() => { setOptionId(o.id); setConsent(false); }} className={card(optionId === o.id)}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-text">{name(o)}</p>
                    {optionNote(o, ar) && <p className="mt-1 text-xs text-text-muted">{optionNote(o, ar)}</p>}
                  </div>
                  <p className="shrink-0 text-xs text-accent-2">{aed(o.priceFils)}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {ready && service && !noQty && (
        <section>
          {heading(3 + n, qtyLabel)}
          {serviceNote(service, ar) && <div className="mb-3"><ServiceNoteBox note={serviceNote(service, ar)} /></div>}
          <div className="osta-card flex items-center justify-between p-4">
            <div>
              <p className="text-sm font-medium text-text">{qtyLabel}</p>
              {service.minQuantity > 1 && <p className="text-[11px] text-text-faint">{t("booking.minQty")}: {service.minQuantity}</p>}
            </div>
            <div className="flex items-center gap-4">
              <button type="button" aria-label="-" onClick={() => { setQty((q) => Math.max(service.minQuantity, q - 1)); setConsent(false); }} className="rounded-full border border-card-border p-2 text-text transition-colors hover:border-accent hover:bg-card">
                <Minus size={16} />
              </button>
              <span className="w-8 text-center text-lg font-bold text-text" aria-live="polite">{qty}</span>
              <button type="button" aria-label="+" onClick={() => { setQty((q) => Math.min(500, q + 1)); setConsent(false); }} className="rounded-full border border-card-border p-2 text-text transition-colors hover:border-accent hover:bg-card">
                <Plus size={16} />
              </button>
            </div>
          </div>
          {addOns.length > 0 && (
            <div className="osta-card mt-3 p-4">
              <p className="mb-2 text-sm font-medium text-text">{t("booking.addOns")}</p>
              {addOns.map((a) => (
                <label key={a.id} className="flex items-center justify-between py-1.5 text-sm text-text">
                  <span className="flex items-center gap-2">
                    <input type="checkbox" checked={addOnIds.includes(a.id)} onChange={(e) => { setAddOnIds((ids) => (e.target.checked ? [...ids, a.id] : ids.filter((x) => x !== a.id))); setConsent(false); }} />
                    {name(a)}
                  </span>
                  <span className="text-xs text-text-muted">{aed(a.prices.find((p) => p.regionId === regionId)!.priceFils)}</span>
                </label>
              ))}
            </div>
          )}
        </section>
      )}

      {ready && service && <ExtraServices config={config} regionId={regionId} primaryId={serviceId} lines={extra} onChange={(l) => { setExtra(l); setConsent(false); }} aed={aed} />}

      {ready && service && (
        <section>
          {heading(4 + n, t("booking.steps.type"))}
          <div className="flex flex-col gap-3">
            {config.bookingTypes.map((b) => {
              const fee = bookingFee(b, service.id, regionId);
              return (
                <button key={b.id} type="button" aria-pressed={typeId === b.id} onClick={() => { setTypeId(b.id); setConsent(false); }} className={card(typeId === b.id)}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-text">{name(b)}</p>
                      {(ar ? b.descriptionAr : b.descriptionEn) && <p className="mt-1 text-xs text-text-muted">{typeText(ar ? b.descriptionAr : b.descriptionEn, service ? name(service) : undefined, ar ? "الخدمة" : "service")}</p>}
                    </div>
                    <p className="shrink-0 text-xs text-accent-2">{fee === 0 ? t("booking.noFee") : `${t("booking.fee")} ${aed(fee)}`}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {service && type && quote && (
        <section>
          {heading(5 + n, t("booking.summaryTitle"))}
          <div className="osta-card mb-3 p-4 text-sm text-text">
            <p className="font-semibold">{name(service)}{option ? ` — ${name(option)}` : ""}{noQty ? "" : ` × ${qty}`}{!inspection && unitLabel(service, ar) ? <span className="font-normal text-text-muted"> ({unitLabel(service, ar)})</span> : null}</p>
            <p className="text-text-muted">{name(config.regions.find((r) => r.id === regionId)!)} · {name(type)}</p>
            {serviceNote(service, ar) && <div className="mt-3"><ServiceNoteBox note={serviceNote(service, ar)} /></div>}
          </div>
          <PriceLines quote={quote} aed={aed} t={t as (k: TranslationKey) => string} inspection={inspection} />
          {!inspection && <PriceDisclaimer text={t("booking.priceDisclaimer")} />}
          {!inspection && config.rules && (config.rules.offHoursPercent > 0 || config.rules.holidayPercent > 0) && <PriceDisclaimer text={t("booking.surchargeNote").replace("{off}", String(config.rules.offHoursPercent)).replace("{holiday}", String(config.rules.holidayPercent))} />}
          {extra.length > 0 && (
            <div className="osta-card mt-3 p-4 text-sm text-text">
              <p className="mb-1 font-semibold">{t("booking.yourServices")}</p>
              {extra.map((l) => {
                const x = config.services.find((v) => v.id === l.serviceId);
                const q = extraQuote(config, regionId, l);
                return x ? (
                  <div key={l.serviceId} className="flex justify-between gap-3 py-0.5 text-text-muted">
                    <span>{name(x)}{isInspection(x) ? "" : ` × ${l.qty}`}</span>
                    <span className="shrink-0">{isInspection(x) ? t("booking.afterInspection") : q ? aed(q.totalFils) : "—"}</span>
                  </div>
                ) : null;
              })}
              <div className="mt-1 flex justify-between border-t border-card-border pt-1 font-bold"><span>{t("booking.total")}</span><span>{aed(quote.totalFils + extra.reduce((sum, l) => sum + (extraQuote(config, regionId, l)?.totalFils ?? 0), 0))}</span></div>
            </div>
          )}
          {policy && (
            <div className="osta-card mt-3 p-4">
              <p className="whitespace-pre-line text-xs leading-relaxed text-text-muted">{fill(ar ? policy.textAr : policy.textEn)}</p>
              <label className="mt-3 flex items-start gap-2 text-sm text-text">
                <input type="checkbox" className="mt-1" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                <span>{fill(ar ? policy.consentLabelAr : policy.consentLabelEn)}</span>
              </label>
            </div>
          )}
          <p className="mt-3 text-[11px] text-text-faint">{t("booking.previewNote")}</p>
          <button type="button" onClick={book} disabled={!consent} className="osta-btn-primary mt-4 w-full rounded-xl py-3.5 text-sm font-semibold text-white disabled:opacity-50">
            {t("booking.bookNow")}
          </button>
          <p className="mt-2 text-center text-[11px] text-text-faint">{ar ? "من غير حساب: هتكمل بياناتك وتبعت الطلب على واتساب." : "No account needed: add your details and send the request on WhatsApp."}</p>
        </section>
      )}
    </div>
  );
}
