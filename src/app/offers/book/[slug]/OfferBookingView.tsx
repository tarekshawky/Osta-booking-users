"use client";

import { useRef, useState, type FormEvent } from "react";
import { MessageCircle } from "lucide-react";
import Link from "@/components/LocaleLink";
import { MarketingNav } from "@/components/MarketingNav";
import { MarketingFooter } from "@/components/MarketingFooter";
import { useLanguage } from "@/lib/language-context";
import { useSite } from "@/lib/site-context";
import { whatsappHref } from "@/lib/site";
import { localizePath } from "@/lib/localePath";
import { SITE_URL } from "@/lib/siteUrl";
import { track } from "@/lib/analytics";
import { uaeMobileDigits } from "@/lib/quickBooking";
import { isUaeMobile, offerDate, offerPath, withUaeCode, offerWhatsappMessage, type FieldError, type Offer, type OfferField, type OpenOffer } from "@/lib/offerBooking";
import css from "./offer.module.css";

const TEXT = {
  ar: {
    coupon: "كوبون اسطا", until: "ساري حتى", terms: "الشروط والأحكام", agree: "قرأت الشروط والأحكام وأوافق", send: "احجز العرض", sending: "جارٍ الإرسال…", choose: "نعم",
    whatsapp: "اسأل عن العرض على واتساب", ended: "انتهى هذا العرض", soon: "لم يبدأ هذا العرض بعد", offers: "شاهد العروض الحالية",
    thanks: "تم استلام حجزك", number: "رقم الحجز", callBack: "سنتواصل معك لتأكيد الموعد.", share: "رشّح أصدقاءك بهذا الرابط", copy: "انسخ الرابط", copied: "تم النسخ", shareWa: "أرسله على واتساب",
    referredBy: "رشّحك صاحب الحجز", check: "راجع الخانات المحددة.", consent: "يجب الموافقة على الشروط والأحكام.",
    phone: "اكتب رقم موبايل إماراتي: 9 أرقام تبدأ بـ 5، مثل 50 123 4567.",
    errors: { required: "هذه الخانة مطلوبة", invalid: "القيمة غير صحيحة", too_low: "العدد أقل من الحد الأدنى", too_long: "النص طويل جداً" },
    failed: {
      terms_changed: "تم تحديث الشروط. أعد تحميل الصفحة واقرأها ثم أرسل من جديد.", self_referral: "لا يمكنك ترشيح نفسك: رقم الموبايل هو نفس رقم الحجز الذي رشّحك.",
      closed: "انتهى هذا العرض.", not_found: "هذا العرض لم يعد متاحاً.", rate_limited: "تم إرسال طلبات كثيرة. حاول لاحقاً أو راسلنا على واتساب.",
      other: "لم نتمكن من إرسال الحجز. حاول مرة أخرى أو راسلنا على واتساب.",
    },
  },
  en: {
    coupon: "OSTA coupon", until: "Valid until", terms: "Terms and conditions", agree: "I have read and agree to the terms", send: "Book this offer", sending: "Sending…", choose: "Yes",
    whatsapp: "Ask about this offer on WhatsApp", ended: "This offer has ended", soon: "This offer has not started yet", offers: "See the current offers",
    thanks: "We have your booking", number: "Booking number", callBack: "We will contact you to confirm the time.", share: "Refer your friends with this link", copy: "Copy link", copied: "Copied", shareWa: "Send it on WhatsApp",
    referredBy: "You were referred by booking", check: "Check the marked fields.", consent: "Please accept the terms and conditions.",
    phone: "Enter a UAE mobile number: 9 digits starting with 5, for example 50 123 4567.",
    errors: { required: "This field is required", invalid: "This is not valid", too_low: "Below the minimum number", too_long: "Too long" },
    failed: {
      terms_changed: "The terms have been updated. Reload the page, read them and send again.", self_referral: "You cannot refer yourself: this mobile number is the one on the booking that referred you.",
      closed: "This offer has ended.", not_found: "This offer is no longer available.", rate_limited: "Too many requests. Try again later or message us on WhatsApp.",
      other: "We could not send your booking. Please try again or message us on WhatsApp.",
    },
  },
} as const;

type Values = Record<string, string | boolean>;
const newKey = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `k-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 14)}`);

