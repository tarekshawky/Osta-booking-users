// What the homepage sections may show. Anything that cannot be backed by data is left out rather than filled with a placeholder.
import type { MaintenancePackage, ServiceSummary } from "@/lib/api";
import type { Bi } from "@/lib/cms";

export type HomeItem = { icon?: string; title: Bi; text: Bi };
export type Review = { name: string; area: string; date: string; stars: number; text: Bi; sourceUrl: string; photoUrl: string; consent: string };
export type Figure = { value: string; label: Bi; source: string };

const clamp = (n: unknown, fallback: number) => Math.min(12, Math.max(1, Math.round(Number(n)) || fallback));

// The named services in the order given (unknown names are skipped), or the website services in their own order.
export function pickServices(all: ServiceSummary[], slugs: string, count: unknown): ServiceSummary[] {
  const wanted = slugs.split(",").map((s) => s.trim().replace(/^.*\//, "").toLowerCase()).filter(Boolean);
  const list = wanted.length ? wanted.flatMap((w) => all.filter((s) => s.slug.toLowerCase() === w)) : all;
  return list.slice(0, clamp(count, 8));
}

// The first lines of a package, as "quantity  service name".
export function planFeatures(plan: MaintenancePackage, services: { id: string; nameEn: string; nameAr: string }[], ar: boolean, limit = 3): string[] {
  const names = new Map(services.map((s) => [s.id, ar ? s.nameAr || s.nameEn : s.nameEn]));
  return plan.lines.flatMap((l) => {
    const name = names.get(l.serviceId);
    if (!name) return [];
    const q = (ar ? l.quantityAr || l.quantityEn : l.quantityEn).trim();
    return [q ? `${name}: ${q}` : name];
  }).slice(0, limit);
}

export const planPrice = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });

// Only reviews the customer agreed to, with a name and the words they wrote.
export const consentedReviews = (list: Review[] | undefined, text: (v: Bi) => string) => (list ?? []).filter((r) => r.consent === "yes" && r.name.trim() && text(r.text).trim());

// A figure is shown only when its source was written down.
export const provenFigures = (list: Figure[] | undefined) => (list ?? []).filter((f) => f.value.trim() && f.source.trim());
