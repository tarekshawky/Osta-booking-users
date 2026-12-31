import { NextRequest, NextResponse } from "next/server";
import { isOfferSlug } from "@/lib/offerBooking";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "https://osta-invoices.com/api/v1";
const MAX_BODY = 20_000;
const refuse = (code: string, status: number) => NextResponse.json({ error: { code } }, { status });

// An offer booking goes from the browser to this website, and from here to the orders system with a key only the two servers hold.
export async function POST(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isOfferSlug(slug)) return refuse("not_found", 404);
  // Only this website's own pages send bookings here.
  if (request.headers.get("sec-fetch-site") === "cross-site") return refuse("unauthorized", 403);
  const key = process.env.OFFER_BOOKING_KEY || process.env.REVALIDATE_SECRET;
  if (!key) return refuse("unavailable", 503);
  const body = await request.text();
  if (body.length > MAX_BODY) return refuse("invalid_request", 413);
  // A box no person sees: whatever fills it in is a program.
  try {
    if ((JSON.parse(body) as { website?: unknown }).website) return refuse("invalid_request", 400);
  } catch {
    return refuse("invalid_request", 400);
  }
  // The visitor's address, as the web server in front of this site recorded it (the last one listed), for the send limit.
  const visitor = request.headers.get("x-forwarded-for")?.split(",").pop()?.trim() || request.headers.get("x-real-ip") || "unknown";
  try {
    const res = await fetch(`${API_BASE}/offers/${slug}/book`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-offers-key": key, "x-visitor-ip": visitor },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
    const json = await res.json().catch(() => null);
    // A wrong key is our fault, not the visitor's.
    if (!json || res.status === 401) return refuse("unavailable", 503);
    return NextResponse.json(json, { status: res.status });
  } catch {
    return refuse("unavailable", 503);
  }
}
