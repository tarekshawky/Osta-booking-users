"use client";

import { bookingLink } from "@/lib/quickBooking";
import { ArrowUpRight, Phone, Star } from "lucide-react";
import { ReviewerFaces } from "@/components/cms/ReviewerFaces";
import { SmartLink, oneOf, useBi, useAltText } from "@/components/cms/blockShared";
import { DynamicIcon } from "@/components/DynamicIcon";
import { useLanguage } from "@/lib/language-context";
import { sameSitePicture } from "@/lib/media";
import { useSite } from "@/lib/site-context";
import type { Bi, Cta, CmsBlock } from "@/lib/cms";
import type { BlockData } from "@/lib/cms-data";
import { headingLines, pickPlan, pickReviews, pickService, planSentence, priceFromLabel, whatsappHref } from "@/lib/mascotHero";
import s from "./MascotHero.module.css";

type Props = {
  heading?: Bi; chips?: { icon: string }[]; mascotUrl?: string; mascotAlt?: Bi; mascotSize?: number; theme?: string; drawings?: string;
  pills?: { icon: string; label: Bi }[]; showPlan?: string; planName?: string; planExtra?: Bi; planLink?: string; buttons?: Cta[];
  whatsappButton?: string; whatsappLabel?: Bi; showService?: string; serviceSlug?: string; showReviews?: string; reviewsBranch?: string;
};

// The admin's media library serves several widths; the mascot is the page's one important picture, so it loads first.
// It is asked for on this website's own address, which saves the time of connecting to the admin.
function mascotSources(url: string) {
  if (!/\/api\/media\/[^/?]+$/.test(url)) return { src: url };
  const u = sameSitePicture(url);
  return { src: `${u}?w=640`, srcSet: `${u}?w=480 480w, ${u}?w=640 640w, ${u}?w=960 960w, ${u}?w=1600 1600w` };
}

// The width the picture is drawn at (see .mascot in the style file): on computer screens it follows the height of the window.
const mascotSizes = (size: number) => `(max-width: 639px) 80vw, (max-width: 1023px) 520px, calc(clamp(520px, 100vh - 120px, 650px) * ${size})`;

// Line drawings on the panel: decoration only, with no words in them.
function Drawings() {
  return (
    <div className={s.drawings} aria-hidden>
      <svg className={s.dWrench} viewBox="0 0 24 24"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.2L3 17.8 6.2 21l6.3-6.3a4 4 0 0 0 5.2-5.4l-2.6 2.6-2.8-.4-.4-2.8z" /></svg>
      <svg className={s.dUnit} viewBox="0 0 170 60"><rect x="2" y="4" width="166" height="52" rx="12" /><path d="M24 22h38M20 36h126M24 45h118" /><circle cx="148" cy="19" r="3" /></svg>
      <svg className={s.dGauge} viewBox="0 0 66 66"><circle cx="33" cy="33" r="31" /><circle cx="33" cy="33" r="3" /><path d="M33 33l14-17M13 38h6M47 38h6M33 12v6" /></svg>
      <svg className={s.dFan} viewBox="0 0 82 82"><circle cx="41" cy="41" r="36" strokeWidth="8" strokeDasharray="5 3" /><circle cx="41" cy="41" r="24" /><circle cx="41" cy="41" r="9" /></svg>
      <svg className={s.dSnow} viewBox="0 0 24 24"><path d="M12 2v20M3.3 7l17.4 10M20.7 7L3.3 17M9.5 3.5L12 6l2.5-2.5M9.5 20.5L12 18l2.5 2.5" /></svg>
    </div>
  );
}

