import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { localeAlternates } from "@/lib/localeMeta";
import { emirateFromSlug } from "@/lib/bookPlace";
import { langHref } from "@/lib/serverLang";
import { BookView, type BookQuery } from "../BookView";

type Props = { params: Promise<{ emirate: string }>; searchParams: Promise<BookQuery> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const emirate = emirateFromSlug((await params).emirate.toLowerCase());
  if (!emirate) return {};
  // The same form as /book with the emirate chosen: a convenience address, not a page to find in search.
  return { title: `Book a service in ${emirate}`, robots: { index: false, follow: true }, alternates: await localeAlternates(`/book/${(await params).emirate.toLowerCase()}`) };
}

export default async function BookEmiratePage({ params, searchParams }: Props) {
  const { emirate: slug } = await params;
  const emirate = emirateFromSlug(slug.toLowerCase());
  if (!emirate) notFound();
  if (slug !== slug.toLowerCase()) permanentRedirect(await langHref(`/book/${slug.toLowerCase()}`));
  return <BookView query={await searchParams} emirate={emirate} area="" />;
}
