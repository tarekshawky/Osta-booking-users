import type { Metadata } from "next";
import { AboutClient } from "./AboutClient";
import { CmsRouteView } from "@/components/cms/CmsRouteView";
import { overrideMetadata, publishedOverride } from "@/lib/builtInPage";

export const revalidate = 300;

const BUILT_IN: Metadata = {
  title: "About Us",
  description: "OSTA Services was founded to make home maintenance in the UAE faster, easier, and more reliable.",
  alternates: { canonical: "/about-us" },
};

export const generateMetadata = () => overrideMetadata("about", BUILT_IN, "/about-us");

export default async function AboutPage() {
  const cms = await publishedOverride("about");
  return cms ? <CmsRouteView page={cms} /> : <AboutClient />;
}
