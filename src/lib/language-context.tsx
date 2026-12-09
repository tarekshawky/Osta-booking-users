"use client";

import { createContext, useCallback, useContext, useEffect, useMemo } from "react";
import { usePathname, useRouter } from "next/navigation";
import { localizePath, otherLang, splitLocale } from "./localePath";
import { Lang, TranslationKey, translate } from "./i18n";

// Only a language the visitor picked themselves is remembered. (Earlier versions saved the default on first visit, which
// made the admin's "default language" setting ineffective for anyone who had already visited; the new name starts clean.)
const STORAGE_KEY = "osta_lang_choice";
const COOKIE_KEY = "osta_lang_choice";

function persistLang(next: Lang) {
  window.localStorage.setItem(STORAGE_KEY, next);
  document.cookie = `${COOKIE_KEY}=${next}; path=/; max-age=31536000; samesite=lax`;
}

type LanguageState = {
  lang: Lang;
  dir: "ltr" | "rtl";
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  t: (key: TranslationKey) => string;
};

const LanguageContext = createContext<LanguageState | null>(null);

export function LanguageProvider({
  children,
  initialLang = "en",
}: {
  children: React.ReactNode;
  initialLang?: Lang;
}) {
  // The address decides the language (/ar/... is Arabic), so the language never changes without a new address.
  const lang = initialLang;

  useEffect(() => {
    // A visitor who chose Arabic earlier and arrives on an English address is sent to the Arabic address of the same page.
    // The other way round never happens: anyone who opens an /ar link (from a search result, a message) stays on it.
    // Pages that name their language themselves (?lang=) are left alone.
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored !== "ar" && stored !== "en") return;
    persistLang(stored);
    if (stored === "ar" && lang === "en" && !new URLSearchParams(window.location.search).has("lang")) {
      const { path } = splitLocale(window.location.pathname);
      window.location.replace(localizePath(path, "ar") + window.location.search + window.location.hash);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = lang;
  }, [lang]);

  // Choosing a language remembers the choice and opens the same page at the other language's address.
  const setLang = useCallback((next: Lang) => {
    persistLang(next);
    if (next === lang) return;
    const { path } = splitLocale(window.location.pathname);
    window.location.assign(localizePath(path, next) + window.location.search + window.location.hash);
  }, [lang]);

  const toggleLang = useCallback(() => setLang(otherLang(lang)), [lang, setLang]);

  const t = useCallback((key: TranslationKey) => translate(key, lang), [lang]);

  const value = useMemo(
    () => ({ lang, dir: (lang === "ar" ? "rtl" : "ltr") as "ltr" | "rtl", setLang, toggleLang, t }),
    [lang, setLang, toggleLang, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}

// The language when there may be no provider (error pages), and the helpers that keep addresses in the visitor's language.
export const useLangOrDefault = (): Lang => useContext(LanguageContext)?.lang ?? "en";

// Turns "/services" into "/ar/services" while the page is Arabic. Use it for router.push / router.replace and anything else that opens a page.
export function useLocaleHref(): (href: string) => string {
  const lang = useLangOrDefault();
  return useCallback((href: string) => localizePath(href, lang), [lang]);
}

// The current page's address without the /ar prefix, so menus can tell which page is open in either language.
export function useBarePathname(): string {
  return splitLocale(usePathname() ?? "/").path;
}

// The Next router whose push / replace open pages in the visitor's language (back, refresh and the rest are the normal router's).
export function useLocaleRouter() {
  const router = useRouter();
  const lang = useLangOrDefault();
  return useMemo(
    () => ({
      ...router,
      push: (href: string, options?: Parameters<typeof router.push>[1]) => router.push(localizePath(href, lang), options),
      replace: (href: string, options?: Parameters<typeof router.replace>[1]) => router.replace(localizePath(href, lang), options),
    }),
    [router, lang]
  );
}
