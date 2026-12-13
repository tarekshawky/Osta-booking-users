import type { Metadata } from "next";
import { serverLang } from "@/lib/serverLang";
import { localeAlternates } from "@/lib/localeMeta";
import { shareImage } from "@/lib/media";
import { HomeClient } from "./HomeClient";
import { pickReviews } from "@/lib/mascotHero";
import { api, ServiceSummary, BlogSummary, HomeSection } from "@/lib/api";
import { fetchSite } from "@/lib/site";
import { fetchHomepage } from "@/lib/cms";
import { loadBlockData, slimPosts } from "@/lib/cms-data";
import { CmsPageView } from "@/components/cms/CmsPageView";
import { SITE_URL } from "@/lib/siteUrl";
import { fetchLocations } from "@/lib/locations";
import { officeLd } from "@/lib/businessLd";

export const revalidate = 300;

const DEFAULT_TITLE = "OSTA Services — AC Repair & Home Maintenance in the UAE";
const DEFAULT_DESCRIPTION =
  "Trusted AC repair, cleaning, installation, and home maintenance services across the UAE. Transparent pricing, certified technicians, same-day service, and a 14-day warranty.";

const DEFAULT_TITLE_AR = "خدمات آسطا — صيانة التكييف والصيانة المنزلية في الإمارات";
const DEFAULT_DESCRIPTION_AR =
  "خدمات موثوقة لصيانة وتنظيف وتركيب التكييف والصيانة المنزلية في كل الإمارات. أسعار واضحة وفنيون معتمدون وخدمة في نفس اليوم وضمان 14 يومًا.";

export async function generateMetadata(): Promise<Metadata> {
  // If the editable homepage is published, its SEO fields win; otherwise the built-in values are used.
  const [cms, lang] = await Promise.all([fetchHomepage(), serverLang()]);
  const ar = lang === "ar";
  const title = (ar && cms?.seo.titleAr) || cms?.seo.titleEn || (ar ? DEFAULT_TITLE_AR : DEFAULT_TITLE);
  const description = (ar && cms?.seo.descriptionAr) || cms?.seo.descriptionEn || (ar ? DEFAULT_DESCRIPTION_AR : DEFAULT_DESCRIPTION);
  return {
    title,
    description,
    alternates: await localeAlternates("/"),
    robots: cms?.seo.noindex ? { index: false, follow: false } : undefined,
    openGraph: { title, description, type: "website", locale: ar ? "ar_AE" : "en_US", ...(shareImage(cms?.seo.ogImage, SITE_URL) ? { images: [shareImage(cms?.seo.ogImage, SITE_URL)!] } : {}) },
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
  // The same location's Google figures the homepage shows (the Location Manager); left out when there are none.
  const reviewsBranch = (cms?.blocks ?? []).map((b) => String(b.props.reviewsBranch ?? "")).find(Boolean) ?? "ajman";
  const reviews = pickReviews(offices, reviewsBranch);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "HomeAndConstructionBusiness",
    name: site.settings.siteNameEn,
    description: "AC repair, cleaning, installation, and home maintenance services across the UAE.",
    url: SITE_URL,
    telephone: site.settings.phone.replace(/[^\d+]/g, ""),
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
    ...(reviews ? { aggregateRating: { "@type": "AggregateRating", ratingValue: reviews.value.toFixed(1), reviewCount: String(reviews.count) } } : {}),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      {/* The questions shown on the editable homepage, as structured data. */}
      {(cms?.jsonLd ?? []).map((item, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(item).replace(/</g, "\\u003c") }} />)}
      {cms ? <CmsPageView page={cms} data={await loadBlockData(cms.blocks)} /> : <HomeClient services={services} posts={posts} sections={sections} reviews={reviews} />}
    </>
  );
}
