import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CaseListView } from "@/components/caseStudies/CaseListView";
import { casePath, fetchCaseStudies, isFiltered, listPage, readFilter, say } from "@/lib/caseStudies";
import { localeAlternates } from "@/lib/localeMeta";
import { localizePath } from "@/lib/localePath";
import { serverLang } from "@/lib/serverLang";
import { SITE_URL } from "@/lib/siteUrl";

type Search = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: Search }): Promise<Metadata> {
  const filter = readFilter(await searchParams);
  const [{ items, listing }, lang] = await Promise.all([fetchCaseStudies(), serverLang()]);
  const number = filter.page > 1 ? (lang === "ar" ? ` (صفحة ${filter.page})` : ` (page ${filter.page})`) : "";
  const title = `${say(lang, listing.seoTitle)}${number}`;
  const description = `${say(lang, listing.seoDescription)}${number}`;
  return {
    title: { absolute: title },
    description,
    alternates: await localeAlternates(filter.page > 1 && !isFiltered(filter) ? `/case-studies?page=${filter.page}` : "/case-studies"),
    // Search and filter results are not offered to search engines, and neither is the page while it has nothing to show.
    robots: !items.length || isFiltered(filter) ? { index: false, follow: true } : undefined,
    openGraph: { title, description, type: "website", url: localizePath("/case-studies", lang) },
  };
}

export default async function CaseStudiesRoute({ searchParams }: { searchParams: Search }) {
  const filter = readFilter(await searchParams);
  const [{ items, listing }, lang] = await Promise.all([fetchCaseStudies(), serverLang()]);
  // A page number past the end is not a page (it would repeat the last one under a new address).
  if (items.length && !listPage(items, filter).exists) notFound();
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: lang === "ar" ? "الرئيسية" : "Home", item: `${SITE_URL}${localizePath("/", lang)}` },
        { "@type": "ListItem", position: 2, name: lang === "ar" ? "دراسات الحالة" : "Case studies", item: `${SITE_URL}${localizePath("/case-studies", lang)}` },
      ],
    },
    ...(items.length
      ? [{ "@context": "https://schema.org", "@type": "ItemList", itemListElement: items.slice(0, 100).map((i, n) => ({ "@type": "ListItem", position: n + 1, name: say(lang, i.title), url: `${SITE_URL}${localizePath(casePath(i.slug), lang)}` })) }]
      : []),
  ];
  return (
    <>
      {jsonLd.map((x, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(x).replace(/</g, "\\u003c") }} />)}
      <CaseListView items={items} listing={listing} filter={filter} lang={lang} />
    </>
  );
}
