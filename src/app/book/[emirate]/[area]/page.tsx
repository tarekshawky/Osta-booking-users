import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { localeAlternates } from "@/lib/localeMeta";
import { areaFromSlug, emirateFromSlug, isSlug } from "@/lib/bookPlace";
import { langHref } from "@/lib/serverLang";
import { BookView, knownAreaNames, type BookQuery } from "../../BookView";

type Props = { params: Promise<{ emirate: string; area: string }>; searchParams: Promise<BookQuery> };

// /book/sharjah/mleiha: the booking form with Sharjah and Mleiha already chosen. Any area under a real emirate works, so a customer can
// share the address; none of them is a page of its own, so they all stay out of search results (and out of the sitemap).
async function resolve(params: Props["params"]) {
  const { emirate: e, area: a } = await params;
  const emirate = emirateFromSlug(e.toLowerCase());
  const slug = a.toLowerCase();
  if (!emirate || !isSlug(slug)) return null;
  return { emirate, slug, area: areaFromSlug(slug, await knownAreaNames()), lower: e.toLowerCase(), changed: e !== e.toLowerCase() || a !== slug };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await resolve(params);
  if (!r) return {};
  return { title: `Book a service in ${r.area}, ${r.emirate}`, robots: { index: false, follow: true }, alternates: await localeAlternates(`/book/${r.lower}/${r.slug}`) };
}

export default async function BookAreaPage({ params, searchParams }: Props) {
  const r = await resolve(params);
  if (!r) notFound();
  if (r.changed) permanentRedirect(await langHref(`/book/${r.lower}/${r.slug}`));
  return <BookView query={await searchParams} emirate={r.emirate} area={r.area} />;
}
