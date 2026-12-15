import { api } from "@/lib/api";
import { fetchHomepage } from "@/lib/cms";
import { homeMarkdown } from "@/lib/homeMarkdown";
import { homeMeta, homeReviewsBranch } from "@/lib/homeMeta";
import { localizePath } from "@/lib/localePath";
import { fetchLocations } from "@/lib/locations";
import { pickReviews } from "@/lib/mascotHero";
import { serverLang } from "@/lib/serverLang";
import { fetchSite } from "@/lib/site";
import { SITE_URL } from "@/lib/siteUrl";

export const dynamic = "force-dynamic";

// The homepage for readers that ask for text/markdown (the proxy sends them here from / and /ar). A list that cannot be read is left out.
export async function GET() {
  const [cms, lang, site, offices, services, posts, plans] = await Promise.all([
    fetchHomepage(), serverLang(), fetchSite(), fetchLocations(),
    api.services().catch(() => []), api.blogPosts({ pageSize: 3 }).then((r) => r.data).catch(() => []), api.maintenancePackages("").catch(() => null),
  ]);
  const body = homeMarkdown({ lang, siteUrl: SITE_URL, ...homeMeta(cms, lang), site, cms, services, posts, plans, offices, reviews: pickReviews(offices, homeReviewsBranch(cms)) });
  return new Response(body, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Language": lang,
      // Never kept by a shared cache: one that ignores Vary would hand this text to people's browsers instead of the homepage.
      "Cache-Control": "private, no-store",
      Vary: "Accept",
      Link: `<${SITE_URL}${localizePath("/", lang)}>; rel="canonical"`,
      "X-Robots-Tag": "noindex",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
