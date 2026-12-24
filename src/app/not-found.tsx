import type { Metadata } from "next";
import Link from "@/components/LocaleLink";
import { MarketingNav } from "@/components/MarketingNav";
import { MarketingFooter } from "@/components/MarketingFooter";
import { serverLang } from "@/lib/serverLang";
import s from "./not-found.module.css";

// Shown for any address that has no page, and wherever a page calls notFound(). The server answers these with status 404.
const TEXT = {
  en: {
    title: "Page not found",
    body: "The address may have changed, or the link was typed wrongly. The website is working: carry on from here.",
    home: "Home page",
    book: "Book a visit",
    services: "Our services",
    contact: "Contact us",
  },
  ar: {
    title: "الصفحة غير موجودة",
    body: "ربما تغيّر عنوانها أو كُتب الرابط بشكل غير صحيح. الموقع يعمل، ويمكنك المتابعة من هنا.",
    home: "الصفحة الرئيسية",
    book: "احجز زيارة",
    services: "خدماتنا",
    contact: "تواصل معنا",
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXT[await serverLang()].title, robots: { index: false, follow: true } };
}

export default async function NotFound() {
  const t = TEXT[await serverLang()];
  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav />
      <main className="flex-1">
        <section className={s.page}>
          <p className={s.code} aria-hidden="true">404</p>
          <h1 className={s.title}>{t.title}</h1>
          <p className={s.body}>{t.body}</p>
          <nav className={s.actions}>
            <Link href="/book" className={s.primary}>{t.book}</Link>
            <Link href="/" className={s.secondary}>{t.home}</Link>
            <Link href="/services" className={s.secondary}>{t.services}</Link>
            <Link href="/contact" className={s.secondary}>{t.contact}</Link>
          </nav>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
