// Words of the booking page that the server also needs (page title, description and the questions' structured data).
import { priceRange, type PriceData } from "./bookingEstimate";

export const BOOKING_META = {
  en: {
    title: "AC Maintenance & Home Maintenance in the UAE | OSTA Services",
    description: "Book AC repair, maintenance, cleaning and home maintenance in the UAE with OSTA Services. See your estimate before you confirm.",
  },
  ar: {
    title: "صيانة المكيفات والصيانة المنزلية في الإمارات | احجز مع خدمات اسطا",
    description: "احجز صيانة أو تصليح أو تنظيف المكيفات والصيانة المنزلية في الإمارات مع خدمات اسطا. تقدير السعر قبل التأكيد ودون الحاجة إلى حساب.",
  },
};

export const fromPrice = (data: PriceData | null, slug: string): number | null => {
  const r = priceRange(data, slug);
  return r ? Math.round(r.min / 100) : null;
};

export function bookingFaq(data: PriceData | null, lang: "en" | "ar"): { q: string; a: string }[] {
  const from = fromPrice(data, "ac-preventive-maintenance");
  const t = (en: string, ar: string) => (lang === "ar" ? ar : en);
  return [
    ...(from === null ? [] : [{
      q: t("How much is AC maintenance with OSTA in the UAE?", "كم سعر صيانة المكيف في الإمارات عند أسطا؟"),
      a: t(`Preventive AC maintenance starts at AED ${from} per unit. The price depends on the emirate; extra work and spare parts are charged separately.`,
        `الصيانة الوقائية للمكيف تبدأ من ${from} درهم للمكيف الواحد. يختلف السعر حسب الإمارة، والأعمال الإضافية وقطع الغيار منفصلة.`),
    }]),
    { q: t("Is refrigerant included?", "هل يشمل السعر الفريون؟"), a: t("No. It is charged separately if the unit needs it.", "لا، يُحتسب بشكل منفصل إذا احتاج إليه الجهاز.") },
    { q: t("Do I need an account to book?", "هل أحتاج إلى إنشاء حساب للحجز؟"), a: t("No, you can book without an account.", "لا، يمكنك الحجز دون إنشاء حساب.") },
    {
      q: t("Which areas do you cover?", "ما المناطق التي تغطونها؟"),
      a: t("Selected areas across the seven emirates, including Al Ain. Please confirm coverage for your area before booking.", "مناطق مختارة في الإمارات السبع، ومنها العين. يرجى التأكد من تغطية منطقتك قبل الحجز."),
    },
  ];
}
