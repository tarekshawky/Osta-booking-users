// The Arabic version of the site lives under /ar (the English pages keep their plain addresses). A middleware-style proxy
// (src/proxy.ts) serves /ar/<page> with the same pages as /<page> and tells them the language, so every page exists once in
// code and twice on the web, with hreflang links between the two.
// This file is plain functions only, so the server, the browser and the tests can all use it.

export type SiteLang = "en" | "ar";

export const AR_PREFIX = "/ar";
export const LANG_HEADER = "x-osta-lang";

// Things that are not pages and keep one address in every language: the API, pictures, build files and anything that looks like a file.
const NOT_A_PAGE = /^\/(?:api|media|_next)(?:[/?#]|$)|^\/[^?#]*\.[A-Za-z0-9]{2,5}(?:[?#]|$)|^\/(?:icon|apple-icon)(?:[/?#]|$)/;

export function isPagePath(href: string): boolean {
  return href.startsWith("/") && !href.startsWith("//") && !NOT_A_PAGE.test(href);
}

// "/ar/services?x=1" -> { lang: "ar", path: "/services?x=1" }; anything else is English.
export function splitLocale(path: string): { lang: SiteLang; path: string } {
  if (path === AR_PREFIX || path.startsWith(`${AR_PREFIX}/`) || path.startsWith(`${AR_PREFIX}?`) || path.startsWith(`${AR_PREFIX}#`)) {
    const rest = path.slice(AR_PREFIX.length);
    return { lang: "ar", path: rest === "" ? "/" : rest.startsWith("/") ? rest : `/${rest}` };
  }
  return { lang: "en", path };
}

// The address of a page in the given language. Other addresses (outside links, files, the API) come back unchanged.
export function localizePath(href: string, lang: SiteLang): string {
  if (!isPagePath(href)) return href;
  const { path } = splitLocale(href);
  if (lang !== "ar") return path;
  if (path === "/") return AR_PREFIX;
  if (path.startsWith("/?")) return `${AR_PREFIX}${path.slice(1)}`;
  if (path.startsWith("/#")) return `${AR_PREFIX}${path.slice(1)}`;
  return `${AR_PREFIX}${path}`;
}

// Same page in the other language, for the language switch and for hreflang links.
export const otherLang = (lang: SiteLang): SiteLang => (lang === "ar" ? "en" : "ar");
