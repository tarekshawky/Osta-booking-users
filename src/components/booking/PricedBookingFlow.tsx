"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ChevronDown, MapPin, Minus, Plus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { TopBar } from "@/components/TopBar";
import { useAuth } from "@/lib/auth-context";
import { useLanguage } from "@/lib/language-context";
import { useSite } from "@/lib/site-context";
import type { TranslationKey } from "@/lib/i18n";
import { api, ApiError, type PricingConfig } from "@/lib/api";
import { track } from "@/lib/analytics";
import { priceQuote, QuoteError, type Quote } from "@/lib/priceQuote";
import { ExtraServices } from "@/components/booking/ExtraServices";
import { ServicePicker } from "@/components/booking/ServicePicker";
import { SlotPicker, type SlotChoice } from "@/components/booking/SlotPicker";
import { bookingFee, extraQuote, fromPrice, hasOptions, isInspection, type ExtraLine, optionNote, optionQuestion, optionsIn, isSingleUnit, PriceDisclaimer, PriceLines, ruleInputs, typeText, workFils, ServiceNoteBox, serviceNote, unitPriceFor } from "@/components/booking/shared";
import { loadDraft, clearDraft } from "@/lib/bookingDraft";
import { availableTimes, localDateStr, msUntil, typeAllows, withinHours } from "@/lib/slots";

const BASE_STEPS = ["emirate", "service", "type", "details", "when", "contact", "review"] as const;
type StepKey = (typeof BASE_STEPS)[number] | "option";

type Service = PricingConfig["services"][number];

