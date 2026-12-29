"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, CheckCircle2, Loader2, LocateFixed, MessageCircle, Phone, X } from "lucide-react";
import { MarketingNav } from "@/components/MarketingNav";
import { MarketingFooter } from "@/components/MarketingFooter";
import Link from "@/components/LocaleLink";
import s from "@/app/book/booking.module.css";
import { useLanguage } from "@/lib/language-context";
import { useSite } from "@/lib/site-context";
import { track } from "@/lib/analytics";
import { measureEvent } from "@/lib/measure";
import { API_BASE } from "@/lib/cms";
import { shrinkPhoto } from "@/lib/shrinkPhoto";
import { uaeLocal } from "@/lib/pricingRules";
import type { MaintenanceData, PricingConfig } from "@/lib/api";
import { AC_TYPES, TILES, appointmentProblem, estimate, pickPrices, suggestPackage, type AppointmentType, type AcType, type Choice, type PriceData, type PropertyType, type TileKey } from "@/lib/bookingEstimate";
import { bookingFaq, fromPrice } from "@/lib/bookingCopy";
import {
  EMIRATES, LAST_PAGE_KEY, MAX_PHOTOS, PREFILL_KEY, emirateFromPath, formProblems, linkInside, uaeMobileDigits, whatsappMessage, whatsappUrl,
  type BookingForm, type FieldKey, type Prefill,
} from "@/lib/quickBooking";

type Named = { en: string; ar: string };
export type BookingPreset = { tiles: TileKey[]; acType: AcType; extraSlug: string; extraName: Named | null };

type Props = {
  data: PriceData | null;
  packages: MaintenanceData | null;
  visitFee: PricingConfig["visitFeePolicy"];
  preset: BookingPreset;
  place: { emirate: string; area: string };
};

const PROPERTIES: { key: PropertyType; en: string; ar: string }[] = [
  { key: "studio", en: "Studio", ar: "استوديو" },
  { key: "apartment", en: "Apartment", ar: "شقة" },
  { key: "villa", en: "Villa", ar: "فيلا" },
  { key: "company", en: "Company", ar: "شركة" },
];

const ICONS: Record<TileKey, string> = {
  repair: "M14 6a4 4 0 00-5 5l-6 6 4 4 6-6a4 4 0 005-5l-3 3-3-3z",
  maintenance: "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM9 12l2 2 4-4",
  cleaning: "M3 5h18v8H3zM7 17v3M12 17v4M17 17v3M7 9h10",
  installation: "M3 4h18v9H3zM12 16v6M9 19l3 3 3-3",
  duct: "M4 4h16v16H4zM4 9h16M4 15h16",
  electrical: "M13 2L4 14h7l-1 8 9-12h-7z",
  plumbing: "M12 3s6 7 6 11a6 6 0 01-12 0c0-4 6-11 6-11z",
  painting: "M4 4h13v6H4zM17 7h3v6h-8v3M10 16h4v6h-4z",
  handyman: "M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2",
  home: "M3 11l9-8 9 8M6 10v10h12V10",
  other: "M12 5v14M5 12h14",
};

const PROBLEMS: Record<FieldKey, Named> = {
  service: { en: "Choose a service.", ar: "اختر الخدمة." },
  location: { en: "Share your location, or write your area and address.", ar: "شارك موقعك، أو اكتب المنطقة والعنوان." },
  mapUrl: { en: "Paste a Google Maps link, or clear this box.", ar: "الصق رابط خرائط جوجل، أو امسح الخانة." },
  emirate: { en: "Choose your emirate.", ar: "اختر الإمارة." },
  when: { en: "Check the appointment date and time.", ar: "راجع تاريخ ووقت الموعد." },
  fullName: { en: "Write your name.", ar: "اكتب اسمك." },
  phone: { en: "Write your UAE mobile number after +971, for example 50 123 4567.", ar: "اكتب رقم موبايلك الإماراتي بعد +971، مثلاً 50 123 4567." },
};

const TYPE_NAMES: Record<AppointmentType, Named> = {
  STANDARD: { en: "Standard", ar: "عادي" },
  PRIORITY: { en: "Same-day", ar: "نفس اليوم" },
  EMERGENCY: { en: "Emergency", ar: "طوارئ" },
};
const FEE_NAMES: Record<AppointmentType, Named> = {
  STANDARD: { en: "Standard booking fee", ar: "رسوم الحجز العادي" },
  PRIORITY: { en: "Same-day booking fee", ar: "رسوم الحجز في نفس اليوم" },
  EMERGENCY: { en: "Emergency booking fee", ar: "رسوم حجز الطوارئ" },
};

const pointOf = (url: string) => /[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/.exec(url);
// A random key per request, so pressing Send twice cannot make two requests.
const newKey = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `k-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 14)}`);
// How long the visitor took, for the server's robot check. Only ever read when the form is sent.
const msSince = (start: number) => Date.now() - start;
// One line of the estimate picture: the words, the figure at the other end, and whether it is in bold.
type ImageRow = [string, string, boolean];
type Sent = { number: string; url: string; type: AppointmentType; feeFils: number; totalFils: number; rows: ImageRow[] };
const SENT_KEY = "osta_booking_sent";

