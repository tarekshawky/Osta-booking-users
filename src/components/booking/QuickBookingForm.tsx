"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, CheckCircle2, Loader2, LocateFixed, MessageCircle, X } from "lucide-react";
import { MarketingNav } from "@/components/MarketingNav";
import { MarketingFooter } from "@/components/MarketingFooter";
import { useLanguage } from "@/lib/language-context";
import { useSite } from "@/lib/site-context";
import { track } from "@/lib/analytics";
import { measureEvent } from "@/lib/measure";
import { API_BASE } from "@/lib/cms";
import { shrinkPhoto } from "@/lib/shrinkPhoto";
import { EMIRATES, LAST_PAGE_KEY, MAX_PHOTOS, PREFILL_KEY, SERVICE_CHOICES, emirateFromPath, formProblems, linkInside, whatsappMessage, whatsappUrl, type BookingForm, type FieldKey, type Prefill, uaeMobileDigits } from "@/lib/quickBooking";

const EMPTY: BookingForm = { service: "", fullName: "", phone: "", emirate: "", area: "", unit: "", address: "", mapUrl: "", details: "" };

const PROBLEMS: Record<FieldKey, { en: string; ar: string }> = {
  service: { en: "Choose a service.", ar: "اختر الخدمة." },
  location: { en: "Share your location, or write your area or address.", ar: "شارك موقعك، أو اكتب المنطقة أو العنوان." },
  mapUrl: { en: "Paste a Google Maps link, or clear this box.", ar: "الصق رابط خرائط جوجل، أو امسح الخانة." },
  when: { en: "Check the appointment date and time.", ar: "راجع تاريخ ووقت الموعد." },
  emirate: { en: "Choose your emirate.", ar: "اختر الإمارة." },
  fullName: { en: "Write your full name.", ar: "اكتب اسمك الكامل." },
  phone: { en: "Write your UAE mobile number after +971, for example 50 123 4567.", ar: "اكتب رقم موبايلك الإماراتي بعد +971، مثلاً 50 123 4567." },
};

const pointOf = (url: string) => /[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/.exec(url);

// A random key per request, so pressing Send twice cannot make two requests.
const newKey = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `k-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 14)}`);

