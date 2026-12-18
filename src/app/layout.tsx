import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Cairo } from "next/font/google";
import { cookies, headers } from "next/headers";
import { LANG_HEADER } from "@/lib/localePath";
import { preconnect } from "react-dom";
import { ERP_ORIGIN } from "@/lib/api";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { LanguageProvider } from "@/lib/language-context";
import { SiteProvider } from "@/lib/site-context";
import { ConsentManager } from "@/components/ConsentManager";
import { AgentTools } from "@/components/AgentTools";
import { Measure } from "@/components/Measure";
import { fetchSite } from "@/lib/site";
import type { Lang } from "@/lib/i18n";
import { SITE_URL } from "@/lib/siteUrl";
import { GlobalCode } from "@/components/CodeInjection";
import { RememberPage } from "@/components/RememberPage";
import { BAR_COLOR, THEME_COOKIE, themeFrom } from "@/lib/theme";
import { encodeEmail } from "@/lib/emailMask";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// Used in one rare spot (the job application code): fetched only when a page really shows text in it, never preloaded.
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  preload: false,
});

// The Arabic font: English pages never use it, so it is not preloaded there; the browser fetches the needed part when Arabic text is shown.
const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  preload: false,
});

export async function generateMetadata(): Promise<Metadata> {
  const { settings, integrations } = await fetchSite();
  const iconVersion = settings.faviconUrl ? `?v=${encodeURIComponent(settings.faviconUrl.slice(-12))}` : "";
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: settings.siteNameEn, template: `%s | ${settings.siteNameEn}` },
    description: settings.descriptionEn || undefined,
    robots: settings.allowIndexing ? { index: true, follow: true } : { index: false, follow: false },
    // Small PNG versions of the favicon chosen in the admin (see src/lib/favicon.ts). The version in the address makes browsers
    // fetch the new picture when it is changed.
    icons: {
      icon: [{ url: `/favicon.ico${iconVersion}`, sizes: "48x48", type: "image/png" }, { url: `/icon${iconVersion}`, sizes: "192x192", type: "image/png" }],
      apple: `/apple-icon${iconVersion}`,
    },
    // Ownership checks for Google Search Console and Bing: plain meta tags, no cookies, no consent needed.
    ...(integrations?.searchConsoleToken || integrations?.bingToken
      ? { verification: { ...(integrations.searchConsoleToken ? { google: integrations.searchConsoleToken } : {}), ...(integrations.bingToken ? { other: { "msvalidate.01": integrations.bingToken } } : {}) } }
      : {}),
  };
}

export async function generateViewport(): Promise<Viewport> {
  return { themeColor: BAR_COLOR[themeFrom((await cookies()).get(THEME_COOKIE)?.value)] };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // The logo and the pictures come from the admin's address: open that connection while the page is still being read.
  preconnect(ERP_ORIGIN);
  const cookieStore = await cookies();
  const site = await fetchSite();
  // The address decides the language: /ar/... is Arabic (the proxy marks it), anything else uses the admin's default language.
  const initialLang: Lang = (await headers()).get(LANG_HEADER) === "ar" ? "ar" : site.settings.defaultLocale;

  return (
    <html
      lang={initialLang}
      dir={initialLang === "ar" ? "rtl" : "ltr"}
      data-theme={themeFrom(cookieStore.get(THEME_COOKIE)?.value)}
      className={`${geistSans.variable} ${geistMono.variable} ${cairo.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-bg">
        <SiteProvider site={{ ...site, settings: { ...site.settings, email: "", emailEnc: encodeEmail(site.settings.email) } }}>
          <LanguageProvider initialLang={initialLang}>
            <AuthProvider>{children}</AuthProvider>
            <ConsentManager />
            <Measure />
            <AgentTools />
            <GlobalCode />
            <RememberPage />
          </LanguageProvider>
        </SiteProvider>
      </body>
    </html>
  );
}
