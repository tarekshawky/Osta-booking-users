import { isOfferSlug, type Offer } from "@/lib/offerBooking";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "https://osta-invoices.com/api/v1";

// Read fresh each time: an offer that was switched off or has ended must stop taking bookings at once.
// null means there is no such offer; an unreachable admin is an error, not "not found".
export async function fetchOffer(slug: string): Promise<Offer | null> {
  if (!isOfferSlug(slug)) return null;
  const res = await fetch(`${API_BASE}/offers/${slug}`, { cache: "no-store", signal: AbortSignal.timeout(10_000) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`offer ${res.status}`);
  return ((await res.json()) as { data: Offer }).data;
}
