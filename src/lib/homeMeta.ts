import type { CmsPage } from "@/lib/cms";

const DEFAULT_TITLE = "OSTA Services — AC Repair & Home Maintenance in the UAE";
const DEFAULT_DESCRIPTION =
  "Trusted AC repair, cleaning, installation, and home maintenance services across the UAE. Transparent pricing, certified technicians, same-day service, and a 14-day warranty.";

const DEFAULT_TITLE_AR = "خدمات آسطا — صيانة التكييف والصيانة المنزلية في الإمارات";
const DEFAULT_DESCRIPTION_AR =
  "خدمات موثوقة لصيانة وتنظيف وتركيب التكييف والصيانة المنزلية في كل الإمارات. أسعار واضحة وفنيون معتمدون وخدمة في نفس اليوم وضمان 14 يومًا.";

// If the editable homepage is published, its SEO fields win; otherwise the built-in values are used.
export function homeMeta(cms: CmsPage | null, lang: "en" | "ar") {
  const ar = lang === "ar";
  return {
    title: (ar && cms?.seo.titleAr) || cms?.seo.titleEn || (ar ? DEFAULT_TITLE_AR : DEFAULT_TITLE),
    description: (ar && cms?.seo.descriptionAr) || cms?.seo.descriptionEn || (ar ? DEFAULT_DESCRIPTION_AR : DEFAULT_DESCRIPTION),
  };
}

// The office whose Google figures the homepage shows.
export const homeReviewsBranch = (cms: CmsPage | null) => (cms?.blocks ?? []).map((b) => String(b.props.reviewsBranch ?? "")).find(Boolean) ?? "ajman";
