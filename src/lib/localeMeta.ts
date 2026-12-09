import type { Metadata } from "next";
import { fetchSite } from "@/lib/site";
import { localizePath } from "@/lib/localePath";
import { serverLang } from "@/lib/serverLang";

// The canonical address and the hreflang links of a page. Every page exists in English at its plain address and in Arabic at /ar/<address>;
// each version names itself as canonical and points to the other, plus "x-default" (the plain address) for visitors in any other language.
// `custom` is a canonical typed by the owner in the admin for that page: a full web address is used as it is (and no language links are
// given), a path is used for both languages like any other path.
export async function localeAlternates(path: string, custom?: string): Promise<NonNullable<Metadata["alternates"]>> {
  if (custom && !custom.startsWith("/")) return { canonical: custom };
  const base = custom || path;
  const [lang, site] = await Promise.all([serverLang(), fetchSite()]);
  // Only a site whose plain addresses are English has an Arabic twin under /ar.
  if (site.settings.defaultLocale !== "en") return { canonical: base };
  return {
    canonical: localizePath(base, lang),
    languages: { en: localizePath(base, "en"), ar: localizePath(base, "ar"), "x-default": localizePath(base, "en") },
  };
}