export function MascotHero({ block, data }: { block: CmsBlock; data: BlockData }) {
  const p = block.props as Props;
  const bi = useBi();
  const altText = useAltText();
  const { lang } = useLanguage();
  const { settings } = useSite();
  const ar = lang === "ar";

  const lines = headingLines(bi(p.heading));
  const chips = p.chips ?? [];
  const pills = (p.pills ?? []).filter((x) => bi(x.label));
  const plan = p.showPlan !== "no" ? pickPlan(data.maintenance[""]?.packages ?? [], p.planName ?? "") : null;
  const service = p.showService !== "no" ? pickService(data.services, p.serviceSlug ?? "") : null;
  const reviews = p.showReviews !== "no" ? pickReviews(data.locations, p.reviewsBranch ?? "") : null;
  const wa = p.whatsappButton !== "no" ? whatsappHref(settings.whatsapp, ar ? settings.whatsappMessageAr : settings.whatsappMessageEn) : "";
  const buttons = (p.buttons ?? []).filter((b) => bi(b.label) && b.url);
  const size = Math.min(130, Math.max(60, Number(p.mascotSize) || 100)) / 100;

  // Drawn twice and one copy hidden by CSS: under the heading on phones and short screens, in the plan block otherwise.
  const actions = (where: string) => (buttons.length || wa ? (
    <div className={`${s.actions} ${where}`}>
      {buttons.map((b, i) => <SmartLink key={b.url + i} href={bookingLink(b.url, bi(b.label))} className={i === 0 ? s.primary : s.secondary}>{bi(b.label)}</SmartLink>)}
      {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className={s.secondary}><Phone size={16} aria-hidden /> {bi(p.whatsappLabel) || "WhatsApp"}</a>}
    </div>
  ) : null);

  const reviewBody = reviews && (
    <>
      <ReviewerFaces reviewers={reviews.reviewers} className={s.faces} iconSize={20} />
      <span className={s.reviewText}>
        <span className={s.stars} aria-hidden>{Array.from({ length: Math.round(Math.min(5, reviews.value)) }, (_, i) => <Star key={i} size={13} fill="currentColor" />)}</span>
        <span>{ar ? `${reviews.count.toLocaleString("en-US")} تقييم على Google · ${reviews.value.toFixed(1)}` : `Google · ${reviews.value.toFixed(1)} · ${reviews.count.toLocaleString("en-US")} Reviews`}</span>
      </span>
    </>
  );

  return (
    <section className={s.root} data-theme={oneOf(p.theme, ["dark", "light", "system"] as const, "dark")}>
      <div className={s.stage}>
        <div className={s.intro}>
          {lines.length > 0 && (
            <h1 className={s.heading}>
              {lines.map((line, i) => (
                <span key={i} className={s.line}>
                  {i === 0 && chips.length > 0 ? (
                    // The last word and the icons wrap together, so an icon is never left alone on a narrow screen.
                    <>
                      {line.slice(0, line.lastIndexOf(" ") + 1)}
                      <span className={s.keep}>
                        {line.slice(line.lastIndexOf(" ") + 1)}
                        {chips.map((c, n) => <span key={n} className={`${s.chip} ${n === chips.length - 1 && chips.length > 1 ? s.chipSolid : ""}`} aria-hidden><DynamicIcon name={c.icon} size={22} /></span>)}
                      </span>
                    </>
                  ) : line}
                  {i < lines.length - 1 ? " " : ""}
                </span>
              ))}
            </h1>
          )}
          {actions(s.topActions)}
        </div>

        <div className={s.panelBig} aria-hidden />
        <div className={s.panelSide} aria-hidden />
        {p.drawings !== "no" && <Drawings />}

        {p.mascotUrl && (
          <div className={s.mascot} data-size={Math.round(size * 100)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img {...mascotSources(p.mascotUrl)} sizes={mascotSizes(size)} alt={altText(bi(p.mascotAlt), bi(p.heading))} width={1254} height={1254} fetchPriority="high" decoding="async" />
          </div>
        )}

        {reviews && (reviews.url
          ? <a href={reviews.url} target="_blank" rel="noopener noreferrer" className={s.reviews}>{reviewBody}</a>
          : <div className={s.reviews}>{reviewBody}</div>)}

        {pills.map((x, i) => <p key={i} className={`${s.pill} ${i === 0 ? s.pillStart : s.pillEnd}`}><DynamicIcon name={x.icon} size={16} /> {bi(x.label)}</p>)}

        {plan && (
          <div className={s.plan}>
            <p className={s.planName}>{ar ? plan.nameAr || plan.nameEn : plan.nameEn}</p>
            {(ar ? plan.badgeAr : plan.badgeEn) && <p className={s.planBadge}>{ar ? plan.badgeAr : plan.badgeEn}</p>}
            <p className={s.planText}>{planSentence(plan, lang === "ar" ? "ar" : "en", bi(p.planExtra))}</p>
            {p.planLink && <SmartLink href={p.planLink} className={s.arrow}><ArrowUpRight size={22} aria-hidden /><span className={s.srOnly}>{ar ? "تفاصيل الباقة" : "Plan details"}</span></SmartLink>}
          </div>
        )}
        {actions(s.panelActions)}

        {service && (
          <SmartLink href={`/services/${service.slug}`} className={s.service}>
            <span className={s.serviceIcon} aria-hidden><DynamicIcon name={service.iconName || "Snowflake"} size={24} /></span>
            <span><span className={s.serviceName}>{ar ? service.nameAr || service.nameEn : service.nameEn}</span><span className={s.servicePrice}>{priceFromLabel(service.priceFrom, ar ? "ar" : "en")}</span></span>
          </SmartLink>
        )}
      </div>
    </section>
  );
}