function readSession(key: string): string {
  try {
    return window.sessionStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

export function QuickBookingForm({ preset, place }: { preset: { en: string; ar: string } | null; place?: { emirate: string; area: string } }) {
  const { lang } = useLanguage();
  const { settings } = useSite();
  const t = (en: string, ar: string) => (lang === "ar" ? ar : en);

  const [form, setForm] = useState<BookingForm>(() => ({ ...EMPTY, service: preset?.en ?? "", emirate: place?.emirate ?? "", area: place?.area ?? "" }));
  const [priceNote, setPriceNote] = useState("");
  const [extraChoice, setExtraChoice] = useState(preset);
  const [photos, setPhotos] = useState<string[]>([]);
  const [problems, setProblems] = useState<FieldKey[]>([]);
  const [locating, setLocating] = useState(false);
  const [notice, setNotice] = useState("");
  const [reading, setReading] = useState(false);
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState("");
  const [sent, setSent] = useState<{ number: string; url: string } | null>(null);
  const started = useRef(0);
  const key = useRef("");
  const lastPage = useRef("");
  const trap = useRef<HTMLInputElement>(null);

  // What the price calculator chose, and the emirate of the page the visitor came from. Both stay in this browser tab.
  useEffect(() => {
    started.current = Date.now();
    key.current = newKey();
    lastPage.current = readSession(LAST_PAGE_KEY);
    Promise.resolve().then(() => {
      let handed: Prefill = {};
      try {
        handed = JSON.parse(readSession(PREFILL_KEY) || "{}") as Prefill;
        window.sessionStorage.removeItem(PREFILL_KEY);
      } catch {
        // Nothing handed over.
      }
      const emirate = EMIRATES.find((e) => e.en === handed.emirate)?.en ?? emirateFromPath(lastPage.current);
      const service = typeof handed.service === "string" ? handed.service.slice(0, 120) : "";
      if (service) setExtraChoice({ en: service, ar: service });
      if (typeof handed.priceNote === "string") setPriceNote(handed.priceNote.slice(0, 300));
      setForm((f) => ({ ...f, emirate: f.emirate || emirate, service: service || f.service }));
    });
  }, []);

  // The booking funnel in Website → Analytics. Each step is counted once, and no typed value is ever sent.
  const set = (patch: Partial<BookingForm>) => {
    if (patch.service) measureEvent("service_selected");
    if (patch.emirate || patch.area || patch.mapUrl || patch.address) measureEvent("location_selected");
    if (patch.fullName || patch.phone) measureEvent("details_filled");
    setForm((f) => ({ ...f, ...patch }));
    // A message goes away as soon as its field is touched.
    setProblems((p) => p.filter((k) => !(k in patch) && !(k === "location" && ("area" in patch || "address" in patch || "mapUrl" in patch))));
    setFailed("");
  };

  const choices: { en: string; ar: string }[] = [...(extraChoice && !SERVICE_CHOICES.some((c) => c.en === extraChoice.en) ? [extraChoice] : []), ...SERVICE_CHOICES];

  function locate() {
    if (!navigator.geolocation) return setNotice(t("This browser cannot share a location. Paste a Google Maps link or write the address.", "المتصفح ده مش بيقدر يشارك الموقع. الصق رابط خرائط جوجل أو اكتب العنوان."));
    setLocating(true);
    setNotice("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        set({ mapUrl: `https://www.google.com/maps?q=${pos.coords.latitude.toFixed(6)},${pos.coords.longitude.toFixed(6)}` });
        setLocating(false);
      },
      () => {
        setNotice(t("We could not read your location. Paste a Google Maps link or write the address.", "مقدرناش نقرا موقعك. الصق رابط خرائط جوجل أو اكتب العنوان."));
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 12_000 },
    );
  }

  async function addPhotos(files: FileList | null) {
    if (!files?.length) return;
    setReading(true);
    setNotice("");
    const added: string[] = [];
    for (const file of Array.from(files).slice(0, MAX_PHOTOS - photos.length)) {
      const small = await shrinkPhoto(file);
      if (small) added.push(small);
      else setNotice(t("One picture could not be read. Try a JPG or PNG.", "فيه صورة مقدرناش نقراها. جرّب JPG أو PNG."));
    }
    setPhotos((p) => [...p, ...added].slice(0, MAX_PHOTOS));
    setReading(false);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (sending || reading) return;
    const found = formProblems(form);
    setProblems(found);
    if (found.length) {
      document.getElementById(`qb-${found[0]}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setSending(true);
    setFailed("");
    const withNote = { ...form, priceNote };
    try {
      // Saved first, so the request is not lost if the WhatsApp message is never sent.
      const response = await fetch(`${API_BASE}/quick-bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...withNote, language: lang, sourcePath: lastPage.current || "/book", idempotencyKey: key.current, photos, website: trap.current?.value ?? "", elapsedMs: Date.now() - started.current }),
        signal: AbortSignal.timeout(30_000),
      });
      const body = (await response.json().catch(() => null)) as { data?: { number?: string; photosUrl?: string }; error?: { fields?: Record<string, string> } } | null;
      if (response.ok && body?.data) {
        const number = body.data.number ?? "";
        const url = whatsappUrl(settings.whatsapp, whatsappMessage(lang, withNote, { reference: number, photos: photos.length, photosUrl: body.data.photosUrl }));
        setSent({ number, url });
        for (const done of ["service_selected", "location_selected", "details_filled"]) measureEvent(done);
        track("booking_submitted");
        window.location.assign(url);
        return;
      }
      if (response.status === 422 && body?.error?.fields) {
        const named = Object.keys(body.error.fields).filter((k): k is FieldKey => k in PROBLEMS);
        setProblems(named);
        setFailed(named.length ? "check" : "save");
      } else setFailed(response.status === 413 ? "large" : "save");
    } catch {
      setFailed("save");
    } finally {
      setSending(false);
    }
  }

  function another() {
    key.current = newKey();
    started.current = Date.now();
    setForm((f) => ({ ...EMPTY, fullName: f.fullName, phone: f.phone, emirate: f.emirate }));
    setPhotos([]);
    setPriceNote("");
    setExtraChoice(null);
    setSent(null);
  }

  const problem = (k: FieldKey) => (problems.includes(k) ? <p id={`qb-${k}-error`} role="alert" className="mt-1.5 text-xs font-medium text-rose-400">{t(PROBLEMS[k].en, PROBLEMS[k].ar)}</p> : null);
  const INPUT = "osta-input mt-1 w-full rounded-xl px-4 py-3 text-base";
  const LABEL = "block text-sm font-medium text-text";
  const heading = (n: number, text: string) => (
    <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-text">
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-xs font-bold text-white">{n}</span>
      {text}
    </h2>
  );
  const optional = <span className="font-normal text-text-faint"> ({t("optional", "اختياري")})</span>;
  const point = pointOf(form.mapUrl);
  const directUrl = whatsappUrl(settings.whatsapp, whatsappMessage(lang, { ...form, priceNote }, { reference: "", photos: photos.length }));

  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav />
      <main className="mx-auto w-full max-w-xl px-4 pb-24 pt-8">
        {sent ? (
          <section className="osta-card p-6 text-center" aria-live="polite">
            <CheckCircle2 size={44} className="mx-auto text-emerald-400" aria-hidden />
            <h1 className="mt-3 text-2xl font-bold text-text">{t("One step left", "فاضل خطوة واحدة")}</h1>
            {sent.number && <p className="mt-2 text-sm text-text-muted">{t("Your booking reference", "رقم طلبك")}: <strong dir="ltr" className="text-text">{sent.number}</strong></p>}
            <p className="mt-2 text-sm leading-relaxed text-text-muted">{t("WhatsApp opens with your message ready. Press Send there to confirm your request.", "واتساب هيفتح ورسالتك جاهزة. دوس إرسال هناك علشان تأكد طلبك.")}</p>
            <a href={sent.url} className="mt-5 flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#128c4b] px-5 text-sm font-bold text-white">
              <MessageCircle size={18} aria-hidden /> {t("Open WhatsApp", "افتح واتساب")}
            </a>
            <button type="button" onClick={another} className="mt-3 min-h-11 text-sm font-medium text-accent-2 underline underline-offset-4">{t("Book another service", "احجز خدمة تانية")}</button>
          </section>
        ) : (
          <>
            <h1 className="text-center text-3xl font-extrabold text-text">{t("Book a service", "احجز خدمة")}</h1>
            <p className="mx-auto mt-2 max-w-md text-center text-sm text-text-muted">{t("No account needed. Fill this in and send it to us on WhatsApp.", "من غير حساب. املا البيانات وابعتها لنا على واتساب.")}</p>

            <form onSubmit={submit} noValidate className="mt-6 flex flex-col gap-6">
              <section id="qb-service" aria-label={t("Service", "الخدمة")}>
                {heading(1, t("Choose a service", "اختر الخدمة"))}
                <div role="radiogroup" aria-label={t("Service", "الخدمة")} className="flex flex-wrap gap-2">
                  {choices.map((c) => (
                    <button key={c.en} type="button" role="radio" aria-checked={form.service === c.en} onClick={() => set({ service: c.en })}
                      className={`osta-pick min-h-11 rounded-full border px-4 py-2 text-sm font-medium ${form.service === c.en ? "border-accent bg-accent text-white" : "border-card-border bg-card text-text"}`}>
                      {lang === "ar" ? c.ar : c.en}
                    </button>
                  ))}
                </div>
                {problem("service")}
                {priceNote && <p className="mt-2 text-xs text-text-muted">{t("From the price calculator", "من حاسبة الأسعار")}: <span dir="auto">{priceNote}</span></p>}
              </section>

              <section id="qb-location" className="osta-card p-4">
                {heading(2, t("Where are you?", "مكانك فين؟"))}
                <button type="button" onClick={locate} disabled={locating} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-accent px-4 text-sm font-semibold text-accent-2">
                  {locating ? <Loader2 size={17} className="animate-spin" aria-hidden /> : <LocateFixed size={17} aria-hidden />}
                  {t("Use my current location", "استخدم موقعي الحالي")}
                </button>
                {point && (
                  <iframe title={t("Your location on Google Maps", "موقعك على خرائط جوجل")} src={`https://maps.google.com/maps?q=${point[1]},${point[2]}&z=16&output=embed`} loading="lazy" referrerPolicy="no-referrer" className="mt-3 h-44 w-full rounded-xl border border-card-border" />
                )}
                <div id="qb-mapUrl" className="mt-3">
                  <label className={LABEL}>
                    {t("Or paste a Google Maps link", "أو الصق رابط خرائط جوجل")}
                    <input id="quick-map" dir="ltr" inputMode="url" value={form.mapUrl} onChange={(e) => set({ mapUrl: linkInside(e.target.value) })} placeholder="https://maps.app.goo.gl/…" className={INPUT} />
                  </label>
                  <a href="https://www.google.com/maps" target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-xs font-medium text-accent-2 underline underline-offset-4">{t("Open Google Maps", "افتح خرائط جوجل")}</a>
                  {problem("mapUrl")}
                </div>
                <div id="qb-emirate" className="mt-3">
                  <label className={LABEL}>
                    {t("Emirate", "الإمارة")}
                    <select value={form.emirate} onChange={(e) => set({ emirate: e.target.value })} aria-invalid={problems.includes("emirate")} className={INPUT}>
                      <option value="" className="bg-card text-text">{t("Choose…", "اختر…")}</option>
                      {EMIRATES.map((e) => <option key={e.en} value={e.en} className="bg-card text-text">{lang === "ar" ? e.ar : e.en}</option>)}
                    </select>
                  </label>
                  {problem("emirate")}
                </div>
                <label className={`${LABEL} mt-3`}>
                  {t("Area", "المنطقة")}
                  <input id="quick-area" value={form.area} onChange={(e) => set({ area: e.target.value })} maxLength={120} autoComplete="address-level2" className={INPUT} />
                </label>
                <label className={`${LABEL} mt-3`}>
                  {t("Building / villa / apartment", "المبنى / الفيلا / الشقة")}{optional}
                  <input id="quick-unit" value={form.unit} onChange={(e) => set({ unit: e.target.value })} maxLength={120} className={INPUT} />
                </label>
                <label className={`${LABEL} mt-3`}>
                  {t("Address in your own words", "العنوان بالتفصيل")}{optional}
                  <input id="quick-address" value={form.address} onChange={(e) => set({ address: e.target.value })} maxLength={300} autoComplete="street-address" className={INPUT} />
                </label>
                {problem("location")}
              </section>

              <section className="osta-card p-4">
                {heading(3, t("Your details", "بياناتك"))}
                <div id="qb-fullName">
                  <label className={LABEL}>
                    {t("Full name", "الاسم بالكامل")}
                    <input id="quick-name" value={form.fullName} onChange={(e) => set({ fullName: e.target.value })} maxLength={80} autoComplete="name" aria-invalid={problems.includes("fullName")} className={INPUT} />
                  </label>
                  {problem("fullName")}
                </div>
                <div id="qb-phone" className="mt-3">
                  <label className={LABEL}>
                    {t("Mobile / WhatsApp number", "رقم الموبايل / واتساب")}
                    <span dir="ltr" className="flex items-center gap-2">
                      <span aria-hidden="true">+971</span>
                      <input id="quick-phone" type="tel" inputMode="numeric" value={uaeMobileDigits(form.phone)} onChange={(e) => { const d = uaeMobileDigits(e.target.value); set({ phone: d && `+971${d}` }); }} autoComplete="tel-national" placeholder="50 123 4567" aria-invalid={problems.includes("phone")} className={INPUT} />
                    </span>
                  </label>
                  {problem("phone")}
                </div>
                <label className={`${LABEL} mt-3`}>
                  {t("What is the problem?", "إيه المشكلة؟")}{optional}
                  <textarea id="quick-details" value={form.details} onChange={(e) => set({ details: e.target.value })} maxLength={1500} rows={3} className={INPUT} />
                </label>

                <p className="mt-3 text-sm font-medium text-text">{t("Photos of the problem", "صور للمشكلة")}{optional}</p>
                <div className="mt-1 flex flex-wrap gap-2">
                  {photos.map((src, i) => (
                    <div key={i} className="relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt={t(`Photo ${i + 1}`, `صورة ${i + 1}`)} className="h-20 w-20 rounded-xl border border-card-border object-cover" />
                      <button type="button" onClick={() => setPhotos((p) => p.filter((_, j) => j !== i))} aria-label={t(`Remove photo ${i + 1}`, `احذف صورة ${i + 1}`)} className="absolute -end-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/80 text-white"><X size={14} aria-hidden /></button>
                    </div>
                  ))}
                  {photos.length < MAX_PHOTOS && (
                    <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-card-border text-[11px] text-text-muted focus-within:border-accent">
                      {reading ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Camera size={18} aria-hidden />}
                      {t("Add", "إضافة")}
                      <input id="quick-photos" type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { void addPhotos(e.target.files); e.target.value = ""; }} />
                    </label>
                  )}
                </div>
              </section>

              {/* A box people never see; programs that fill every box give themselves away. */}
              <input ref={trap} name="website" tabIndex={-1} autoComplete="off" aria-hidden className="pointer-events-none absolute -left-[9999px] h-0 w-0 opacity-0" />

              {notice && <p role="status" className="text-sm text-amber-300">{notice}</p>}
              {failed && (
                <div role="alert" className="rounded-xl border border-rose-400/40 bg-rose-500/10 p-4 text-sm text-rose-200">
                  {failed === "check" && t("Please check the marked fields.", "راجع الخانات المحددة.")}
                  {failed === "large" && t("The photos are too large. Remove one and try again.", "الصور كبيرة. احذف واحدة وجرّب تاني.")}
                  {failed === "save" && (
                    <>
                      <p>{t("We could not save your request. Try again, or send it to us directly on WhatsApp.", "مقدرناش نحفظ طلبك. جرّب تاني، أو ابعته لنا على واتساب مباشرة.")}</p>
                      <a href={directUrl} className="mt-3 flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#128c4b] px-4 text-sm font-bold text-white"><MessageCircle size={17} aria-hidden /> {t("Send on WhatsApp", "ابعت على واتساب")}</a>
                    </>
                  )}
                </div>
              )}

              <div>
                <button type="submit" disabled={sending || reading} className="osta-btn-primary flex min-h-14 w-full items-center justify-center gap-2 rounded-xl px-5 text-base font-bold text-white disabled:opacity-60">
                  {sending ? <Loader2 size={19} className="animate-spin" aria-hidden /> : <MessageCircle size={19} aria-hidden />}
                  {sending ? t("Sending…", "جاري الإرسال…") : t("Send Booking Request", "إرسال طلب الحجز")}
                </button>
                <p className="mt-2 text-center text-xs text-text-faint">{t("We use these details only to arrange your visit.", "بنستخدم البيانات دي بس علشان نرتّب الزيارة.")}</p>
              </div>
            </form>
          </>
        )}
      </main>
      <MarketingFooter />
    </div>
  );
}
