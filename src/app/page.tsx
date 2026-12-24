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
import { oneLanguage, slimBlockData } from "@/lib/slimPage";
import { SITE_URL } from "@/lib/siteUrl";
import { fetchLocations } from "@/lib/locations";
import { homeLd } from "@/lib/homeLd";
import { homeMeta, homeReviewsBranch } from "@/lib/homeMeta";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const [cms, lang] = await Promise.all([fetchHomepage(), serverLang()]);
  const ar = lang === "ar";
  const { title, description } = homeMeta(cms, lang);
  const alternates = await localeAlternates("/");
  return {
    title,
    description,
    alternates,
    robots: cms?.seo.noindex ? { index: false, follow: false } : undefined,
    openGraph: { title, description, type: "website", url: alternates.canonical as string, locale: ar ? "ar_AE" : "en_US", ...(shareImage(cms?.seo.ogImage, SITE_URL) ? { images: [shareImage(cms?.seo.ogImage, SITE_URL)!] } : {}) },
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
  const reviews = pickReviews(offices, homeReviewsBranch(cms));
  const jsonLd = [...homeLd({ site, office: offices[0], services, reviews, siteUrl: SITE_URL }), ...(cms?.jsonLd ?? [])];

  return (
    <>
      {/* Who the company is and what it offers, then the questions shown on the editable homepage, as structured data. */}
      {jsonLd.map((item, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(item).replace(/</g, "\\u003c") }} />)}
      {cms ? <CmsPageView {...await homeView(cms)} /> : <HomeClient services={services} posts={posts} sections={sections} reviews={reviews} />}
    </>
  );
}

// What the homepage's blocks need, trimmed to what they show: it is sent to the browser along with the page (see lib/slimPage).
async function homeView(cms: NonNullable<Awaited<ReturnType<typeof fetchHomepage>>>) {
  const [data, lang] = await Promise.all([loadBlockData(cms.blocks), serverLang()]);
  const blocks = cms.blocks.filter((b) => !b.hidden);
  return { page: oneLanguage({ ...cms, blocks }, lang), data: slimBlockData(blocks, data, lang) };
}
