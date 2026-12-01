import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fetchPlacePreview } from "@/lib/places";
import { PlacePageView } from "@/components/places/PlacePageView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };

export default async function PlacePreviewRoute({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ token?: string }> }) {
  const { id } = await params;
  const { token } = await searchParams;
  const page = token ? await fetchPlacePreview(id, token) : null;
  if (!page) notFound();
  return <PlacePageView page={page} banner="Draft preview — not visible to visitors" />;
}