const startValues = (offer: OpenOffer, referrer: string): Values =>
  Object.fromEntries(
    offer.fields.map((f) => [
      f.key,
      f.type === "checkbox" ? false : f.key === "referrer" ? referrer : f.key === "units" && offer.minUnits > 0 ? String(offer.minUnits) : f.type === "select" ? (f.options[0]?.en ?? "") : "",
    ]),
  );

export function OfferBookingView({ offer, referrer }: { offer: Offer; referrer: string }) {
  const { lang } = useLanguage();
  const { settings } = useSite();
  const t = TEXT[lang];
  const message = offerWhatsappMessage(offer, lang);

  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav />
      <main className={css.page}>
        <div className={css.column}>
          {offer.state === "open" ? (
            <Booking offer={offer} referrer={referrer} />
          ) : (
            <div className={css.card}>
              <h1 className={css.doneTitle}>{lang === "ar" ? offer.nameAr : offer.nameEn}</h1>
              <p>{offer.state === "ended" ? t.ended : t.soon}</p>
              <Link href="/offers-promotions" className={css.button}>{t.offers}</Link>
            </div>
          )}
          {settings.whatsapp && (
            <a href={whatsappHref(settings, lang, message)} target="_blank" rel="noopener noreferrer" className={css.whatsapp}>
              <MessageCircle size={18} aria-hidden /> {t.whatsapp}
            </a>
          )}
        </div>
      </main>
      <MarketingFooter whatsappMessage={message} />
    </div>
  );
}

function Coupon({ offer }: { offer: OpenOffer }) {
  const { lang } = useLanguage();
  const t = TEXT[lang];
  const ar = lang === "ar";
  return (
    <div className={css.coupon}>
      <div className={css.top}>
        <span className={css.label}>{t.coupon}</span>
        {offer.highlight && <b className={css.figure}>{offer.highlight}</b>}
        <h1 className={css.headline}>{ar ? offer.headlineAr : offer.headlineEn}</h1>
        {(ar ? offer.subtitleAr : offer.subtitleEn) && <p>{ar ? offer.subtitleAr : offer.subtitleEn}</p>}
      </div>
      <div className={css.bottom}>
        <div className={css.barcode} aria-hidden />
        <div className={css.row}>
          <span dir="ltr">OSTA-{offer.code}</span>
          <span>{t.until} {offerDate(offer.endDate, lang)}</span>
        </div>
      </div>
    </div>
  );
}