// A service with options gets one extra step right after the service: choosing the option (e.g. a gas weight).
const stepsFor = (s?: Service): StepKey[] => {
  const withOption = !!s && hasOptions(s) && !isInspection(s);
  const steps: StepKey[] = withOption ? ["emirate", "service", "option", "type", "details", "when", "contact", "review"] : [...BASE_STEPS];
  // "Price after inspection" and one-off prices (per visit / project / site …) have no quantity to choose.
  return s && (isInspection(s) || isSingleUnit(s)) ? steps.filter((k) => k !== "details") : steps;
};
export function PricedBookingFlow({ config }: { config: PricingConfig }) {
  const { token, customer } = useAuth();
  const router = useRouter();
  const { t, lang } = useLanguage();
  const { settings: site } = useSite();
  const ar = lang === "ar";
  const idempotencyKey = useRef(crypto.randomUUID());

  // A choice made on the public price page arrives as a draft; a stale or invalid one is ignored.
  const [draft] = useState(() => {
    const d = loadDraft();
    const svc = d && config.services.find((s) => s.id === d.serviceId);
    const ok =
      !!d && !!svc && fromPrice(svc, d.regionId) !== null &&
      (!hasOptions(svc) || optionsIn(svc, d.regionId).some((o) => o.id === d.optionId)) &&
      config.bookingTypes.some((b) => b.id === d.typeId) && d.qty >= svc.minQuantity;
    return ok ? d : null;
  });
  const [step, setStep] = useState(draft ? stepsFor(config.services.find((s) => s.id === draft.serviceId)).indexOf("when") : 0);
  const [regionId, setRegionId] = useState(draft?.regionId ?? "");
  const [serviceId, setServiceId] = useState(draft?.serviceId ?? "");
  const [typeId, setTypeId] = useState(draft?.typeId ?? "");
  const [optionId, setOptionId] = useState(draft?.optionId ?? "");
  const [qty, setQty] = useState(draft?.qty ?? 1);
  const [addOnIds, setAddOnIds] = useState<string[]>(draft?.addOnIds ?? []);
  // More services for the same visit; each becomes its own order and the booking fee is charged once.
  const [extra, setExtra] = useState<ExtraLine[]>(() =>
    (draft?.extra ?? []).filter((l) => {
      const x = config.services.find((v) => v.id === l.serviceId);
      return !!x && x.id !== draft?.serviceId && fromPrice(x, draft!.regionId) !== null && (!hasOptions(x) || isInspection(x) || optionsIn(x, draft!.regionId).some((o) => o.id === l.optionId));
    }),
  );
  const [openedAt] = useState(() => Date.now()); // "today" for the earliest bookable date
  const [dateStr, setDateStr] = useState(""); // the plain date and time fields
  const [timeStr, setTimeStr] = useState("");
  // The booking calendar. What it answered, and the time held, both belong to one set of choices (emirate, services, quantities, booking type):
  // `slotKey` below. Anything answered or held for other choices does not count.
  const slotKey = JSON.stringify([regionId, typeId, serviceId, qty, extra.map((l) => [l.serviceId, l.qty])]);
  const [calendar, setCalendar] = useState<{ key: string; managed: boolean } | null>(null);
  const [picked, setPicked] = useState<{ key: string; choice: SlotChoice } | null>(null);
  if (picked && picked.key !== slotKey) setPicked(null);
  // null while the calendar has not answered, true when a team of the calendar covers these choices (the customer picks from real times and the
  // chosen time is held for them), false when the plain date and time fields are used as before.
  const managed = calendar && calendar.key === slotKey ? calendar.managed : null;
  const slot = picked && picked.key === slotKey ? picked.choice : null;
  const scheduledAt = managed ? (slot ? `${slot.dateStr}T${slot.timeStr}` : "") : dateStr && timeStr ? `${dateStr}T${timeStr}` : "";
  const [locationUrl, setLocationUrl] = useState("");
  const [customerLanguage, setCustomerLanguage] = useState(ar ? "Arabic" : "English");
  const [notes, setNotes] = useState("");
  const [consent, setConsent] = useState(draft?.consent ?? false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // A choice carried over from the price page is used once: it is removed as soon as this booking opens, so the next
  // new booking always starts empty instead of showing the previous selection and its total.
  useEffect(() => {
    clearDraft();
  }, []);

  const name = (x: { nameEn: string; nameAr: string }) => (ar ? x.nameAr : x.nameEn);
  const aed = (fils: number) => `${(fils / 100).toFixed(2)} ${t("common.aed")}`;

  const region = config.regions.find((r) => r.id === regionId);
  const service = config.services.find((s) => s.id === serviceId);
  const type = config.bookingTypes.find((b) => b.id === typeId);
  const policy = config.visitFeePolicy;
  const policyAmount = policy ? String(policy.amountFils / 100) : "";
  const fill = (text: string) => text.replaceAll("{amount}", policyAmount);

  const unitFils = (s: Service) => fromPrice(s, regionId);
  const opts = service ? optionsIn(service, regionId) : [];
  const option = opts.find((o) => o.id === optionId);
  const steps = stepsFor(service);

  // The services of this visit, as the calendar needs them (a visit's length is the sum of its services').
  const slotLines = useMemo(
    () => (serviceId ? [{ serviceId, quantity: qty }, ...extra.map((l) => ({ serviceId: l.serviceId, quantity: isInspection(config.services.find((x) => x.id === l.serviceId)!) ? 1 : l.qty }))] : []),
    [config.services, serviceId, qty, extra],
  );
  // The time this browser is holding on the server, and the choices it was held for.
  const held = useRef<{ holdKey: string; key: string } | null>(null);
  const chooseSlot = (choice: SlotChoice | null) => {
    setPicked(choice ? { key: slotKey, choice } : null);
    if (choice) held.current = { holdKey: choice.hold.holdKey, key: slotKey };
    setError(null);
  };
  // Changing the emirate, a service, a quantity or the booking type changes what the held time was for: let it go.
  useEffect(() => {
    const h = held.current;
    if (!h || h.key === slotKey) return;
    held.current = null;
    if (token) void api.releaseSlotHold(token, h.holdKey).catch(() => {});
  }, [slotKey, token]);
  // A held time lasts a few minutes: when it runs out, send the customer back to choose again.
  useEffect(() => {
    if (!picked) return;
    const timer = setTimeout(() => {
      setPicked(null);
      setStep(steps.indexOf("when"));
      setError(t("booking.slotExpired"));
    }, msUntil(picked.choice.hold.expiresAt));
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked]);
  const availableAddOns = service ? service.addOns.filter((a) => a.prices.some((p) => p.regionId === regionId)) : [];

  const { quote, quoteError } = useMemo((): { quote: Quote | null; quoteError: boolean } => {
    if (!service || !type || !regionId) return { quote: null, quoteError: false };
    try {
      const q = priceQuote({
        unitPriceFils: unitPriceFor(service, regionId, optionId),
        quantity: qty,
        minQuantity: service.minQuantity,
        tiers: service.tiers.map((x) => ({
          ...x,
          startsAt: x.startsAt ? new Date(x.startsAt) : null,
          endsAt: x.endsAt ? new Date(x.endsAt) : null,
        })),
        bookingFeeFils: bookingFee(type, service.id, regionId),
        addOns: availableAddOns
          .filter((a) => addOnIds.includes(a.id))
          .map((a) => ({ id: a.id, priceFils: a.prices.find((p) => p.regionId === regionId)!.priceFils })),
        vat: {
          ratePercent: config.tax.vatRatePercent,
          pricesIncludeVat: service.pricesIncludeVat ?? config.tax.pricesIncludeVat,
        },
        // Minimum order (whole booking) and the emergency off-hours / holiday surcharge for the chosen time.
        minimumOrderFils: isInspection(service) ? 0 : ruleInputs(config, type.code, scheduledAt).minimumOrderFils,
        otherLinesFils: extra.reduce((sum, l) => sum + workFils(extraQuote(config, regionId, l, { typeCode: type.code, scheduledLocal: scheduledAt })), 0),
        surcharge: isInspection(service) ? null : ruleInputs(config, type.code, scheduledAt).surcharge,
      });
      return { quote: q, quoteError: false };
    } catch (e) {
      return { quote: null, quoteError: e instanceof QuoteError };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [service, type, regionId, qty, addOnIds, optionId, config.tax, scheduledAt, extra]);
  // The other services of this visit and the total of everything.
  const extraQuotes = extra.map((l) => extraQuote(config, regionId, l, { typeCode: type?.code, scheduledLocal: scheduledAt }));
  const grandTotalFils = (quote?.totalFils ?? 0) + extraQuotes.reduce((n, q) => n + (q?.totalFils ?? 0), 0);

  function slotProblem(): string | null {
    // With the booking calendar the available times (and the held one) decide; the service hours below are for the plain fields.
    if (managed === null) return t("booking.pickASlot");
    if (managed) return slot && typeAllows(slot.dateStr, slot.timeStr, type, new Date()) ? null : t("booking.pickASlot");
    if (!scheduledAt || !type) return t("booking.pastDate");
    const when = new Date(scheduledAt);
    if (isNaN(+when) || when <= new Date()) return t("booking.pastDate");
    if (!type.sameDayAllowed && when.toDateString() === new Date().toDateString()) return t("booking.sameDayNotAllowed");
    // Hours may run past midnight (10:00–01:00), so this is not a plain "between" check.
    if (!withinHours(scheduledAt.slice(11, 16), type.hoursStart, type.hoursEnd)) return `${t("booking.hours")}: ${type.hoursStart}–${type.hoursEnd}`;
    return null;
  }

  function stepProblem(): string | null {
    switch (steps[step]) {
      case "emirate": return regionId ? null : t("booking.chooseEmirate");
      case "service": return service && unitFils(service) !== null ? null : t("booking.chooseService");
      case "option": return option ? null : t("booking.optionRequired");
      case "type": return typeId ? null : t("booking.chooseType");
      case "details": return qty >= (service?.minQuantity ?? 1) && quote ? null : t("booking.priceError");
      case "when": return slotProblem();
      case "contact": return locationUrl.trim() ? null : t("booking.addressRequired");
      case "review": return consent ? null : t("booking.consentRequired");
    }
  }

  function next() {
    const problem = stepProblem();
    setError(problem);
    if (!problem) {
      if (step === 0) track("booking_started");
      setSummaryOpen(false);
      setStep((s) => Math.min(s + 1, steps.length - 1));
    }
  }

  function back() {
    setError(null);
    setSummaryOpen(false);
    setStep((s) => Math.max(0, s - 1));
  }

  function shareLocation() {
    if (!navigator.geolocation) return setError(t("newOrder.locationUnsupported"));
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocationUrl(`https://maps.google.com/?q=${pos.coords.latitude},${pos.coords.longitude}`);
        setLocating(false);
      },
      () => {
        setError(t("newOrder.locationFailed"));
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function submit() {
    const problem = stepProblem();
    if (problem || !token || !service || !type || !quote) return setError(problem);
    setError(null);

    // Opened synchronously from the click so the browser doesn't block it after the await.
    const whatsappTab = window.open("", "_blank");
    setBusy(true);
    try {
      // Only choices are sent. The server prices the order itself and ignores any total.
      const order = await api.createPricedOrder(token, {
        serviceId,
        regionId,
        bookingTypeId: typeId,
        quantity: qty,
        addOnIds,
        optionId: optionId || undefined,
        extraServices: extra.length ? extra.map((l) => ({ serviceId: l.serviceId, quantity: isInspection(config.services.find((x) => x.id === l.serviceId)!) ? 1 : l.qty, optionId: l.optionId })) : undefined,
        scheduledAt: scheduledAt || undefined,
        holdKey: managed && slot ? slot.hold.holdKey : undefined,
        locationUrl: locationUrl.trim(),
        customerLanguage,
        notes: notes.trim() || undefined,
        consent: true,
        idempotencyKey: idempotencyKey.current,
      });
      const lines = [
        "New OSTA booking request",
        `Order: ${order.number}`,
        `Service: ${service.nameEn}${option ? ` - ${option.nameEn}` : ""} x ${qty} (${region?.nameEn})`,
        ...extra.map((l) => { const s = config.services.find((x) => x.id === l.serviceId); return s ? `Also: ${s.nameEn}${isInspection(s) ? "" : ` x ${l.qty}`}` : null; }),
        `Type: ${type.nameEn}`,
        serviceNote(service, false) ? `Service note: ${serviceNote(service, false)}` : null,
        `Total: ${((order.totalFils + (order.extraOrders ?? []).reduce((n, o) => n + ((o as { totalFils?: number }).totalFils ?? 0), 0)) / 100).toFixed(2)} AED`,
        `Requested time: ${scheduledAt.replace("T", " ")}`,
        `Location: ${locationUrl}`,
        notes ? `Notes: ${notes}` : null,
        customer ? `Customer: ${customer.name} (${customer.phone})` : null,
      ].filter(Boolean);
      if (whatsappTab) whatsappTab.location.href = `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(lines.join("\n"))}`;
      track("booking_completed", { value: grandTotalFils / 100, currency: "AED" });
      clearDraft();
      setSuccess(true);
      // Several services = several orders (one each): open the list, a single service opens its order.
      setTimeout(() => router.replace(extra.length ? "/orders" : `/orders/${order.id}`), 1200);
    } catch (err) {
      whatsappTab?.close();
      // The held time ran out or no longer matches the booking: choose it again.
      if (err instanceof ApiError && (err.code === "hold_expired" || err.code === "hold_mismatch" || err.code === "slot_taken")) {
        chooseSlot(null);
        setStep(steps.indexOf("when"));
        setError(err.code === "hold_mismatch" ? t("booking.slotChanged") : err.code === "slot_taken" ? t("booking.slotTaken") : t("booking.slotExpired"));
        return;
      }
      setError(err instanceof ApiError ? err.message : t("newOrder.genericError"));
    } finally {
      setBusy(false);
    }
  }

  if (success) {
    return (
      <AppShell>
        <TopBar title={t("newOrder.title")} back />
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
          <CheckCircle2 size={48} className="text-emerald-400" />
          <p className="text-base font-semibold text-text">{t("booking.successTitle")}</p>
          <p className="text-sm text-text-muted">{t("booking.successSubtitle")}</p>
        </div>
      </AppShell>
    );
  }

  const pickCard = (selected: boolean, disabled = false) =>
    `osta-card osta-pick w-full p-4 text-start ${selected ? "osta-glow-border" : ""} ${disabled ? "opacity-45" : ""}`;
  const stepKey = steps[step];

  return (
    <AppShell>
      <TopBar title={t("newOrder.title")} back />

      <div className="px-5 pt-4">
        <p className="text-xs text-text-muted" aria-live="polite">
          {t("booking.stepOf")} {step + 1} {t("booking.of")} {steps.length} · {t(`booking.steps.${stepKey}` as TranslationKey)}
        </p>
        <div className="mt-2 flex gap-1" aria-hidden>
          {steps.map((s, i) => (
            <div key={s} className={`h-1 flex-1 rounded-full ${i <= step ? "bg-accent" : "bg-card-border"}`} />
          ))}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 px-5 py-5">
        {stepKey === "emirate" && (
          <>
            <h2 className="text-base font-semibold text-text">{t("booking.chooseEmirate")}</h2>
            <div className="grid grid-cols-2 gap-3">
              {config.regions.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    setRegionId(r.id);
                    setExtra([]);
                    setServiceId("");
                    setOptionId("");
                    setAddOnIds([]);
                    setError(null);
                  }}
                  className={pickCard(regionId === r.id)}
                >
                  <span className="text-sm font-medium text-text">{name(r)}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {stepKey === "service" && (
          <>
            <h2 className="text-base font-semibold text-text">{t("booking.chooseService")}</h2>
            {config.services.length === 0 && <p className="text-sm text-text-muted">{t("booking.noServices")}</p>}
            <ServicePicker
              services={config.services}
              regionId={regionId}
              selectedId={serviceId}
              aed={aed}
              card={pickCard}
              onPick={(s) => { setServiceId(s.id); setOptionId(""); setQty(s.minQuantity); setAddOnIds([]); setExtra((e) => e.filter((l) => l.serviceId !== s.id)); setError(null); }}
            />
            {service && unitFils(service) !== null && <ExtraServices config={config} regionId={regionId} primaryId={serviceId} lines={extra} onChange={setExtra} aed={aed} />}
          </>
        )}

        {stepKey === "option" && service && (
          <>
            <h2 className="text-base font-semibold text-text">{name(service)} · {optionQuestion(service, ar, t("booking.chooseOption"))}</h2>
            <ServiceNoteBox note={serviceNote(service, ar)} />
            {opts.map((o) => (
              <button key={o.id} type="button" onClick={() => { setOptionId(o.id); setError(null); }} className={pickCard(optionId === o.id)}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-text">{name(o)}</p>
                    {optionNote(o, ar) && <p className="mt-1 text-xs text-text-muted">{optionNote(o, ar)}</p>}
                  </div>
                  <p className="shrink-0 text-xs text-accent-2">{aed(o.priceFils)}</p>
                </div>
              </button>
            ))}
          </>
        )}

        {stepKey === "type" && (
          <>
            <h2 className="text-base font-semibold text-text">{t("booking.chooseType")}</h2>
            {config.bookingTypes.map((b) => {
              const fee = service ? bookingFee(b, service.id, regionId) : b.defaultFeeFils;
              return (
                <button key={b.id} type="button" onClick={() => { setTypeId(b.id); setError(null); }} className={pickCard(typeId === b.id)}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-text">{name(b)}</p>
                      {(ar ? b.descriptionAr : b.descriptionEn) && (
                        <p className="mt-1 text-xs text-text-muted">{typeText(ar ? b.descriptionAr : b.descriptionEn, service ? name(service) : undefined, ar ? "الخدمة" : "service")}</p>
                      )}
                      {b.hoursStart && b.hoursEnd && (
                        <p className="mt-1 text-[11px] text-text-faint">{t("booking.hours")}: {b.hoursStart}–{b.hoursEnd}</p>
                      )}
                    </div>
                    <p className="shrink-0 text-xs text-accent-2">{fee === 0 ? t("booking.noFee") : `${t("booking.fee")} ${aed(fee)}`}</p>
                  </div>
                </button>
              );
            })}
          </>
        )}

        {stepKey === "details" && service && (
          <>
            <h2 className="text-base font-semibold text-text">{name(service)}</h2>
            <ServiceNoteBox note={serviceNote(service, ar)} />
            <div className="osta-card flex items-center justify-between p-4">
              <div>
                <p className="text-sm font-medium text-text">{t("booking.quantity")}</p>
                {service.minQuantity > 1 && <p className="text-[11px] text-text-faint">{t("booking.minQty")}: {service.minQuantity}</p>}
              </div>
              <div className="flex items-center gap-4">
                <button type="button" aria-label="-" onClick={() => setQty((q) => Math.max(service.minQuantity, q - 1))} className="rounded-full border border-card-border p-2 text-text">
                  <Minus size={16} />
                </button>
                <span className="w-8 text-center text-lg font-bold text-text" aria-live="polite">{qty}</span>
                <button type="button" aria-label="+" onClick={() => setQty((q) => Math.min(500, q + 1))} className="rounded-full border border-card-border p-2 text-text">
                  <Plus size={16} />
                </button>
              </div>
            </div>
            {availableAddOns.length > 0 && (
              <div className="osta-card p-4">
                <p className="mb-2 text-sm font-medium text-text">{t("booking.addOns")}</p>
                {availableAddOns.map((a) => (
                  <label key={a.id} className="flex items-center justify-between py-1.5 text-sm text-text">
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={addOnIds.includes(a.id)}
                        onChange={(e) => setAddOnIds((ids) => (e.target.checked ? [...ids, a.id] : ids.filter((x) => x !== a.id)))}
                      />
                      {name(a)}
                    </span>
                    <span className="text-xs text-text-muted">{aed(a.prices.find((p) => p.regionId === regionId)!.priceFils)}</span>
                  </label>
                ))}
              </div>
            )}
            {quoteError && <p className="text-xs text-rose-400">{t("booking.priceError")}</p>}
          </>
        )}

        {stepKey === "when" && (
          <>
            <h2 className="text-base font-semibold text-text">{t("booking.whenTitle")}</h2>
            <SlotPicker
              token={token}
              regionId={regionId}
              lines={slotLines}
              type={type}
              value={slot}
              onChange={chooseSlot}
              onManaged={(isManaged) => setCalendar({ key: slotKey, managed: isManaged })}
              onNotice={setError}
              fallback={
                <div className="flex flex-col gap-3">
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-text-muted">{t("booking.date")}</span>
                    <input
                      type="date"
                      min={localDateStr(new Date(openedAt + (type && !type.sameDayAllowed ? 86_400_000 : 0)))}
                      value={dateStr}
                      onChange={(e) => { setDateStr(e.target.value); setTimeStr(""); setError(null); }}
                      className="osta-input rounded-xl px-3 py-3 text-sm"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-text-muted">{t("booking.time")}</span>
                    <select
                      value={timeStr}
                      disabled={!dateStr}
                      onChange={(e) => { setTimeStr(e.target.value); setError(null); }}
                      className="osta-input rounded-xl px-3 py-3 text-sm disabled:opacity-60"
                    >
                      <option value="">{dateStr ? t("booking.pickTime") : t("booking.pickDateFirst")}</option>
                      {dateStr && availableTimes(dateStr, type?.hoursStart, type?.hoursEnd).map((hhmm) => <option key={hhmm} value={hhmm}>{hhmm}</option>)}
                    </select>
                  </label>
                </div>
                {dateStr && availableTimes(dateStr, type?.hoursStart, type?.hoursEnd).length === 0 && <p className="text-xs text-amber-200">{t("booking.noTimesLeft")}</p>}
                {type?.hoursStart && type.hoursEnd && (
                  <p className="text-xs text-text-muted">{t("booking.hours")}: {type.hoursStart}–{type.hoursEnd}</p>
                )}
                <p className="rounded-xl border border-card-border p-3 text-xs text-text-muted">{t("booking.slotNote")}</p>
                </div>
              }
            />
          </>
        )}

        {stepKey === "contact" && (
          <>
            <h2 className="text-base font-semibold text-text">{t("booking.yourInfo")}</h2>
            <div className="osta-card p-4 text-sm">
              <p className="text-text-muted">{t("booking.name")}</p>
              <p className="font-medium text-text">{customer?.name}</p>
              <p className="mt-2 text-text-muted">{t("booking.phone")}</p>
              <p className="font-medium text-text" dir="ltr">{customer?.phone}</p>
            </div>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-text-muted">{t("booking.address")}</span>
              <div className="flex gap-2">
                <input
                  value={locationUrl}
                  onChange={(e) => setLocationUrl(e.target.value)}
                  placeholder={t("newOrder.locationPlaceholder")}
                  className="osta-input flex-1 rounded-xl px-3 py-3 text-sm placeholder:text-text-faint"
                />
                <button type="button" onClick={shareLocation} disabled={locating} aria-label={t("newOrder.shareLocation")} className="flex shrink-0 items-center rounded-xl border border-card-border px-3 text-accent-2 disabled:opacity-60">
                  <MapPin size={18} />
                </button>
              </div>
              {locating && <span className="text-[11px] text-text-faint">{t("newOrder.gettingLocation")}</span>}
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-text-muted">{t("newOrder.language")}</span>
              <select value={customerLanguage} onChange={(e) => setCustomerLanguage(e.target.value)} className="osta-input rounded-xl px-3 py-3 text-sm">
                <option value="English">{t("newOrder.languages.English")}</option>
                <option value="Arabic">{t("newOrder.languages.Arabic")}</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-text-muted">{t("newOrder.notes")}</span>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} placeholder={t("newOrder.notesPlaceholder")} className="osta-input rounded-xl px-3 py-3 text-sm placeholder:text-text-faint" />
            </label>
          </>
        )}

        {stepKey === "review" && service && type && (
          <>
            <h2 className="text-base font-semibold text-text">{t("booking.reviewTitle")}</h2>
            <div className="osta-card p-4 text-sm text-text">
              <p className="font-semibold">{name(service)}{option ? ` — ${name(option)}` : ""} × {qty}</p>
              <p className="text-text-muted">{region && name(region)} · {name(type)}</p>
              <p className="mt-1 text-text-muted" dir="ltr">{scheduledAt.replace("T", " ")}</p>
              <p className="mt-1 break-all text-text-muted">{locationUrl}</p>
            </div>
            <ServiceNoteBox note={serviceNote(service, ar)} />
            {quote && <PriceLines quote={quote} aed={aed} t={t} inspection={!!service && isInspection(service)} />}
            {quote && !(service && isInspection(service)) && <PriceDisclaimer text={t("booking.priceDisclaimer")} />}
            {extra.length > 0 && (
              <div className="osta-card p-4 text-sm text-text">
                <p className="mb-1 font-semibold">{t("booking.yourServices")}</p>
                {extra.map((l, i) => {
                  const s = config.services.find((x) => x.id === l.serviceId);
                  const q = extraQuotes[i];
                  return s ? (
                    <div key={l.serviceId} className="flex justify-between gap-3 py-0.5 text-text-muted">
                      <span>{name(s)}{isInspection(s) ? "" : ` × ${l.qty}`}</span>
                      <span className="shrink-0">{isInspection(s) ? t("booking.afterInspection") : q ? aed(q.totalFils) : "—"}</span>
                    </div>
                  ) : null;
                })}
                <div className="mt-1 flex justify-between border-t border-card-border pt-1 font-bold"><span>{t("booking.total")}</span><span>{aed(grandTotalFils)}</span></div>
              </div>
            )}
            <ExtraServices config={config} regionId={regionId} primaryId={serviceId} lines={extra} onChange={setExtra} aed={aed} />
            {policy && (
              <div className="osta-card p-4">
                <p className="whitespace-pre-line text-xs leading-relaxed text-text-muted">{fill(ar ? policy.textAr : policy.textEn)}</p>
                <label className="mt-3 flex items-start gap-2 text-sm text-text">
                  <input type="checkbox" className="mt-1" checked={consent} onChange={(e) => { setConsent(e.target.checked); setError(null); }} />
                  <span>{fill(ar ? policy.consentLabelAr : policy.consentLabelEn)}</span>
                </label>
              </div>
            )}
            <p className="text-[11px] text-text-faint">{t("booking.previewNote")}</p>
            <p className="text-[11px] text-text-faint">{t("newOrder.whatsappNote")}</p>
          </>
        )}

        {error && <p className="text-xs text-rose-400" role="alert">{error}</p>}
      </div>

      <div className="sticky bottom-[60px] z-10 border-t border-card-border bg-bg-elevated px-5 py-3">
        {quote && stepKey !== "review" && step >= 3 && (
          <div className="mb-3">
            <button type="button" onClick={() => setSummaryOpen((o) => !o)} className="flex w-full items-center justify-between text-sm" aria-expanded={summaryOpen}>
              <span className="text-text-muted">{t("booking.total")}</span>
              <span className="flex items-center gap-1 font-bold text-accent-2" aria-live="polite">
                {aed(grandTotalFils)} <ChevronDown size={14} className={summaryOpen ? "rotate-180" : ""} />
              </span>
            </button>
            {summaryOpen && <div className="mt-2"><PriceLines quote={quote} aed={aed} t={t} compact inspection={!!service && isInspection(service)} /></div>}
          </div>
        )}
        <div className="flex gap-3">
          {step > 0 && (
            <button type="button" onClick={back} className="rounded-xl border border-card-border px-5 py-3 text-sm font-medium text-text">
              {t("booking.back")}
            </button>
          )}
          {stepKey === "review" ? (
            <button type="button" onClick={submit} disabled={busy || !consent} className="osta-btn-primary flex-1 rounded-xl py-3 text-sm font-semibold text-white disabled:opacity-50">
              {busy ? t("newOrder.submitting") : t("booking.confirm")}
            </button>
          ) : (
            <button type="button" onClick={next} className="osta-btn-primary flex-1 rounded-xl py-3 text-sm font-semibold text-white">
              {t("booking.next")}
            </button>
          )}
        </div>
      </div>
    </AppShell>
  );
}
