// An offer and its booking form, as the admin serves them. Plain functions and types, safe on the server and in the browser.
export type OfferFieldType = "text" | "tel" | "number" | "date" | "time" | "select" | "checkbox";
export type OfferField = { key: string; labelEn: string; labelAr: string; type: OfferFieldType; required: boolean; options: { en: string; ar: string }[] };

export type OfferNames = { slug: string; code: string; nameEn: string; nameAr: string; state: "open" | "not_started" | "ended" };
export type OpenOffer = OfferNames & {
  state: "open";
  highlight: string; headlineEn: string; headlineAr: string; subtitleEn: string; subtitleAr: string;
  termsEn: string; termsAr: string; termsVersion: number; endDate: string; fields: OfferField[]; referral: boolean; minUnits: number;
};
export type Offer = OpenOffer | (OfferNames & { state: "not_started" | "ended" });

export type FieldError = "required" | "invalid" | "too_low" | "too_long";

export const isOfferSlug = (v: string) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(v) && v.length <= 60;
export const offerPath = (slug: string) => `/offers/book/${slug}`;

// A mobile box holds only what is typed after +971: nine digits starting with 5.
export const isUaeMobile = (typed: string) => /^5\d{8}$/.test(typed);
export const withUaeCode = (fields: OfferField[], values: Record<string, string | boolean>) =>
  Object.fromEntries(Object.entries(values).map(([key, v]) => [key, v && fields.some((f) => f.key === key && f.type === "tel") ? `+971${v}` : v]));

// The message a WhatsApp button on an offer page starts with: it names the offer and its code.
export const offerWhatsappMessage = (offer: { code: string; nameEn: string; nameAr: string }, lang: "en" | "ar", orderNumber = "") =>
  lang === "ar"
    ? `مرحباً، أريد الاستفسار عن ${offer.nameAr} (كود العرض ${offer.code})${orderNumber ? `، رقم الحجز ${orderNumber}` : ""}`
    : `Hello, I am asking about ${offer.nameEn} (offer code ${offer.code})${orderNumber ? `, booking ${orderNumber}` : ""}`;

// "2027-03-31" -> "31 March 2027" / "٣١ مارس ٢٠٢٧" written with Western digits, as the rest of the site does.
export const offerDate = (day: string, lang: "en" | "ar") =>
  new Intl.DateTimeFormat(lang === "ar" ? "ar-AE-u-nu-latn" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
