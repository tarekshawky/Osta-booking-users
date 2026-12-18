import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { localeAlternates } from "@/lib/localeMeta";
import { EMIRATES } from "@/lib/quickBooking";
import { cleanBookPath } from "@/lib/bookPlace";
import { langHref } from "@/lib/serverLang";
import { BookView, knownAreaNames, type BookQuery } from "./BookView";

type Props = { searchParams: Promise<BookQuery> };

// Only the booking choices count: a tracking tag such as ?utm_source= does not make /book a different page.
const filled = (q: BookQuery) => [q.service, q.services, q.emirate, q.area].some((v) => typeof v === "string" && v !== "");

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const base = {
    title: "Book a service",
    description: "Book AC repair, cleaning, electrical, plumbing and home maintenance without an account. Send your request on WhatsApp in under a minute.",
  };
  // /book is the one booking page to be found. The same form with something pre-filled (?service=, ?emirate=&area=) is not a page of its own:
  // kept out of search results, and with no canonical, so a noindex is never paired with a canonical pointing somewhere else.
  if (filled(await searchParams)) return { ...base, robots: { index: false, follow: true } };
  return { ...base, alternates: await localeAlternates("/book") };
}

export default async function BookPage({ searchParams }: Props) {
  const query = await searchParams;
  const { emirate, area } = query;
  const place = { emirate: EMIRATES.find((e) => e.en === emirate)?.en ?? "", area: typeof area === "string" ? area : "" };
  // The old address with the place in parameters moves to the readable one (/book/sharjah/mleiha), keeping ?service=. It stays where it is
  // when the readable address could not say the same thing (an emirate we do not know, an area name that would change when written as an address).
  if (typeof emirate === "string") {
    const clean = cleanBookPath(emirate, area, await knownAreaNames());
    if (clean) {
      const keep = new URLSearchParams();
      if (query.services) keep.set("services", query.services);
      else if (query.service) keep.set("service", query.service);
      permanentRedirect(await langHref(keep.size ? `${clean}?${keep}` : clean));
    }
  }
  return <BookView query={query} emirate={place.emirate} area={place.area} />;
}
