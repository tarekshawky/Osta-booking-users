"use client";

import { MenuBadge } from "./MenuBadge";
import Link from "@/components/LocaleLink";
import { isActivePath } from "@/lib/nav";
import { SiteLogo } from "./SiteLogo";
import { useBarePathname, useLanguage } from "@/lib/language-context";
import { useSite } from "@/lib/site-context";
import { telHref, whatsappHref } from "@/lib/site";
import { OPEN_CONSENT_EVENT } from "@/components/ConsentManager";
import { WhatsAppPopup } from "@/components/WhatsAppPopup";
import { RevealEmail } from "@/components/RevealEmail";
import { BodyCodeSlot } from "@/components/CodeInjection";
import { SOCIAL_ICONS } from "@/lib/socialIcons";


const FOOT_LINK = "transition-colors hover:text-accent-2 hover:underline underline-offset-4";
const FOOT_ACTIVE = "!text-accent-2 font-medium";

type FooterLink = { url: string; labelEn: string; labelAr: string; newTab: boolean; showDesktop: boolean; showMobile: boolean; badgeEn?: string; badgeAr?: string };

function LinkList({ items, pathname, pick }: { items: FooterLink[]; pathname: string; pick: (en: string, ar: string) => string }) {
  return (
    <ul className="flex flex-col gap-2 text-sm text-text-muted">
      {items.filter((m) => m.showDesktop || m.showMobile).map((m) => (
        <li key={m.url + m.labelEn}>
          {m.url.startsWith("/") && !m.newTab ? (
            <Link prefetch={false} href={m.url} className={`${FOOT_LINK} ${isActivePath(pathname, m.url) ? FOOT_ACTIVE : ""}`} {...(isActivePath(pathname, m.url) ? { "aria-current": "page" as const } : {})}>{pick(m.labelEn, m.labelAr)}<MenuBadge item={m} /></Link>
          ) : m.url ? (
            <a href={m.url} className={FOOT_LINK} {...(m.newTab || m.url.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{pick(m.labelEn, m.labelAr)}<MenuBadge item={m} /></a>
          ) : (
            <span>{pick(m.labelEn, m.labelAr)}<MenuBadge item={m} /></span>
          )}
        </li>
      ))}
    </ul>
  );
}

// whatsappMessage: what the floating WhatsApp button starts the chat with on this page, instead of the site's usual text.
export function MarketingFooter({ whatsappMessage }: { whatsappMessage?: string } = {}) {
  const { t, lang } = useLanguage();
  const pathname = useBarePathname();
  const { settings, menus, social, integrations, serviceAreas } = useSite();
  const hasTracking = !!(integrations?.requireConsent && (integrations.gtmId || integrations.ga4Id || integrations.metaPixelId));
  const year = new Date().getFullYear();
  const ar = lang === "ar";
  const servicesMenu = menus.services ?? [];
  const locationsMenu = menus.locations ?? [];
  const pick = (en: string, arText: string) => (ar ? arText || en : en || arText);

  return (
    <>
    <footer className="border-t border-card-border bg-bg-elevated">
      {/* Floating WhatsApp chat on every public page (controlled in Site & Contact). */}
      <WhatsAppPopup message={whatsappMessage} />
      <div className={`mx-auto grid max-w-6xl gap-8 px-5 py-12 sm:grid-cols-2 ${servicesMenu.length > 0 ? "lg:grid-cols-5" : "lg:grid-cols-4"}`}>
        <div>
          <SiteLogo size="xl" />
          <p className="mt-3 text-sm text-text-muted">{pick(settings.taglineEn, settings.taglineAr)}</p>
          {social.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2">
              {social.map((s) => {
                const icon = SOCIAL_ICONS[s.platform];
                const name = s.label || icon?.name || s.platform;
                return (
                  <li key={s.url}>
                    {/* The same round button as before. A known platform shows its official icon (and takes its own colour on hover); anything else keeps the two-letter badge. */}
                    <a
                      href={s.url} target="_blank" rel="noopener noreferrer" aria-label={name} title={name}
                      data-social={icon ? s.platform : undefined}
                      className={`flex h-9 min-w-9 items-center justify-center rounded-full border border-card-border px-2 text-xs font-bold uppercase text-text-muted transition-colors ${icon ? "hover:border-[var(--brand)] hover:bg-[color-mix(in_srgb,var(--brand)_14%,transparent)] hover:text-[var(--brand)] focus-visible:border-[var(--brand)] focus-visible:text-[var(--brand)]" : "hover:border-accent hover:text-accent-2"}`}
                    >
                      {icon ? <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" fill="currentColor" role="img" aria-hidden="true"><path d={icon.path} /></svg> : name.slice(0, 2)}
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {servicesMenu.length > 0 && (
          <div>
            <h3 className="mb-3 text-sm font-semibold text-text">{t("footer.services")}</h3>
            <LinkList items={servicesMenu} pathname={pathname} pick={pick} />
          </div>
        )}

        <div>
          <h3 className="mb-3 text-sm font-semibold text-text">{t("footer.quickLinks")}</h3>
          <LinkList items={menus.footer} pathname={pathname} pick={pick} />
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold text-text">{t("footer.getInTouch")}</h3>
          <ul className="flex flex-col gap-2 text-sm text-text-muted">
            {settings.whatsapp && (
              <li>
                <a href={whatsappHref(settings, lang)} target="_blank" rel="noopener noreferrer" className={FOOT_LINK}>
                  WhatsApp: <span dir="ltr">{settings.phone || `+${settings.whatsapp}`}</span>
                </a>
              </li>
            )}
            {settings.phone && !settings.whatsapp && (
              <li><a href={telHref(settings.phone)} className={FOOT_LINK} dir="ltr">{settings.phone}</a></li>
            )}
            {settings.emailEnc && <li><RevealEmail className={`${FOOT_LINK} text-start`}>{(email) => email ?? t("contact.email")}</RevealEmail></li>}
            {pick(settings.addressEn, settings.addressAr) && <li><address className="whitespace-pre-line not-italic">{pick(settings.addressEn, settings.addressAr)}</address></li>}
            {pick(settings.hoursEn, settings.hoursAr) && <li>{pick(settings.hoursEn, settings.hoursAr)}</li>}
            <li><Link prefetch={false} href="/contact-us" className={`${FOOT_LINK} ${isActivePath(pathname, "/contact-us") ? FOOT_ACTIVE : ""}`}>{t("nav.contact")}</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold text-text">{locationsMenu.length > 0 ? t("footer.locations") : t("footer.areasWeCover")}</h3>
          {locationsMenu.length > 0 ? (
            <LinkList items={locationsMenu} pathname={pathname} pick={pick} />
          ) : (
          <p className="text-sm text-text-muted">{(serviceAreas.length ? serviceAreas.map((a) => pick(a.nameEn, a.nameAr)) : settings.footerAreas.map((a) => pick(a.en, a.ar))).join(" · ")}</p>
          )}
        </div>
      </div>

      <div className="border-t border-card-border px-5 py-5 text-center text-xs text-text-faint">
        <a href="https://tarekshawky.vercel.app" target="_blank" rel="noopener noreferrer" className="inline-block py-2 transition-colors hover:text-accent-2 hover:underline">
          © {year} tarekshawky. {pick(settings.copyrightEn, settings.copyrightAr)}
        </a>
        {/* Always here, whatever the admin's footer menu holds: the terms must be one click away from every page. */}
        <Link prefetch={false} href="/policies/terms-and-conditions" className="ms-3 inline-block py-2 underline hover:text-text">{ar ? "الشروط والأحكام" : "Terms & Conditions"}</Link>
        {hasTracking && (
          <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_CONSENT_EVENT))} className="ms-3 inline-block py-2 underline hover:text-text">
            {ar ? "إعدادات ملفات تعريف الارتباط" : "Cookie settings"}
          </button>
        )}
      </div>
    </footer>
    <BodyCodeSlot />
    </>
  );
}
