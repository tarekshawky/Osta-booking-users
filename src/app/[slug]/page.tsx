import type { Metadata } from "next";
import { langHref, serverLang } from "@/lib/serverLang";
import { localeAlternates } from "@/lib/localeMeta";
import { SITE_URL } from "@/lib/siteUrl";
import { shareImage } from "@/lib/media";
import { pageTitle } from "@/lib/pageTitle";
import { notFound, permanentRedirect } from "next/navigation";
import { CmsPageView } from "@/components/cms/CmsPageView";
import { fetchPublishedPage, type CmsPage } from "@/lib/cms";
import { loadBlockData } from "@/lib/cms-data";
import { fetchPlaces } from "@/lib/places";
import { withOtherAreas } from "@/lib/otherAreas";
import { api } from "@/lib/api";
import { ContractPage } from "@/components/contracts/ContractPage";
import { contractDescription, contractFaq, contractFor } from "@/lib/contractPages";

export const revalidate = 300;

async function load(slug: string): Promise<CmsPage> {
  const found = await fetchPublishedPage(slug);
  if (!found) notFound();
  if ("redirect" in found) permanentRedirect(await langHref(found.redirect));
  return found.page;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const found = await fetchPublishedPage(slug);
  if (!found || "redirect" in found) return {};
  const { page } = found;
  const ar = (await serverLang()) === "ar";
  const title = (ar && (page.seo.titleAr || page.titleAr)) || page.seo.titleEn || page.titleEn;
  const fromAdmin = (ar && page.seo.descriptionAr) || page.seo.descriptionEn || "";
  const contract = contractFor(page.slug);
  const description = (contract ? contractDescription(contract, fromAdmin, ar ? "ar" : "en") : fromAdmin) || undefined;
  const alternates = await localeAlternates(`/${page.slug}`, page.seo.canonical);
  return {
    title: pageTitle(title),
    description,
    alternates,
    robots: page.seo.noindex ? { index: false, follow: false } : undefined,
    openGraph: { title, description, type: "website", url: alternates.canonical as string, locale: ar ? "ar_AE" : "en_US", ...(shareImage(page.seo.ogImage, SITE_URL) ? { images: [shareImage(page.seo.ogImage, SITE_URL)!] } : {}) },
  };
}

export default async function CmsRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await load(slug);
  const data = await loadBlockData(page.blocks);
  const areas = page.type === "area" ? withOtherAreas(await fetchPlaces()).filter((a) => a.emirate.pageSlug === page.slug) : [];
  // The maintenance contract pages have their own layout with the calculator; their name and SEO title still come from the admin.
  const contract = contractFor(page.slug);
  if (contract) {
    const [packages, lang] = await Promise.all([api.maintenancePackages("").then((d) => d.packages).catch(() => []), serverLang()]);
    const about = page.blocks.find((b) => b.type === "richText" && !b.hidden);
    const faq = {
      "@context": "https://schema.org", "@type": "FAQPage",
      mainEntity: contractFaq(contract, packages, lang).map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    };
    const props = about?.props as { heading?: { en: string; ar: string }; body?: { en: string; ar: string } } | undefined;
    return (
      <>
        {[...(page.jsonLd ?? []), faq].map((item, i) => (
          <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(item).replace(/</g, "\\u003c") }} />
        ))}
        <ContractPage
          slug={page.slug}
          heading={{ en: `${page.titleEn} in the UAE`, ar: `${page.titleAr || page.titleEn} في الإمارات` }}
          about={props?.heading && props.body ? { heading: props.heading, body: props.body } : null}
          packages={packages}
        />
      </>
    );
  }
  return (
    <>
      {/* The API only sends structured data that passed validation. "<" is escaped so content can't close the script tag. */}
      {page.jsonLd?.map((item, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(item).replace(/</g, "\\u003c") }} />
      ))}
      <CmsPageView page={page} data={data} areas={areas} />
    </>
  );
}
