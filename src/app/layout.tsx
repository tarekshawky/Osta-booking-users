import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Cairo } from "next/font/google";
import { cookies } from "next/headers";
import { preconnect } from "react-dom";
import { ERP_ORIGIN } from "@/lib/api";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { LanguageProvider } from "@/lib/language-context";
import { SiteProvider } from "@/lib/site-context";
import { ConsentManager } from "@/components/ConsentManager";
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

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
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
  const stored = cookieStore.get("osta_lang_choice")?.value;
  const site = await fetchSite();
  // A visitor's own choice (cookie) wins; otherwise use the language the admin picked as default.
  const initialLang: Lang = stored === "ar" || stored === "en" ? stored : site.settings.defaultLocale;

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
            <GlobalCode />
            <RememberPage />
          </LanguageProvider>
        </SiteProvider>
      </body>
    </html>
  );
}
