import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CasePageView } from "@/components/caseStudies/CasePageView";
import { casePath, fetchCasePreview } from "@/lib/caseStudies";
import { serverLang } from "@/lib/serverLang";
import { fetchSite } from "@/lib/site";
import { SITE_URL } from "@/lib/siteUrl";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };

export default async function CasePreviewRoute({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ token?: string }> }) {
  const { id } = await params;
  const { token } = await searchParams;
  const page = token ? await fetchCasePreview(id, token) : null;
  if (!page) notFound();
  const [site, lang] = await Promise.all([fetchSite(), serverLang()]);
  return <CasePageView page={page} lang={lang} settings={site.settings} shareUrl={`${SITE_URL}${casePath(page.slug)}`} banner="Draft preview — not visible to visitors" />;
}