function Booking({ offer, referrer }: { offer: OpenOffer; referrer: string }) {
  const { lang } = useLanguage();
  const t = TEXT[lang];
  const ar = lang === "ar";
  const [values, setValues] = useState<Values>(() => startValues(offer, referrer));
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState<Record<string, FieldError>>({});
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ number: string; referral: boolean } | null>(null);
  const [copied, setCopied] = useState(false);
  const key = useRef("");
  const trap = useRef<HTMLInputElement>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const wrongPhones = offer.fields.filter((f) => f.type === "tel" && values[f.key] && !isUaeMobile(String(values[f.key])));
    if (wrongPhones.length) {
      setErrors(Object.fromEntries(wrongPhones.map((f) => [f.key, "invalid" as const])));
      return setProblem(t.check);
    }
    if (!accepted) return setProblem(t.consent);
    setBusy(true);
    setProblem("");
    setErrors({});
    key.current ||= newKey();
    try {
      const res = await fetch(`/api/offers/${offer.slug}/book`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: lang, values: withUaeCode(offer.fields, values), accepted, termsVersion: offer.termsVersion, ref: referrer, idempotencyKey: key.current, website: trap.current?.value ?? "" }),
      });
      const json = (await res.json().catch(() => null)) as { data?: { number: string; referral: boolean }; error?: { code?: string; fields?: Record<string, FieldError> } } | null;
      if (res.ok && json?.data) {
        track("offer_booking_submitted", { offer: offer.code });
        setDone(json.data);
        window.scrollTo({ top: 0 });
        return;
      }
      const code = json?.error?.code ?? "";
      if (code === "validation") {
        setErrors(json?.error?.fields ?? {});
        setProblem(t.check);
      } else setProblem(code === "terms_not_accepted" ? t.consent : (t.failed[code as keyof typeof t.failed] ?? t.failed.other));
    } catch {
      setProblem(t.failed.other);
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    const link = `${SITE_URL}${localizePath(offerPath(offer.slug), lang)}?ref=${done.number}`;
    return (
      <div className={css.card} role="status">
        <h1 className={css.doneTitle}>{t.thanks}</h1>
        <p>{t.number}: <b dir="ltr">{done.number}</b></p>
        <p>{t.callBack}</p>
        {done.referral && (
          <>
            <p className={css.shareTitle}>{t.share}</p>
            <p className={css.link} dir="ltr">{link}</p>
            <button type="button" className={css.button} onClick={() => navigator.clipboard?.writeText(link).then(() => setCopied(true), () => {})}>
              {copied ? t.copied : t.copy}
            </button>
            <a className={css.whatsapp} target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`${ar ? offer.nameAr : offer.nameEn}\n${link}`)}`}>
              <MessageCircle size={18} aria-hidden /> {t.shareWa}
            </a>
          </>
        )}
      </div>
    );
  }

  const set = (name: string, value: string | boolean) => setValues((v) => ({ ...v, [name]: value }));
  const control = (f: OfferField) => {
    const common = { id: `offer-${f.key}`, name: f.key, required: f.required, "aria-invalid": errors[f.key] ? true : undefined };
    const value = String(values[f.key] ?? "");
    if (f.type === "select") {
      return (
        <select {...common} value={value} onChange={(e) => set(f.key, e.target.value)}>
          {!f.required && <option value="">—</option>}
          {f.options.map((o) => <option key={o.en} value={o.en}>{ar ? o.ar : o.en}</option>)}
        </select>
      );
    }
    // +971 is fixed in front; only digits can be typed after it (a pasted "+971 50 123 4567" or "050 123 4567" is cut down).
    if (f.type === "tel") {
      return (
        <span className={css.phone} dir="ltr">
          <span aria-hidden="true">+971</span>
          <input {...common} type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="50 123 4567" value={value} onChange={(e) => set(f.key, uaeMobileDigits(e.target.value))} />
        </span>
      );
    }
    return (
      <input
        {...common}
        type={f.type}
        value={value}
        readOnly={f.key === "referrer" && !!referrer}
        onChange={(e) => set(f.key, e.target.value)}
        {...(f.key === "name" ? { autoComplete: "name" } : {})}
        {...(f.type === "number" ? { min: f.key === "units" ? offer.minUnits || 1 : 0, inputMode: "numeric" as const } : {})}
      />
    );
  };

  return (
    <>
      <Coupon offer={offer} />
      <form className={css.form} onSubmit={submit}>
        {referrer && !offer.fields.some((f) => f.key === "referrer") && <p className={css.note}>{t.referredBy} <b dir="ltr">{referrer}</b></p>}
        {offer.fields.map((f) =>
          f.type === "checkbox" ? (
            <label key={f.key} className={css.check}>
              <input type="checkbox" name={f.key} required={f.required} checked={values[f.key] === true} onChange={(e) => set(f.key, e.target.checked)} />
              <span>{ar ? f.labelAr : f.labelEn}</span>
              {errors[f.key] && <em>{t.errors[errors[f.key]]}</em>}
            </label>
          ) : (
            <label key={f.key} className={css.field} htmlFor={`offer-${f.key}`}>
              {ar ? f.labelAr : f.labelEn}
              {control(f)}
              {errors[f.key] && <em>{f.type === "tel" && errors[f.key] === "invalid" ? t.phone : t.errors[errors[f.key]]}</em>}
            </label>
          ),
        )}
        {/* Left empty by people; programs that fill in every box give themselves away. */}
        <input ref={trap} type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className={css.trap} />
        <div className={css.terms} tabIndex={0}>
          <b>{t.terms}</b>
          <div>{ar ? offer.termsAr : offer.termsEn}</div>
        </div>
        <label className={css.check}>
          <input type="checkbox" required checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
          <span>{t.agree}</span>
        </label>
        {problem && <p className={css.problem} role="alert">{problem}</p>}
        <button type="submit" className={css.button} disabled={busy}>{busy ? t.sending : t.send}</button>
      </form>
    </>
  );
}
