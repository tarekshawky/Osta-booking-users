import type { MetadataRoute } from "next";
import { api } from "@/lib/api";
import { fetchPublishedList } from "@/lib/cms";
import { jobPath, JOBS_PATH } from "@/lib/jobsPaths";
import { SITE_URL } from "@/lib/siteUrl";
import { legalIndex } from "@/lib/legal";
import { fetchKnowledge } from "@/lib/knowledge";
import { fetchPlaces } from "@/lib/places";
import { fetchKnowledgeSitemap } from "@/lib/knowledgePages";
import { publicPathOf, tidySitemap, withArabicTwins } from "@/lib/sitemapList";
import { fetchSite } from "@/lib/site";
import { caseSitemap, fetchCaseStudies } from "@/lib/caseStudies";

const BASE_URL = SITE_URL;

// Built on every request. The data it lists is cached for a few minutes by the fetches below, so pages, jobs and articles published
// later reach the sitemap without a new deployment. (A cached copy of the whole file used to stay stale for hours.)
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${BASE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${BASE_URL}/services`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${BASE_URL}/pricing`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${BASE_URL}/blogs`, changeFrequency: "daily", priority: 0.7 },
    { url: `${BASE_URL}/policies`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE_URL}/about-us`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE_URL}/contact`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE_URL}/book`, changeFrequency: "monthly", priority: 0.9 },
  ];

  // The Knowledge Center is listed only once the owner has switched it on and allowed indexing.
  const knowledge = await fetchKnowledge(300);
  if (knowledge?.indexable) staticRoutes.push({ url: `${BASE_URL}/knowledge-center`, lastModified: knowledge.latestCheck ?? undefined, changeFrequency: "weekly", priority: 0.6 });

  // The Knowledge Center's categories and articles, once the owner allows indexing.
  const articles = await fetchKnowledgeSitemap();
  if (articles?.indexable) for (const i of articles.items) staticRoutes.push({ url: `${BASE_URL}${i.path}`, lastModified: i.lastmod ?? undefined, changeFrequency: "weekly", priority: i.path === "/knowledge" ? 0.6 : 0.5 });

  let serviceRoutes: MetadataRoute.Sitemap = [];
  let blogRoutes: MetadataRoute.Sitemap = [];
  let policyRoutes: MetadataRoute.Sitemap = [];

  try {
    const services = await api.services();
    serviceRoutes = services.map((s) => ({
      url: `${BASE_URL}/services/${s.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    }));
  } catch {
    // Sitemap must still build if the content API is briefly unavailable.
  }

  try {
    policyRoutes = (await legalIndex(300)).flatMap((c) => c.documents.map((d) => ({ url: `${BASE_URL}/policies/${d.slug}`, lastModified: d.publishedAt, changeFrequency: "monthly" as const, priority: 0.5 })));
  } catch {
    // Same as above.
  }

  try {
    const res = await api.blogPosts({ pageSize: 50 });
    blogRoutes = res.data.map((p) => ({
      url: `${BASE_URL}/blogs/${p.slug}`,
      lastModified: p.publishedAt ?? undefined,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    }));
  } catch {
    // Same as above.
  }

  // The jobs list and every job that is open for applications.
  let jobRoutes: MetadataRoute.Sitemap = [];
  try {
    const jobs = await api.openJobs({ limit: 100 });
    jobRoutes = [
      { url: `${BASE_URL}${JOBS_PATH}`, changeFrequency: "daily" as const, priority: 0.7 },
      ...jobs.items.map((j) => ({ url: `${BASE_URL}${jobPath(j.slug)}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    ];
  } catch {
    // Same as above.
  }

  // Category pages with enough articles to stand on their own (thin ones stay out of the index and the sitemap).
  let categoryRoutes: MetadataRoute.Sitemap = [];
  try {
    categoryRoutes = (await api.blogCategories())
      .filter((c) => c.indexable)
      .map((c) => ({ url: `${BASE_URL}/blogs/category/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.6 }));
  } catch {
    // Same as above.
  }

  // Published CMS pages that opted in to the sitemap.
  const cmsRoutes: MetadataRoute.Sitemap = (await fetchPublishedList())
    // A page hidden from search engines must not be advertised in the sitemap.
    .filter((p) => p.showInSitemap && !p.noindex)
    .map((p) => ({ url: `${BASE_URL}${publicPathOf(p.slug)}`, lastModified: p.updatedAt, changeFrequency: "monthly" as const, priority: 0.6 }));

  // Area pages that are on the website and may be indexed ("coming soon" ones may not), and the list that links them.
  const areas = (await fetchPlaces()).filter((a) => !a.noindex);
  const areaRoutes: MetadataRoute.Sitemap = areas.length
    ? [
        { url: `${BASE_URL}/locations`, changeFrequency: "weekly", priority: 0.6 },
        ...areas.map((a) => ({ url: `${BASE_URL}${a.path}`, lastModified: a.publishedAt || undefined, changeFrequency: "monthly" as const, priority: 0.6 })),
      ]
    : [];

  const list = tidySitemap([...areaRoutes, ...staticRoutes, ...serviceRoutes, ...blogRoutes, ...policyRoutes, ...jobRoutes, ...categoryRoutes, ...cmsRoutes]);
  // The Arabic twins exist only when the plain addresses are English (the admin's default language).
  const english = (await fetchSite()).settings.defaultLocale === "en";
  // Case studies are added after the twins: only those written in Arabic have an Arabic page to list.
  const cases = caseSitemap((await fetchCaseStudies()).items, BASE_URL, english);
  return [...(english ? withArabicTwins(list, BASE_URL) : list), ...cases];
}
