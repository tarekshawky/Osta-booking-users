import { headers } from "next/headers";
import { fetchSite } from "@/lib/site";
import { LANG_HEADER, localizePath, type SiteLang } from "@/lib/localePath";

// The language of the page being rendered, known on the server (for page titles, descriptions and redirects). The address decides:
// /ar/... is Arabic (the proxy marks those requests), every other address uses the default language set in the admin. A visitor's own
// choice is kept in the browser and only used to send them to the matching address (see LanguageProvider), never to change a page's language.
export async function serverLang(): Promise<SiteLang> {
  if ((await headers()).get(LANG_HEADER) === "ar") return "ar";
  return (await fetchSite()).settings.defaultLocale;
}

export const pick = (lang: "en" | "ar", en: string | null | undefined, ar: string | null | undefined) =>
  (lang === "ar" ? ar || en : en || ar) ?? "";

// An address in the language of the page being rendered (for redirects, which must keep a visitor on /ar).
export async function langHref(path: string): Promise<string> {
  return localizePath(path, await serverLang());
}
