import type { Metadata } from "next";
import { AmcCalculator } from "./AmcCalculator";
import { localeAlternates } from "@/lib/localeMeta";
import { pick, serverLang } from "@/lib/serverLang";
import { COPY } from "./copy";

export const generateMetadata = async (): Promise<Metadata> => {
  const lang = await serverLang();
  const c = COPY[lang];
  return { title: c.pageTitle, description: pick(lang, COPY.en.metaDescription, COPY.ar.metaDescription), alternates: await localeAlternates("/amc-calculator") };
};

export default function AmcCalculatorPage() {
  return <AmcCalculator />;
}
