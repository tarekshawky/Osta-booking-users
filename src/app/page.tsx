import type { Metadata } from "next";
import { HomeClient } from "./HomeClient";
import { api, ServiceSummary, BlogSummary, HomeSection } from "@/lib/api";
import { fetchSite } from "@/lib/site";
import { fetchHomepage } from "@/lib/cms";
import { loadBlockData, slimPosts } from "@/lib/cms-data";
import { CmsPageView } from "@/components/cms/CmsPageView";
import { SITE_URL } from "@/lib/siteUrl";
import { fetchLocations } from "@/lib/locations";
import { officeLd } from "@/lib/businessLd";

export const revalidate = 60;

const DEFAULT_TITLE = "OSTA Services — AC Repair & Home Maintenance in the UAE";
const DEFAULT_DESCRIPTION =
  "Trusted AC repair, cleaning, installation, and home maintenance services across the UAE. Transparent pricing, certified technicians, same-day service, and a 14-day warranty.";

export async function generateMetadata(): Promise<Metadata> {
  // If the editable homepage is published, its SEO fields win; otherwise the built-in values are used.
  const cms = await fetchHomepage();
  const title = cms?.seo.titleEn || DEFAULT_TITLE;
  const description = cms?.seo.descriptionEn || DEFAULT_DESCRIPTION;
  return {
    title,
    description,
    alternates: { canonical: "/" },
    robots: cms?.seo.noindex ? { index: false, follow: false } : undefined,
    openGraph: { title, description, type: "website", ...(cms?.seo.ogImage && /^https?:/.test(cms.seo.ogImage) ? { images: [cms.seo.ogImage] } : {}) },
  };
}

export default async function HomePage() {
  const cms = await fetchHomepage();
  let services: ServiceSummary[] = [];
  let posts: BlogSummary[] = [];
  let sections: HomeSection[] = [];
  try {
    services = await api.services();
  } catch {
    // Marketing homepage must still render if the content API is briefly down.
  }
  try {
    const res = await api.blogPosts({ pageSize: 3 });
    posts = slimPosts(res.data);
  } catch {
    // Same as above -- blog preview is optional, never blocks the page.
  }
  try {
    sections = await api.homeSections();
  } catch {
    // Same as above -- the extra content blocks are optional, never block the page.
  }

  const [site, offices] = await Promise.all([fetchSite(), fetchLocations().catch(() => [])]);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "HomeAndConstructionBusiness",
    name: site.settings.siteNameEn,
    description: "AC repair, cleaning, installation, and home maintenance services across the UAE.",
    url: SITE_URL,
    telephone: site.settings.phone.replace(/[^\d+]/g, ""),
    ...(site.settings.email ? { email: site.settings.email } : {}),
    ...officeLd(offices[0]),
    ...(site.social.length ? { sameAs: site.social.map((x) => x.url) } : {}),
    areaServed: [
      "Dubai",
      "Abu Dhabi",
      "Sharjah",
      "Ajman",
      "Al Ain",
      "Ras Al Khaimah",
      "Umm Al Quwain",
      "Fujairah",
    ],
    aggregateRating: { "@type": "AggregateRating", ratingValue: "5.0", reviewCount: "197" },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      {/* The questions shown on the editable homepage, as structured data. */}
      {(cms?.jsonLd ?? []).map((item, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(item).replace(/</g, "\\u003c") }} />)}
      {cms ? <CmsPageView page={cms} data={await loadBlockData(cms.blocks)} /> : <HomeClient services={services} posts={posts} sections={sections} />}
    </>
  );
}
