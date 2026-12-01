// What the Mascot hero shows from the admin's own data. Nothing here is typed into the block: the plan comes from Maintenance
// packages, the price from Website services and the review count from Locations. When the data is missing, the piece is left out.
import type { MaintenancePackage, ServiceSummary } from "@/lib/api";
import type { PublicBranch } from "@/lib/locations";

export type Lang = "en" | "ar";

const norm = (v: string) => v.trim().toLowerCase();
const money = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });

// The named package, or the one marked as most recommended. A name that matches nothing shows no plan rather than a different one.
export function pickPlan(packages: MaintenancePackage[], name: string): MaintenancePackage | null {
  if (name.trim()) return packages.find((p) => norm(p.nameEn) === norm(name)) ?? null;
  return packages.find((p) => p.highlighted) ?? null;
}

export function planSentence(plan: MaintenancePackage, lang: Lang, extra: string): string {
  const services = plan.lines.length;
  const parts = lang === "ar"
    ? [plan.maxAcUnits ? `عدد المكيفات حتى ${plan.maxAcUnits}` : "", services ? `عدد الخدمات ${services}` : ""]
    : [plan.maxAcUnits ? `Up to ${plan.maxAcUnits} AC units` : "", services ? `${services} services` : ""];
  const list = parts.filter(Boolean).join(lang === "ar" ? "، " : ", ");
  const more = extra.trim();
  const first = more ? (list ? `${list}${lang === "ar" ? "، و" : ", and "}${more}` : more) : list;
  const price = plan.price !== null ? (lang === "ar" ? `${money(plan.price)} درهم في السنة` : `AED ${money(plan.price)} per year`) : (lang === "ar" ? plan.priceTextAr : plan.priceTextEn) ?? "";
  return [first, price].filter(Boolean).map((s) => `${s}.`).join(" ");
}

// The named service, or the first that has a price. No price, no card: a placeholder is never shown.
export function pickService(services: ServiceSummary[], slug: string): (ServiceSummary & { priceFrom: number }) | null {
  const priced = (s: ServiceSummary | undefined): s is ServiceSummary & { priceFrom: number } => !!s && typeof s.priceFrom === "number" && s.priceFrom > 0;
  const found = slug.trim() ? services.find((s) => norm(s.slug) === norm(slug.replace(/^.*\//, ""))) : services.find(priced);
  return priced(found) ? found : null;
}

export const priceFromLabel = (price: number, lang: Lang) => (lang === "ar" ? `يبدأ من ${money(price)} درهم` : `from AED ${money(price)}`);

export type Reviews = { count: number; value: number; url: string };

export function pickReviews(branches: PublicBranch[], area: string): Reviews | null {
  const b = branches.find((x) => norm(x.areaSlug) === norm(area));
  if (!b?.rating || b.rating.count < 1) return null;
  const url = [b.reviewsUrl, b.businessProfileUrl, b.mapsUrl].find((u) => /^https:\/\//.test(u)) ?? "";
  return { count: b.rating.count, value: b.rating.value, url };
}

export const headingLines = (v: string) => v.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
// The price calculator is where every "Book" starts for a visitor (the same rule as the header button).
export const bookingHref = (url: string) => (url === "/orders/new" ? "/pricing" : url);
export const whatsappHref = (number: string, message: string) => {
  const digits = number.replace(/\D/g, "");
  return digits.length >= 8 ? `https://wa.me/${digits}${message.trim() ? `?text=${encodeURIComponent(message.trim())}` : ""}` : "";
};
