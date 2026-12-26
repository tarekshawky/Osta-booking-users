import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MarketingNav } from "@/components/MarketingNav";
import { MarketingFooter } from "@/components/MarketingFooter";
import { ASSISTANT_TRIAL } from "@/lib/assistantTrial";
import { serverLang } from "@/lib/serverLang";
import { COPY } from "./copy";
import { TroubleshootingView } from "./TroubleshootingView";

// Trial page: answers "not found" unless the trial is switched on, and is never offered to search engines while it is one.
export async function generateMetadata(): Promise<Metadata> {
  const t = COPY[await serverLang()];
  return { title: { absolute: t.metaTitle }, description: t.metaDescription, robots: { index: false, follow: false } };
}

export default function TroubleshootingPage() {
  if (!ASSISTANT_TRIAL) notFound();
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
