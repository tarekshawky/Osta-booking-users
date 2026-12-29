"use client";

import { Logo } from "./Logo";
import { useSite } from "@/lib/site-context";
import { useLanguage } from "@/lib/language-context";

// The admin-uploaded logo if there is one, otherwise the built-in OSTA wordmark.
export function SiteLogo({ size = "md" }: { size?: "sm" | "md" | "lg" | "xl" | "nav" }) {
  const { settings } = useSite();
  const { lang } = useLanguage();
  if (!settings.logoUrl) return <Logo size={size === "xl" || size === "nav" ? "lg" : size} />;
  // xl is 10rem tall from tablet width up; phones get a smaller one so the sticky header doesn't fill the screen. "nav" is the
  // header's: on computer screens it is smaller, and pulled into the empty space the picture has above and below the lettering,
  // so the bar stays slim and the page below it gets the room.
  const h = { sm: "h-6", md: "h-8", lg: "h-12", xl: "h-20 md:h-[10rem]", nav: "h-20 md:h-[10rem] lg:h-[6.5rem] lg:-my-3" }[size];
  // Media-library logos come in several widths; the logo is at most 160px tall (320px on high-density screens), so ask for the small ones,
  // close to the size on screen.
  const lib = /\/api\/media\/[^/?]+$/.test(settings.logoUrl);
  const src = lib ? `${settings.logoUrl}?w=160` : settings.logoUrl;
  const srcSet = lib ? [120, 160, 240, 320, 480].map((w) => `${settings.logoUrl}?w=${w} ${w}w`).join(", ") : undefined;
  // The logo is as wide as it is tall, so its width on screen follows the heights above: a phone only needs the small copy.
  // The header asks for the same copy as the footer, although it shows it smaller on computers: with two different copies the browser
  // used the larger, already saved one for both and warned that the smaller one was preloaded for nothing.
  const big = "(min-width: 768px) 160px, 80px";
  const sizes = { sm: "24px", md: "32px", lg: "48px", xl: big, nav: big }[size];
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} srcSet={srcSet} sizes={lib ? sizes : undefined} alt={lang === "ar" ? settings.siteNameAr : settings.siteNameEn} width={160} height={160} className={`osta-site-logo ${h} w-auto max-w-[60vw] object-contain`} />;
}