function readSession(key: string): string {
  try {
    return window.sessionStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

// Opening WhatsApp leaves the page. Coming back to it (or a reload) shows the sent request again, so its number and picture are not lost.
function readSent(): Sent | null {
  try {
    const visit = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (visit?.type !== "back_forward" && visit?.type !== "reload") return null;
    const { at, ...saved } = JSON.parse(readSession(SENT_KEY)) as Sent & { at: number };
    return Date.now() - at < 30 * 60_000 ? saved : null;
  } catch {
    return null;
  }
}
function keepSent(sent: Sent | null) {
  try {
    if (sent) window.sessionStorage.setItem(SENT_KEY, JSON.stringify({ ...sent, at: Date.now() }));
    else window.sessionStorage.removeItem(SENT_KEY);
  } catch {
    // Storage is off: the page still works, it only forgets after leaving.
  }
}

export function BookingStudio({ data: priceList, packages, visitFee, preset, place }: Props) {
  const { lang } = useLanguage();
  const { settings } = useSite();
  const t = (en: string, ar: string) => (lang === "ar" ? ar : en);
  const n = (v: number) => Math.round(v).toLocaleString("en-US");
  const money = (fils: number) => (lang === "ar" ? `${n(fils / 100)} درهم` : `AED ${n(fils / 100)}`);
  // Read again from the admin if the server says a price changed while the page was open.
  const [data, setData] = useState(priceList);

  const [choice, setChoice] = useState<Choice>(() => ({
    emirate: place.emirate, property: "villa", tiles: preset.tiles, acType: preset.acType, units: 2, rooms: 2, bedrooms: 3, majlis: 1, living: 1,
    maid: false, emergency: false, date: "", time: "", extra: preset.extraSlug ? { slug: preset.extraSlug } : null,
  }));
  const [typed, setTyped] = useState({ fullName: "", phone: "", area: place.area, unit: "", address: "", mapUrl: "", notes: "", company: "", trn: "", job: "" });
  const [handedName, setHandedName] = useState("");
  const [priceNote, setPriceNote] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [problems, setProblems] = useState<FieldKey[]>([]);
  const [locating, setLocating] = useState(false);
  const [notice, setNotice] = useState("");
  const [reading, setReading] = useState(false);
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState("");
  const [sent, setSent] = useState<Sent | null>(null);
  const [image, setImage] = useState("");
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
      const before = readSent();
      if (before) setSent(before);
      let handed: Prefill = {};
      try {
        handed = JSON.parse(readSession(PREFILL_KEY) || "{}") as Prefill;
        window.sessionStorage.removeItem(PREFILL_KEY);
      } catch {
        // Nothing handed over.
      }
      const emirate = EMIRATES.find((e) => e.en === handed.emirate)?.en ?? emirateFromPath(lastPage.current);
      if (typeof handed.service === "string") setHandedName(handed.service.slice(0, 120));
      if (typeof handed.priceNote === "string") setPriceNote(handed.priceNote.slice(0, 300));
      setChoice((c) => ({ ...c, emirate: c.emirate || emirate }));
    });
  }, []);

  const clear = (...fields: FieldKey[]) => {
    setProblems((p) => p.filter((k) => !fields.includes(k)));
    setFailed("");
    setImage("");
  };
  // The booking funnel in Website → Analytics. Each step is counted once, and no typed value is ever sent.
  const choose = (patch: Partial<Choice>) => {
    if (patch.tiles?.length) measureEvent("service_selected");
    if (patch.emirate) measureEvent("location_selected");
    setChoice((c) => ({ ...c, ...patch }));
    clear(...(patch.tiles ? ["service" as const] : []), ...(patch.emirate !== undefined ? ["emirate" as const] : []), ...("date" in patch || "time" in patch || "emergency" in patch ? ["when" as const] : []));
  };
  const type = (patch: Partial<typeof typed>) => {
    if (patch.area || patch.mapUrl || patch.address) measureEvent("location_selected");
    if (patch.fullName || patch.phone) measureEvent("details_filled");
    setTyped((v) => ({ ...v, ...patch }));
    clear(...(Object.keys(patch) as FieldKey[]), ...("area" in patch || "address" in patch || "mapUrl" in patch ? ["location" as const] : []));
  };

  const now = uaeLocal(new Date());
  const today = now.slice(0, 10);
  const est = estimate(data, choice, now);
  const typeFee = (code: AppointmentType) => data?.types.find((x) => x.code === code)?.defaultFeeFils ?? 0;
  const wrongWhen = appointmentProblem(choice, now);
  const whenText = wrongWhen === "past" ? t("This time has passed. Choose a later one.", "هذا الموعد قد مضى. اختر موعداً لاحقاً.") : wrongWhen === "time_needed" ? t("Choose the time: an emergency visit after hours costs more.", "اختر الساعة: زيارة الطوارئ خارج ساعات العمل أعلى سعراً.") : "";
  const tiles = TILES.filter((x) => choice.tiles.includes(x.key));
  const company = choice.property === "company";
  const extraName = preset.extraName ?? (handedName ? { en: handedName, ar: handedName } : null);
  const serviceText = [...tiles.map((x) => x.service), ...(extraName ? [extraName.en] : [])].join(" + ").slice(0, 120);
  const property = PROPERTIES.find((p) => p.key === choice.property)!;
  const emirateName = EMIRATES.find((e) => e.en === choice.emirate)?.[lang] ?? "";
  const summary = [emirateName || t("Emirate not chosen", "لم تُحدَّد الإمارة"), property[lang]].join(" · ");
  const hasTotal = est.totalFils > 0;
  const lineText = (l: (typeof est.lines)[number]) => (l.unitFils === null ? t("Priced after inspection", "السعر بعد المعاينة") : money(l.netFils));
  const usesAcType = tiles.some((x) => x.slugs && typeof x.slugs !== "string");
  const needsUnits = tiles.some((x) => x.slugs && x.key !== "duct");

  // What the request carries besides the form's own boxes: the home, the time and the estimate the visitor saw.
  function details(): string {
    const rows = [
      `${t("Property", "العقار")}: ${property[lang]}`,
      ...est.lines.map((l) => `${l.name[lang]} × ${l.quantity}: ${lineText(l)}`),
      `${t("Appointment", "نوع الموعد")}: ${TYPE_NAMES[est.type][lang]} · ${FEE_NAMES[est.type][lang]}: ${money(est.bookingFeeFils)}`,
      choice.date ? `${t("Preferred time", "الموعد المطلوب")}: ${[choice.date, choice.time].filter(Boolean).join(" ")}` : "",
      est.surchargeFils ? `${t("Timing surcharge", "رسوم الموعد")} (${est.surchargePercent}%): ${money(est.surchargeFils)}` : "",
      company && typed.company ? `${t("Company", "الشركة")}: ${typed.company}` : "",
      company && typed.trn ? `TRN: ${typed.trn}` : "",
      company && typed.job ? `${t("Job title", "المسمى الوظيفي")}: ${typed.job}` : "",
      typed.notes.trim() ? `${t("Notes", "ملاحظات")}: ${typed.notes.trim()}` : "",
    ];
    return rows.filter(Boolean).join("\n").slice(0, 1500);
  }
  const estimateNote = () => {
    const total = hasTotal ? `${t("Estimate", "السعر التقديري")}: ${money(est.totalFils)}${est.unpriced ? ` (${t("plus items priced after inspection", "بالإضافة إلى بنود تُسعَّر بعد المعاينة")})` : ""}` : "";
    return [priceNote, total].filter(Boolean).join(" · ").slice(0, 300);
  };
  const form = (): BookingForm => ({
    service: serviceText, fullName: typed.fullName, phone: typed.phone && `+971${typed.phone}`, emirate: choice.emirate, area: typed.area, unit: typed.unit, address: typed.address, mapUrl: typed.mapUrl, details: details(),
  });

  function locate() {
    if (!navigator.geolocation) return setNotice(t("This browser cannot share a location. Paste a Google Maps link or write the address.", "المتصفح لا يدعم تحديد الموقع. الصق رابط خرائط جوجل أو اكتب العنوان."));
    setLocating(true);
    setNotice("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        type({ mapUrl: `https://www.google.com/maps?q=${pos.coords.latitude.toFixed(6)},${pos.coords.longitude.toFixed(6)}` });
        setLocating(false);
      },
      () => {
        setNotice(t("We could not read your location. Paste a Google Maps link or write the address.", "تعذّر تحديد موقعك. الصق رابط خرائط جوجل أو اكتب العنوان."));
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
      else setNotice(t("One picture could not be read. Try a JPG or PNG.", "تعذّرت قراءة إحدى الصور. جرّب JPG أو PNG."));
    }
    setPhotos((p) => [...p, ...added].slice(0, MAX_PHOTOS));
    setReading(false);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (sending || reading) return;
    const body = form();
    const found: FieldKey[] = [...formProblems(body), ...(appointmentProblem(choice, uaeLocal(new Date())) ? ["when" as const] : [])];
    setProblems(found);
    if (found.length) {
      document.getElementById(`qb-${found[0]}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setSending(true);
    setFailed("");
    const withNote = { ...body, priceNote: estimateNote() };
    try {
      // Saved first, so the request is not lost if the WhatsApp message is never sent.
      const response = await fetch(`${API_BASE}/quick-bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...withNote, appointment: { emergency: choice.emergency, date: choice.date, time: choice.time }, lines: est.lines.map((l) => ({ slug: l.slug, quantity: l.quantity, name: l.name.en })), expectedTotalFils: est.totalFils, language: lang, sourcePath: lastPage.current || "/book", idempotencyKey: key.current, photos, website: trap.current?.value ?? "", elapsedMs: msSince(started.current) }),
        signal: AbortSignal.timeout(30_000),
      });
      const reply = (await response.json().catch(() => null)) as { data?: { number?: string; photosUrl?: string; quote?: { type: AppointmentType; bookingFeeFils: number; totalFils: number } }; error?: { code?: string; fields?: Record<string, string> } } | null;
      if (response.ok && reply?.data) {
        const number = reply.data.number ?? "";
        const url = whatsappUrl(settings.whatsapp, whatsappMessage(lang, withNote, { reference: number, photos: photos.length, photosUrl: reply.data.photosUrl }));
        const saved = reply.data.quote;
        const done: Sent = { number, url, type: saved?.type ?? est.type, feeFils: saved?.bookingFeeFils ?? est.bookingFeeFils, totalFils: saved?.totalFils ?? est.totalFils, rows: imageRows(number) };
        setSent(done);
        setImage("");
        keepSent(done);
        for (const done of ["service_selected", "location_selected", "details_filled"]) measureEvent(done);
        track("booking_submitted");
        window.location.assign(url);
        return;
      }
      // A price changed in the admin since the page was opened: show the new one before anything is sent.
      if (response.status === 409 && reply?.error?.code === "price_changed") {
        const fresh = (await (await fetch(`${API_BASE}/pricing/config`, { cache: "no-store", signal: AbortSignal.timeout(30_000) })).json()) as { data: PricingConfig };
        setData(pickPrices(fresh.data, preset.extraSlug ? [preset.extraSlug] : []));
        setImage("");
        setFailed("price");
        return;
      }
      if (response.status === 422 && reply?.error?.fields) {
        const named = Object.keys(reply.error.fields).filter((k): k is FieldKey => k in PROBLEMS);
        setProblems(named);
        setFailed(named.length ? "check" : "save");
      } else setFailed(response.status === 413 ? "large" : "save");
    } catch {
      setFailed("save");
    } finally {
      setSending(false);
    }
  }

  // The estimate as a picture the visitor can keep or forward. It has a booking number once the request is saved.
  function imageRows(number = ""): ImageRow[] {
    // The isolate marks keep a name or number written in the other direction in its place.
    const own = (v: string) => `\u2068${v.trim()}\u2069`;
    const rows: ImageRow[] = [["OSTA SERVICES", "", true], [`${t("Estimate", "عرض تقديري")} · ${uaeLocal(new Date()).slice(0, 10)}`, "", false]];
    if (number) rows.push([`${t("Booking number", "رقم الحجز")}: ${own(number)}`, "", true]);
    if (company && typed.company.trim()) rows.push([`${t("Company", "الشركة")}: ${own(typed.company)}`, "", false]);
    if (typed.fullName.trim()) rows.push([`${t("Name", "الاسم")}: ${own(typed.fullName)}`, "", false]);
    rows.push([summary, "", false], ["—", "", false]);
    for (const l of est.lines) rows.push([`${l.name[lang]} × ${l.quantity}`, lineText(l), false]);
    rows.push(["—", "", false]);
    if (est.discountFils) rows.push([t("Discounts", "الخصومات"), money(est.discountFils), false]);
    if (est.surchargeFils) rows.push([t("Timing surcharge", "رسوم الموعد"), money(est.surchargeFils), false]);
    rows.push([FEE_NAMES[est.type][lang], money(est.bookingFeeFils), false]);
    rows.push([t("Total", "الإجمالي"), hasTotal ? money(est.totalFils) : t("After inspection", "بعد المعاينة"), true]);
    rows.push([t("Estimate only. Spare parts and materials are extra.", "سعر تقديري. قطع الغيار والمواد غير مشمولة."), "", false], [`\u2066${settings.phone || "+971 56 867 6036"}\u2069`, "", false]);
    return rows;
  }
  function saveImage(rows: ImageRow[]) {
    const canvas = document.createElement("canvas");
    const x = canvas.getContext("2d");
    if (!x) return;
    const width = 800;
    canvas.width = width;
    canvas.height = rows.length * 46 + 60;
    x.fillStyle = "#fff";
    x.fillRect(0, 0, width, canvas.height);
    x.fillStyle = "#0B1F4D";
    const rtl = lang === "ar";
    x.direction = rtl ? "rtl" : "ltr";
    rows.forEach(([a, b, bold], i) => {
      const y = 60 + i * 46;
      x.font = `${bold ? "bold 28px" : "22px"} Cairo, system-ui, sans-serif`;
      x.textAlign = rtl ? "right" : "left";
      x.fillText(a, rtl ? width - 40 : 40, y, b ? 500 : 720);
      x.textAlign = rtl ? "left" : "right";
      x.fillText(b, rtl ? 40 : width - 40, y, 220);
    });
    setImage(canvas.toDataURL("image/png"));
  }

  const pick = suggestPackage(packages?.packages ?? [], choice);
  const cleaning = est.lines.find((l) => l.key === "cleaning");
  const separate = cleaning?.unitFils != null ? cleaning.netFils * 2 : 0;
  const saving = pick?.price ? separate - pick.price * 100 : 0;
  const lineName = (id: string) => packages?.services.find((v) => v.id === id);

  const picture = (fileName: string) =>
    image && (
      <>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt={t("Estimate image", "صورة الفاتورة")} className={s.quoteImage} />
        <a className={s.go} href={image} download={fileName}>{t("Download image", "تنزيل الصورة")}</a>
      </>
    );

  // Who the estimate is for, shown on it as it is typed. Only the boxes that are filled.
  const who = [
    { label: t("Company", "الشركة"), value: company ? typed.company : "" },
    { label: t("TRN", "الرقم الضريبي"), value: company ? typed.trn : "" },
    { label: company ? t("Contact person", "الشخص المسؤول") : t("Name", "الاسم"), value: typed.fullName },
    { label: t("Job title", "المسمى الوظيفي"), value: company ? typed.job : "" },
    { label: t("Mobile", "الهاتف"), value: typed.phone && `+971 ${typed.phone}`, dir: "ltr" },
    { label: t("Address", "العنوان"), value: [typed.area, typed.unit, typed.address].map((v) => v.trim()).filter(Boolean).join(lang === "ar" ? "، " : ", ") },
    { label: t("Location", "الموقع"), value: typed.mapUrl.trim() ? t("Map link added", "تمت إضافة رابط الخريطة") : "" },
  ].filter((row) => row.value.trim());

  const problem = (k: FieldKey) => (problems.includes(k) ? <p role="alert" className={s.error}>{PROBLEMS[k][lang]}</p> : null);
  const toggle = <K extends string>(value: K, current: K, label: string, onClick: () => void) => (
    <button key={value} type="button" aria-pressed={current === value} className={s.pick} onClick={onClick}>{label}</button>
  );
  const stepper = (label: string, field: "units" | "rooms" | "bedrooms" | "majlis" | "living", min: number) => (
    <div className={s.split}>
      <b>{label}</b>
      <div className={s.row}>
        <button type="button" className={s.pick} aria-label={t(`Fewer: ${label}`, `إنقاص: ${label}`)} onClick={() => choose({ [field]: Math.max(min, choice[field] - 1) })}>−</button>
        <b className={s.count}>{choice[field]}</b>
        <button type="button" className={s.pick} aria-label={t(`More: ${label}`, `زيادة: ${label}`)} onClick={() => choose({ [field]: Math.min(99, choice[field] + 1) })}>+</button>
      </div>
    </div>
  );
  const field = (label: string, name: keyof typeof typed, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className={s.label}>
      {label}
      <input id={`book-${name}`} value={typed[name]} onChange={(e) => type({ [name]: name === "mapUrl" ? linkInside(e.target.value) : e.target.value })} maxLength={120} {...props} />
    </label>
  );
  const point = pointOf(typed.mapUrl);
  const phone = settings.phone || "+971 56 867 6036";
  const directUrl = () => whatsappUrl(settings.whatsapp, whatsappMessage(lang, { ...form(), priceNote: estimateNote() }, { reference: "", photos: photos.length }));
  const services = [
    { name: t("AC repair", "تصليح المكيفات"), slug: "split-ac-repair", note: t("Spare parts and refrigerant are extra.", "قطع الغيار والفريون بشكل منفصل.") },
    { name: t("AC maintenance", "صيانة المكيفات"), slug: "ac-preventive-maintenance", note: t("Preventive maintenance, per unit.", "صيانة وقائية، للمكيف الواحد.") },
    { name: t("AC installation", "تركيب المكيفات"), slug: "split-ac-installation", note: t("Depends on the scope of work.", "حسب نطاق العمل.") },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav />
      <main className={s.root}>
        {sent ? (
          <section className={s.wrap} aria-live="polite">
            <div className={`${s.card} ${s.side}`} style={{ textAlign: "center", alignItems: "center" }}>
              <CheckCircle2 size={44} className={s.good} aria-hidden />
              <h1 className={s.h2}>{t("One step left", "بقيت خطوة واحدة")}</h1>
              {sent.number && <p>{t("Your booking reference", "رقم طلبك")}: <strong dir="ltr">{sent.number}</strong></p>}
              <p>{TYPE_NAMES[sent.type][lang]} · {FEE_NAMES[sent.type][lang]}: {money(sent.feeFils)}{sent.totalFils > 0 && <> · {t("Estimate", "السعر التقديري")}: <strong>{money(sent.totalFils)}</strong></>}</p>
              <p className={s.muted}>{t("WhatsApp opens with your message ready. Press Send there to confirm your request.", "سيفتح واتساب ورسالتك جاهزة. اضغط إرسال هناك لتأكيد طلبك.")}</p>
              <a href={sent.url} className={`${s.go} ${s.whatsapp}`}><MessageCircle size={18} aria-hidden /> {t("Open WhatsApp", "افتح واتساب")}</a>
              <button type="button" className={s.pick} onClick={() => saveImage(sent.rows)}>⬇ {t("Save estimate as image", "حفظ الفاتورة كصورة")}</button>
              {picture(`OSTA-${sent.number || "estimate"}.png`)}
              <button type="button" className={s.pick} onClick={() => { keepSent(null); key.current = newKey(); started.current = Date.now(); setSent(null); setPhotos([]); setImage(""); }}>{t("Book another service", "احجز خدمة أخرى")}</button>
            </div>
          </section>
        ) : (
          <>
            <div className={s.hero}>
              <div className={s.heroText}>
                <h1 className={s.title}>{t("AC Maintenance and Home Maintenance in the UAE", "صيانة المكيفات والصيانة المنزلية في الإمارات")}</h1>
                <p className={s.lead}>{t(
                  "OSTA Services repairs, maintains and installs air conditioners and handles home maintenance in Dubai, Abu Dhabi, Sharjah, Ajman, Al Ain, Umm Al Quwain, Ras Al Khaimah and Fujairah. Choose your emirate and service to see an estimate before you confirm.",
                  "تقدّم خدمات أسطا تصليح المكيفات وصيانتها وتركيبها، إضافة إلى أعمال الصيانة المنزلية، في دبي وأبوظبي والشارقة وعجمان والعين وأم القيوين ورأس الخيمة والفجيرة. اختر الإمارة والخدمة واطّلع على السعر التقديري قبل التأكيد.",
                )}</p>
                <div className={s.row}>
                  <a className={s.go} href={`tel:${phone.replace(/\s/g, "")}`}><Phone size={18} aria-hidden /> {t("Call us", "اتصل بنا")}</a>
                  <a className={`${s.go} ${s.whatsapp}`} href={whatsappUrl(settings.whatsapp, "")} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden /> {t("WhatsApp", "واتساب")}</a>
                </div>
                <p className={s.muted} style={{ marginTop: 10 }}><span className={s.live} />{t("Pick a service and see your estimate and the suitable package", "اختر خدمتك واطّلع فوراً على السعر والباقة المناسبة")}</p>
              </div>
              <div className={s.mascot}>
                <svg className={s.hud} viewBox="0 0 260 260" aria-hidden="true">
                  <circle className={s.ring1} cx="130" cy="130" r="122" stroke="#6EC6FF" strokeDasharray="4 10" />
                  <circle className={s.ring2} cx="130" cy="130" r="108" stroke="#F5821F" strokeWidth="4" strokeDasharray="150 60 40 60" />
                </svg>
                <div className={s.face}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/images/booking-mascot.webp" width={392} height={423} fetchPriority="high" alt={t("OSTA Services technician for AC and home maintenance in the UAE", "فني خدمات أسطا لصيانة المكيفات والمنازل في الإمارات")} />
                </div>
              </div>
            </div>

            <form onSubmit={submit} noValidate className={s.wrap}>
              <div className={s.form}>
                <section className={s.card} id="qb-emirate">
                  <h2>{t("1. Emirate", "١. الإمارة")}</h2>
                  <div className={s.row}>{EMIRATES.map((e) => toggle(e.en, choice.emirate, e[lang], () => choose({ emirate: e.en })))}</div>
                  {problem("emirate")}
                </section>
                <section className={s.card}>
                  <h2>{t("2. Property type", "٢. نوع العقار")}</h2>
                  <div className={s.row}>{PROPERTIES.map((p) => toggle(p.key, choice.property, p[lang], () => choose({ property: p.key })))}</div>
                </section>
                <section className={s.card} id="qb-service">
                  <h2>{t("3. Services", "٣. الخدمات")}</h2>
                  <div className={s.tiles}>
                    {TILES.map((x) => (
                      <button key={x.key} type="button" className={s.tile} aria-pressed={choice.tiles.includes(x.key)}
                        onClick={() => choose({ tiles: choice.tiles.includes(x.key) ? choice.tiles.filter((k) => k !== x.key) : [...choice.tiles, x.key] })}>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[x.key]} /></svg>
                        {x[lang]}
                      </button>
                    ))}
                  </div>
                  {extraName && <p className={s.muted}>{t("Also selected", "مختارة أيضاً")}: <b>{extraName[lang]}</b></p>}
                  {priceNote && <p className={s.muted}>{t("From the price calculator", "من حاسبة الأسعار")}: <span dir="auto">{priceNote}</span></p>}
                  {problem("service")}
                </section>

                {(needsUnits || choice.tiles.includes("duct")) && (
                  <section className={s.card}>
                    <h2>{t("Details", "التفاصيل")}</h2>
                    {needsUnits && stepper(t("Air conditioners", "عدد المكيفات"), "units", 1)}
                    {usesAcType && <div className={s.row}>{AC_TYPES.map((a) => toggle(a.key, choice.acType, a[lang], () => choose({ acType: a.key })))}</div>}
                    {choice.tiles.includes("duct") && (
                      <>
                        <b>{t("Duct cleaning is priced per room", "تنظيف الدكت يُحسب بالغرفة")}</b>
                        {choice.property === "villa" ? (
                          <>
                            {stepper(t("Bedrooms", "غرف النوم"), "bedrooms", 1)}
                            {stepper(t("Majlis", "المجلس"), "majlis", 0)}
                            {stepper(t("Living rooms", "الصالة"), "living", 0)}
                          </>
                        ) : stepper(t("Rooms", "عدد الغرف"), "rooms", 1)}
                        {(choice.property === "villa" || choice.property === "apartment") && (
                          <div className={s.row}>
                            <b>{t("Maid's room", "غرفة خادمة")}:</b>
                            <button type="button" className={s.pick} aria-pressed={choice.maid} onClick={() => choose({ maid: true })}>{t("Yes", "يوجد")}</button>
                            <button type="button" className={s.pick} aria-pressed={!choice.maid} onClick={() => choose({ maid: false })}>{t("No", "لا يوجد")}</button>
                          </div>
                        )}
                      </>
                    )}
                  </section>
                )}

                <section className={s.card}>
                  <h2>{company ? t("4. Company details", "٤. بيانات الشركة") : t("4. Your details", "٤. بياناتك")}</h2>
                  {company && (
                    <div className={s.row}>
                      {field(t("Company name", "اسم الشركة"), "company")}
                      {field(t("TRN (optional)", "الرقم الضريبي (اختياري)"), "trn", { inputMode: "numeric", maxLength: 15 })}
                      {field(t("Job title", "المسمى الوظيفي"), "job")}
                    </div>
                  )}
                  <div className={s.row}>
                    <div id="qb-fullName" style={{ flex: 1, minWidth: 140 }}>{field(company ? t("Contact person", "اسم الشخص المسؤول") : t("Name", "الاسم"), "fullName", { autoComplete: "name", maxLength: 80 })}{problem("fullName")}</div>
                    <div id="qb-phone" style={{ flex: 1, minWidth: 140 }}>
                      <label className={s.label}>
                        {t("Mobile / WhatsApp", "رقم الهاتف / واتساب")}
                        {/* +971 is fixed in front; only digits can follow it. No maxLength: a pasted number is trimmed instead of cut short. */}
                        <span className={s.uae}>
                          <span aria-hidden="true">+971</span>
                          <input id="book-phone" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="50 123 4567" value={typed.phone} onChange={(e) => type({ phone: uaeMobileDigits(e.target.value) })} />
                        </span>
                      </label>
                      {problem("phone")}
                    </div>
                  </div>
                  <div className={s.row}>
                    {field(t("Area", "المنطقة"), "area", { autoComplete: "address-level2" })}
                    {field(t("Building / villa / apartment (optional)", "المبنى / الفيلا / الشقة (اختياري)"), "unit")}
                  </div>
                  <div className={s.row}>{field(t("Address (optional)", "العنوان (اختياري)"), "address", { autoComplete: "street-address", maxLength: 300 })}</div>
                  <button type="button" className={`${s.pick} ${s.wide}`} onClick={locate} disabled={locating}>
                    {locating ? <Loader2 size={17} className="inline animate-spin" aria-hidden /> : <LocateFixed size={17} className="inline" aria-hidden />} {t("Use my current location", "استخدم موقعي الحالي")}
                  </button>
                  {point && <iframe title={t("Your location on Google Maps", "موقعك على خرائط جوجل")} src={`https://maps.google.com/maps?q=${point[1]},${point[2]}&z=16&output=embed`} loading="lazy" referrerPolicy="no-referrer" className={s.map} />}
                  <div id="qb-mapUrl" className={s.row}>{field(t("Or paste a Google Maps link (optional)", "أو الصق رابط خرائط جوجل (اختياري)"), "mapUrl", { dir: "ltr", inputMode: "url", maxLength: 500, placeholder: "https://maps.app.goo.gl/…" })}</div>
                  {problem("mapUrl")}
                  <span id="qb-location">{problem("location")}</span>
                </section>

                <section className={s.card}>
                  <h2>{t("5. Appointment", "٥. الموعد")}</h2>
                  <div className={s.row}>
                    {(["STANDARD", "PRIORITY", "EMERGENCY"] as const).filter((code) => code === "STANDARD" || data?.types.some((x) => x.code === code)).map((code) => (
                      <button key={code} type="button" className={s.pick} aria-pressed={est.type === code}
                        onClick={() => choose(
                          code === "EMERGENCY" ? { emergency: true }
                            : code === "PRIORITY" ? { emergency: false, date: today, time: choice.date === today ? choice.time : "" }
                              : { emergency: false, ...(choice.date === today ? { date: "", time: "" } : {}) },
                        )}>
                        {TYPE_NAMES[code][lang]}{typeFee(code) > 0 && <> · {t(`+${money(typeFee(code))}`, `رسوم ${money(typeFee(code))}`)}</>}
                      </button>
                    ))}
                  </div>
                  <p className={s.muted}>
                    {est.type === "STANDARD" && t("A regular appointment, with no booking fee. A visit today is a same-day booking.", "موعد عادي من غير رسوم حجز. الزيارة في نفس اليوم تُحسب حجز نفس اليوم.")}
                    {est.type === "PRIORITY" && t("A visit today.", "زيارة اليوم.")}
                    {est.type === "EMERGENCY" && data?.rules && t(`Urgent visit. Outside ${data.rules.normalStart}–${data.rules.normalEnd} the service price also goes up by ${data.rules.offHoursPercent}%.${choice.date ? "" : " With no date chosen, it is priced as a visit now."}`, `زيارة عاجلة. خارج الساعات ${data.rules.normalStart}–${data.rules.normalEnd} يزيد سعر الخدمة أيضاً ${data.rules.offHoursPercent}%.${choice.date ? "" : " من غير تاريخ، يُحسب السعر على أن الزيارة الآن."}`)}
                  </p>
                  <div id="qb-when" className={s.row}>
                    <label className={s.label}>
                      {t("Date (optional)", "التاريخ (اختياري)")}
                      <input id="book-date" type="date" min={today} value={choice.date} onChange={(e) => choose({ date: e.target.value, ...(e.target.value ? {} : { time: "" }) })} />
                    </label>
                    <label className={s.label}>
                      {t("Time (optional)", "الوقت (اختياري)")}
                      <input id="book-time" type="time" value={choice.time} disabled={!choice.date} onChange={(e) => choose({ time: e.target.value })} />
                    </label>
                  </div>
                  {whenText ? <p role="alert" className={s.error}>{whenText}</p> : problem("when")}
                  <label className={s.label}>
                    {t("Notes / what is the problem? (optional)", "ملاحظات / ما المشكلة؟ (اختياري)")}
                    <textarea id="book-notes" rows={3} maxLength={800} value={typed.notes} onChange={(e) => type({ notes: e.target.value })} />
                  </label>
                  <span className={s.muted}>{t("Photos of the problem (optional)", "صور للمشكلة (اختياري)")}</span>
                  <div className={s.photos}>
                    {photos.map((src, i) => (
                      <div key={i} className={s.photo}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={src} alt={t(`Photo ${i + 1}`, `صورة ${i + 1}`)} />
                        <button type="button" onClick={() => setPhotos((p) => p.filter((_, j) => j !== i))} aria-label={t(`Remove photo ${i + 1}`, `احذف صورة ${i + 1}`)}><X size={14} aria-hidden className="mx-auto" /></button>
                      </div>
                    ))}
                    {photos.length < MAX_PHOTOS && (
                      <label className={s.addPhoto}>
                        {reading ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Camera size={18} aria-hidden />}
                        {t("Add", "إضافة")}
                        <input id="book-photos" type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { void addPhotos(e.target.files); e.target.value = ""; }} />
                      </label>
                    )}
                  </div>
                </section>
                {/* A box people never see; programs that fill every box give themselves away. */}
                <input ref={trap} name="website" tabIndex={-1} autoComplete="off" aria-hidden className="pointer-events-none absolute -left-[9999px] h-0 w-0 opacity-0" />
              </div>

              <aside className={s.side}>
                <section className={`${s.card} ${s.invoice}`}>
                  <h2><span className={s.live} />{t("Your live estimate", "فاتورتك المباشرة")}</h2>
                  <div className={s.muted}>{summary}</div>
                  {who.length > 0 && (
                    <dl className={`${s.rule} ${s.who}`}>
                      {who.map((row) => (
                        <div key={row.label} className={s.split}>
                          <dt className={s.muted}>{row.label}</dt>
                          <dd dir={row.dir ?? "auto"}>{row.value}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  {!choice.emirate && <p className={s.muted}>{t("Choose your emirate to see prices.", "اختر الإمارة لعرض الأسعار.")}</p>}
                  {est.lines.map((l) => (
                    <div key={l.key} className={s.rule}>
                      <b>{l.name[lang]}</b>
                      {l.unitFils !== null && <div className={s.muted}><span dir="ltr">{l.quantity} × {money(l.unitFils)}</span></div>}
                      {l.discountFils > 0 && <div className={`${s.split} ${s.good}`}><span>{t("Discount", "الخصم")} {l.discountPercent}%</span><span>− {money(l.discountFils)}</span></div>}
                      <div className={s.split}><span>{t("Net", "الصافي")}</span><b>{lineText(l)}</b></div>
                    </div>
                  ))}
                  <div className={s.rule}>
                    {est.netFils > 0 && <div className={s.split}><span>{t("Selected services", "الخدمات المختارة")}</span><span>{money(est.netFils)}</span></div>}
                    {est.discountFils > 0 && <div className={`${s.split} ${s.good}`}><span>{t("Total discounts", "إجمالي الخصومات")}</span><span>{money(est.discountFils)}</span></div>}
                    {est.topUpFils > 0 && <div className={s.split}><span>{t("Minimum order top-up", "استكمال الحد الأدنى للطلب")}</span><span>{money(est.topUpFils)}</span></div>}
                    {est.surchargeFils > 0 && <div className={s.split}><span>{t("Timing surcharge", "رسوم الموعد")} ({est.surchargePercent}%)</span><span>{money(est.surchargeFils)}</span></div>}
                    <div className={s.split}><span>{FEE_NAMES[est.type][lang]}</span><b>{money(est.bookingFeeFils)}</b></div>
                    {est.vatFils > 0 && <div className={s.split}><span>{t("VAT", "الضريبة")}</span><span>{money(est.vatFils)}</span></div>}
                  </div>
                  <div className={s.total} role="status">{hasTotal ? money(est.totalFils) : "—"}</div>
                  {hasTotal && est.unpriced > 0 && <p className={s.muted}>{t("Plus the items priced after inspection.", "بالإضافة إلى البنود التي تُسعَّر بعد المعاينة.")}</p>}
                  <div className={s.muted}>{t("Estimate only. Spare parts, refrigerant and extra materials are not included.", "سعر تقديري، غير شامل قطع الغيار والفريون والمواد الإضافية.")}</div>
                  {visitFee && (
                    <details className={s.muted}>
                      <summary style={{ cursor: "pointer" }}>{t(`A visit fee of AED ${n(visitFee.amountFils / 100)} may apply`, `قد تُطبق رسوم زيارة ${n(visitFee.amountFils / 100)} درهم`)}</summary>
                      <p>{lang === "ar" ? visitFee.textAr : visitFee.textEn}</p>
                    </details>
                  )}
                  {est.lines.length > 0 && <button type="button" className={`${s.pick} ${s.wide}`} onClick={() => saveImage(imageRows())}>⬇ {t("Save estimate as image", "حفظ الفاتورة كصورة")}</button>}
                  {picture("OSTA-estimate.png")}
                  {notice && <p role="status" className={s.muted}>{notice}</p>}
                  {failed && (
                    <div role="alert" className={s.error}>
                      {failed === "check" && t("Please check the marked fields.", "راجع الخانات المحددة.")}
                      {failed === "price" && (
                        <>
                          <p>{t("The price was updated while you were here. Check the new total, then send again.", "السعر تغيّر أثناء وجودك. راجع الإجمالي الجديد ثم أرسل مرة أخرى.")}</p>
                          <a href={directUrl()} className={`${s.go} ${s.whatsapp}`}>{t("Send on WhatsApp", "أرسل على واتساب")}</a>
                        </>
                      )}
                      {failed === "large" && t("The photos are too large. Remove one and try again.", "الصور كبيرة. احذف واحدة وحاول مرة أخرى.")}
                      {failed === "save" && (
                        <>
                          <p>{t("We could not save your request. Try again, or send it to us on WhatsApp.", "تعذّر حفظ طلبك. حاول مرة أخرى، أو أرسله لنا على واتساب.")}</p>
                          <a href={directUrl()} className={`${s.go} ${s.whatsapp}`}>{t("Send on WhatsApp", "أرسل على واتساب")}</a>
                        </>
                      )}
                    </div>
                  )}
                  {problems.length > 0 && <p role="alert" className={s.error}>{PROBLEMS[problems[0]][lang]}</p>}
                  <button type="submit" className={s.go} disabled={sending || reading}>
                    {sending ? <Loader2 size={19} className="animate-spin" aria-hidden /> : <MessageCircle size={19} aria-hidden />}
                    {sending ? t("Sending…", "جاري الإرسال…") : t("Send booking request", "إرسال طلب الحجز")}
                  </button>
                  <div className={s.muted}>{t("No account needed. We use these details only to arrange your visit.", "من غير حساب. نستخدم بياناتك لترتيب الزيارة فقط.")}</div>
                </section>

                {pick && (
                  <section className={s.card} style={{ borderColor: "#f5821f" }}>
                    <div className={s.muted}>{t("Our recommendation", "نرشّح لك")}</div>
                    <h2>{lang === "ar" ? pick.nameAr : pick.nameEn} · {money(pick.price! * 100)} {t("/ year", "/ سنة")}</h2>
                    <div className={s.muted}>{lang === "ar" ? pick.suitableAr : pick.suitableEn}</div>
                    {pick.lines.map((l) => {
                      const service = lineName(l.serviceId);
                      const quantity = lang === "ar" ? l.quantityAr : l.quantityEn;
                      return service ? <div key={l.serviceId}>✓ {lang === "ar" ? service.nameAr : service.nameEn}{quantity && quantity !== "—" ? `: ${quantity}` : ""}</div> : null;
                    })}
                    {saving > 0 && (
                      <div className={s.rule}>
                        <div className={s.split}><span>{t("Two cleanings booked separately", "تنظيف مرتين بشكل منفرد")}</span><span>{money(separate)}</span></div>
                        <div className={`${s.split} ${s.good}`}><b>{t("Estimated saving", "توفير متوقع")}</b><b>{money(saving)}</b></div>
                      </div>
                    )}
                    <Link href="/annual-home-maintenance-packages" className={s.go}>{t("See the package", "تفاصيل الباقة")}</Link>
                  </section>
                )}
                {company && (
                  <section className={s.card} style={{ borderColor: "#6ec6ff" }}>
                    <div className={s.muted}>{t("Recommended for businesses", "نرشّح للشركات")}</div>
                    <h2>{t("Annual maintenance contract (AMC)", "عقد صيانة سنوي (AMC)")}</h2>
                    <div>✓ {t("A fixed annual price per branch", "سعر سنوي ثابت لكل فرع")}</div>
                    <div>✓ {t("AC, plumbing, electrical, general maintenance and more", "تكييف وسباكة وكهرباء وصيانة عامة وغيرها")}</div>
                    <div>✓ {t("A specialist confirms the quote", "يؤكد مختص عرض السعر")}</div>
                    <Link href="/amc-calculator" className={s.go}>{t("Calculate your company contract", "احسب عقد شركتك")}</Link>
                  </section>
                )}
              </aside>
            </form>
          </>
        )}

        <section className={s.section}>
          <h2>{t("AC and home maintenance services", "خدمات صيانة المكيفات والمنازل")}</h2>
          <div className={s.grid}>
            {services.map((v) => {
              const from = fromPrice(data, v.slug);
              return (
                <div key={v.slug} className={s.card}>
                  <h3>{v.name}</h3>
                  <div>{from !== null && <>{t(`From AED ${from}.`, `يبدأ من ${from} درهم.`)} </>}{v.note}</div>
                </div>
              );
            })}
            <div className={s.card}>
              <h3>{t("Plumbing, electrical and painting", "سباكة وكهرباء ودهان")}</h3>
              <div>{t("Priced by job and may need an inspection.", "يتحدد السعر حسب المشكلة، وقد يلزم إجراء معاينة.")}</div>
            </div>
          </div>
          <p className={s.row} style={{ marginTop: 12 }}>
            <Link href="/pricing" className={s.link}>{t("All prices by emirate", "كل الأسعار حسب الإمارة")}</Link>
            <Link href="/services" className={s.link}>{t("All services", "كل الخدمات")}</Link>
            <Link href="/locations" className={s.link}>{t("Areas we serve", "المناطق التي نخدمها")}</Link>
          </p>
        </section>

        {!!packages?.packages.length && (
          <section className={s.section}>
            <h2>{t("Annual maintenance packages", "باقات الصيانة السنوية")}</h2>
            <div className={s.grid}>
              {packages.packages.map((p) => (
                <Link key={p.id} href="/annual-home-maintenance-packages" className={s.card}>
                  <h3>{lang === "ar" ? p.nameAr : p.nameEn}{p.price !== null && <> · {money(p.price * 100)}</>}</h3>
                  <div>{lang === "ar" ? p.suitableAr : p.suitableEn}</div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className={s.section}>
          <h2>{t("Why OSTA Services?", "لماذا خدمات أسطا؟")}</h2>
          <div className={s.grid}>
            <div className={s.card}><h3>{t("Clear pricing", "أسعار واضحة")}</h3><div>{t("See the estimate and its breakdown before you confirm.", "ترى التقدير وتفاصيله قبل تأكيد الحجز.")}</div></div>
            <div className={s.card}><h3>{t("Annual packages", "باقات سنوية")}</h3><div>{t("Scheduled maintenance all year for a set annual price.", "صيانة مجدولة طوال العام بسعر سنوي محدد.")}</div></div>
            <div className={s.card}><h3>{t("No account needed", "بدون حساب")}</h3><div>{t("Send your request and confirm it on WhatsApp.", "أرسل طلبك وأكّده عبر واتساب.")}</div></div>
          </div>
        </section>

        <section className={s.section}>
          <h2>{t("Frequently asked questions", "الأسئلة الشائعة")}</h2>
          <div className={s.faqList}>
            {bookingFaq(data, lang).map((f) => (
              <details key={f.q} className={`${s.card} ${s.faq}`}>
                <summary>{f.q}</summary>
                <div>{f.a}</div>
              </details>
            ))}
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
