// Booking without an account: the choices on the form, its checks, the WhatsApp message, and where "Book" buttons lead.
// The admin checks the same rules again (src/lib/quickBooking there), so keep the two in step.

export const BOOK_PATH = "/book";

export const SERVICE_CHOICES = [
  { en: "AC Repair", ar: "تصليح مكيفات" },
  { en: "AC Maintenance", ar: "صيانة مكيفات" },
  { en: "AC Installation", ar: "تركيب مكيفات" },
  { en: "AC Cleaning", ar: "تنظيف مكيفات" },
  { en: "Duct Cleaning", ar: "تنظيف مجاري الهواء" },
  { en: "Electrical", ar: "كهرباء" },
  { en: "Plumbing", ar: "سباكة" },
  { en: "Painting", ar: "دهان" },
  { en: "Handyman", ar: "أعمال صيانة عامة" },
  { en: "Home Cleaning", ar: "تنظيف منازل" },
  { en: "Other", ar: "خدمة أخرى" },
] as const;

export const EMIRATES = [
  { en: "Dubai", ar: "دبي" },
  { en: "Abu Dhabi", ar: "أبوظبي" },
  { en: "Sharjah", ar: "الشارقة" },
  { en: "Ajman", ar: "عجمان" },
  { en: "Al Ain", ar: "العين" },
  { en: "Umm Al Quwain", ar: "أم القيوين" },
  { en: "Ras Al Khaimah", ar: "رأس الخيمة" },
  { en: "Fujairah", ar: "الفجيرة" },
] as const;

export const MAX_PHOTOS = 4;
export const MAX_PHOTO_BYTES = 650_000;

// --- where "Book" buttons lead ------------------------------------------------------------------------------------------------
const BOOKING_WORDS = /\bbook(ing)?\b|احجز|إحجز|حجز/i;
const PRICE_WORDS = /pric(e|es|ing)|cost|سعر|أسعار|اسعار/i;

// Old booking and sign-up addresses always lead to the quick form. A link to the price page does only when its button says
// "book": a button about prices still opens the prices.
export function bookingLink(url: string, label = ""): string {
  const m = /^(\/[^?#]*)(\?[^#]*)?(#.*)?$/.exec(url);
  if (!m) return url;
  const [, path, query = ""] = m;
  if (path === "/orders/new" || path === "/signup") return `${BOOK_PATH}${query}`;
  if (path === "/pricing" && BOOKING_WORDS.test(label) && !PRICE_WORDS.test(label)) return `${BOOK_PATH}${query}`;
  return url;
}

export const bookServiceLink = (slugs: string[]) =>
  slugs.length === 0 ? BOOK_PATH : slugs.length === 1 ? `${BOOK_PATH}?service=${encodeURIComponent(slugs[0])}` : `${BOOK_PATH}?services=${slugs.map(encodeURIComponent).join(",")}`;

// The emirate a page is about, from its address (/ac-services-ajman → Ajman).
export function emirateFromPath(path: string): string {
  const words = `-${path.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-`;
  return EMIRATES.find((e) => words.includes(`-${e.en.toLowerCase().replace(/ /g, "-")}-`))?.en ?? "";
}

// --- checks ---------------------------------------------------------------------------------------------------------------------
const westernDigits = (v: string) => v.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));

export function normalisePhone(raw: string): string | null {
  const typed = westernDigits(raw).replace(/[\s().-]/g, "");
  if (!/^\+?\d+$/.test(typed)) return null;
  const international = typed.startsWith("+") ? typed.slice(1) : typed.startsWith("00") ? typed.slice(2) : null;
  const digits = international ?? typed;
  const uae = /^(?:9710?|0)?(5\d{8})$/.exec(digits);
  if (uae) return `+971${uae[1]}`;
  return international !== null && /^[1-9]\d{7,14}$/.test(international) && !international.startsWith("971") ? `+${international}` : null;
}

// The digits after a fixed +971, from whatever is typed or pasted: "050 123 4567", "+971 50 123 4567" or Arabic digits.
export function uaeMobileDigits(input: string): string {
  let d = westernDigits(input).replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("971")) d = d.slice(3);
  return d.replace(/^0+/, "").slice(0, 9);
}

