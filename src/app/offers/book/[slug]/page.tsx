import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fetchOffer } from "@/lib/offerApi";
import { offerPath } from "@/lib/offerBooking";
import { localeAlternates } from "@/lib/localeMeta";
import { serverLang } from "@/lib/serverLang";
import { OfferBookingView } from "./OfferBookingView";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ ref?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const offer = await fetchOffer(slug);
  if (!offer) return { robots: { index: false, follow: true } };
  const lang = await serverLang();
  const title = lang === "ar" ? offer.nameAr : offer.nameEn;
  // An offer that cannot be booked is not a page to be found in search.
  if (offer.state !== "open") return { title, robots: { index: false, follow: true } };
  // Each language names itself as canonical and points to the other; a friend's ?ref= link is the same page.
  return { title, description: (lang === "ar" ? offer.subtitleAr : offer.subtitleEn) || undefined, alternates: await localeAlternates(offerPath(slug)) };
}

export default async function OfferBookingPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const offer = await fetchOffer(slug);
  if (!offer) notFound();
  const { ref } = await searchParams;
  // The booking number of the friend who sent the visitor, when the link carries one.
  const referrer = typeof ref === "string" && /^[A-Za-z0-9-]{3,40}$/.test(ref) ? ref.toUpperCase() : "";
  return <OfferBookingView offer={offer} referrer={referrer} />;
}
