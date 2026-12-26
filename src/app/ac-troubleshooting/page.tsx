import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MarketingNav } from "@/components/MarketingNav";
import { MarketingFooter } from "@/components/MarketingFooter";
import { assistantShown } from "@/lib/assistantFeed";
import { serverLang } from "@/lib/serverLang";
import { COPY } from "./copy";
import { TroubleshootingView } from "./TroubleshootingView";

// Kept out of search engines until a technician has reviewed the content. Answers "not found" when the assistant is off.
export async function generateMetadata(): Promise<Metadata> {
  const t = COPY[await serverLang()];
  return { title: { absolute: t.metaTitle }, description: t.metaDescription, robots: { index: false, follow: false } };
}

export default async function TroubleshootingPage() {
  if (!(await assistantShown())) notFound();
  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav />
      <main className="flex-1">
        <TroubleshootingView />
      </main>
      <MarketingFooter />
    </div>
  );
}
