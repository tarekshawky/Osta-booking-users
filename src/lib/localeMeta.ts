import type { Metadata } from "next";
import { fetchSite } from "@/lib/site";
import { localizePath } from "@/lib/localePath";
import { ownPath } from "@/lib/ownAddress";
import { serverLang } from "@/lib/serverLang";
import { SITE_URL } from "@/lib/siteUrl";

// The canonical address and the hreflang links of a page. Every page exists in English at its plain address and in Arabic at /ar/<address>;
// each version names itself as canonical and points to the other, plus "x-default" (the plain address) for visitors in any other language.
// `custom` is a canonical typed by the owner in the admin for that page: another website's address is used as it is (and no language links
// are given); a path, or a full address of this website, is used for both languages like any other path.
export async function localeAlternates(path: string, custom?: string): Promise<NonNullable<Metadata["alternates"]>> {
  const own = custom ? ownPath(custom, SITE_URL) : "";
  if (own && !own.startsWith("/")) return { canonical: own };
  const base = own || path;
  const [lang, site] = await Promise.all([serverLang(), fetchSite()]);
  // Only a site whose plain addresses are English has an Arabic twin under /ar.
  if (site.settings.defaultLocale !== "en") return { canonical: base };
  return {
    canonical: localizePath(base, lang),
    languages: { "en-AE": localizePath(base, "en"), "ar-AE": localizePath(base, "ar"), "x-default": localizePath(base, "en") },
  };
}