export function isMapsUrl(value: string): boolean {
  try {
    const u = new URL(value);
    if (u.protocol !== "https:" || u.username || u.password) return false;
    if (u.hostname === "maps.app.goo.gl") return true;
    if (u.hostname === "goo.gl") return u.pathname.startsWith("/maps");
    if (/^maps\.google\.(com|ae)$/.test(u.hostname)) return true;
    return /^(www\.)?google\.(com|ae)$/.test(u.hostname) && u.pathname.startsWith("/maps");
  } catch {
    return false;
  }
}

// "Share" in Google Maps often pastes the place's name along with the link: keep the link.
export const linkInside = (pasted: string) => /https:\/\/\S+/.exec(pasted)?.[0] ?? pasted.trim();

export type BookingForm = {
  service: string; fullName: string; phone: string; emirate: string; area: string; unit: string; address: string; mapUrl: string; details: string;
};
export type FieldKey = "service" | "fullName" | "phone" | "emirate" | "location" | "mapUrl" | "when";

export function formProblems(f: BookingForm): FieldKey[] {
  const out: FieldKey[] = [];
  if (f.service.trim().length < 2) out.push("service");
  if (f.mapUrl && !isMapsUrl(f.mapUrl)) out.push("mapUrl");
  if (!f.mapUrl && !f.address.trim() && !f.area.trim()) out.push("location");
  if (!EMIRATES.some((e) => e.en === f.emirate)) out.push("emirate");
  if (f.fullName.trim().length < 2) out.push("fullName");
  if (!normalisePhone(f.phone)) out.push("phone");
  return out;
}

// --- the WhatsApp message ---------------------------------------------------------------------------------------------------------
const WORDS = {
  en: { title: "New booking request — OSTA Services", ref: "Reference", service: "Service", name: "Name", phone: "Mobile / WhatsApp", emirate: "Emirate", area: "Area", unit: "Building / villa", address: "Address", map: "Location", details: "Problem", price: "Price shown", photos: "Photos uploaded with the request", photosLink: "Photos", photosHere: "I have photos and will send them here" },
  ar: { title: "طلب حجز جديد — خدمات آسطا", ref: "رقم الطلب", service: "الخدمة", name: "الاسم", phone: "الموبايل / واتساب", emirate: "الإمارة", area: "المنطقة", unit: "المبنى / الفيلا", address: "العنوان", map: "الموقع", details: "المشكلة", price: "السعر الظاهر", photos: "صور مرفوعة مع الطلب", photosLink: "الصور", photosHere: "عندي صور وهبعتها هنا" },
};

export function whatsappMessage(lang: "en" | "ar", f: BookingForm & { priceNote?: string }, extra: { reference: string; photos: number; photosUrl?: string }): string {
  const w = WORDS[lang];
  const emirate = EMIRATES.find((e) => e.en === f.emirate)?.[lang] ?? f.emirate;
  // Photos cannot travel inside a WhatsApp link, so a saved request sends a link to them. It is the first link in the
  // message, which is the one WhatsApp shows a picture of.
  const link = extra.photos > 0 && extra.reference && /^https?:\/\//.test(extra.photosUrl ?? "") ? extra.photosUrl! : "";
  const rows: [string, string][] = [
    [w.ref, extra.reference],
    [`${w.photosLink} (${extra.photos})`, link],
    [w.service, f.service],
    [w.name, f.fullName.trim()],
    [w.phone, normalisePhone(f.phone) ?? f.phone.trim()],
    [w.emirate, emirate],
    [w.area, f.area.trim()],
    [w.unit, f.unit.trim()],
    [w.address, f.address.trim()],
    [w.map, f.mapUrl],
    [w.details, f.details.trim()],
    [w.price, f.priceNote ?? ""],
  ];
  const lines = rows.filter(([, v]) => v).map(([k, v]) => `*${k}:* ${v}`);
  // Without a reference nothing was saved, so the customer is asked to send them in the chat.
  if (extra.photos > 0 && !link) lines.push(extra.reference ? `*${w.photos}:* ${extra.photos}` : w.photosHere);
  return `*${w.title}*\n\n${lines.join("\n")}`;
}

export const whatsappUrl = (number: string, message: string) => `https://wa.me/${number.replace(/\D/g, "") || "971568676036"}?text=${encodeURIComponent(message)}`;

// --- what the price calculator hands over to the form (this browser tab only) ----------------------------------------------------
export const PREFILL_KEY = "osta_quick_prefill";
export const LAST_PAGE_KEY = "osta_last_page";
export type Prefill = { service?: string; emirate?: string; priceNote?: string };
