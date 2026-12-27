"use client";

import { bookingLink } from "@/lib/quickBooking";
import Link from "@/components/LocaleLink";
import { ArrowRight, Check, ChevronRight, MapPin, Phone, Plus, Star, User, RefreshCw } from "lucide-react";
import { SmartLink, imgProps, oneOf, useBi, useAltText } from "@/components/cms/blockShared";
import { DynamicIcon } from "@/components/DynamicIcon";
import { RichInline } from "@/components/cms/RichInline";
import { useLanguage } from "@/lib/language-context";
import { useSite } from "@/lib/site-context";
import type { Bi, CmsBlock, Cta } from "@/lib/cms";
import type { BlockData } from "@/lib/cms-data";
import { ReviewerFaces } from "@/components/cms/ReviewerFaces";
import { pickReviews, priceFromLabel, whatsappHref } from "@/lib/mascotHero";
import { consentedReviews, pickServices, planFeatures, planPrice, provenFigures, type Figure, type HomeItem, type Review } from "@/lib/homeSections";
import s from "./HomeSection.module.css";

type Props = {
  kind?: string; theme?: string; heading?: Bi; subtitle?: Bi; items?: HomeItem[]; figures?: Figure[]; reviews?: Review[]; slugs?: string; count?: number;
  googleFigures?: string; reviewsBranch?: string; buttons?: Cta[]; planButton?: Bi; planLink?: string; whatsappButton?: string; whatsappLabel?: Bi; mascotUrl?: string; mascotAlt?: Bi;
};

// Eight colour pairs for the icon tiles and the covers: classes in the style file (t0 to t7), not a style written on each element.
const TINT_COUNT = 8;

// The character in the last section is drawn 220px wide on phones and 340px above that: ask for a picture close to it.
function ctaPicture(url: string) {
  if (!/\/api\/media\/[^/?]+$/.test(url)) return { src: url };
  return { src: `${url}?w=360`, srcSet: [240, 360, 480, 640, 960].map((w) => `${url}?w=${w} ${w}w`).join(", "), sizes: "(max-width: 639px) 220px, 340px", width: 360, height: 360 };
}

export function HomeSection({ block, data }: { block: CmsBlock; data: BlockData }) {
  const p = block.props as Props;
  const bi = useBi();
  const altText = useAltText();
  const { lang } = useLanguage();
  const { settings, serviceAreas } = useSite();
  const ar = lang === "ar";
  const kind = p.kind ?? "trust";
  const items = (p.items ?? []).filter((i) => bi(i.title));
  let body: React.ReactNode = null;

  if (kind === "trust" && items.length) {
    body = (
      <ul className={s.trust}>
        {items.map((i, n) => <li key={n} className={s.card}><span className={`${s.tile} ${s[`t${(n + 2) % TINT_COUNT}`]}`} aria-hidden><DynamicIcon name={i.icon || "Check"} size={18} /></span><span><strong>{bi(i.title)}</strong><small>{bi(i.text)}</small></span></li>)}
      </ul>
    );
  }

  if (kind === "services") {
    const list = pickServices(data.services, p.slugs ?? "", p.count);
    if (list.length) body = (
      <ul className={s.four}>
        {list.map((x, n) => (
          <li key={x.slug}>
            <Link prefetch={false} href={`/services/${x.slug}`} className={`${s.card} ${s.service}`}>
              <span className={`${s.tile} ${s[`t${n % TINT_COUNT}`]}`} aria-hidden><DynamicIcon name={x.iconName || "Wrench"} size={20} /></span>
              <strong>{ar ? x.nameAr || x.nameEn : x.nameEn}</strong>
              <small className={s.clamp}>{ar ? x.shortDescriptionAr || x.shortDescriptionEn : x.shortDescriptionEn}</small>
              <span className={s.foot}><span>{x.priceFrom ? priceFromLabel(x.priceFrom, ar ? "ar" : "en") : ""}</span><span className={s.go} aria-hidden><ChevronRight size={15} /></span></span>
            </Link>
          </li>
        ))}
      </ul>
    );
  }

  if ((kind === "steps") && items.length) {
    body = (
      <ol className={s.steps}>
        {items.map((i, n) => <li key={n} className={s.card}><span className={s.stepHead} aria-hidden><span className={s.number}>{n + 1}</span><DynamicIcon name={i.icon || "Check"} size={18} /></span><strong>{bi(i.title)}</strong><small>{bi(i.text)}</small></li>)}
      </ol>
    );
  }

  if (kind === "plans") {
    const home = data.maintenance[""];
    const list = (home?.packages ?? []).slice(0, Math.max(1, Number(p.count) || 4));
    if (list.length) body = (
      // A sideways list on phones: reachable with the keyboard, and the next card shows at the edge.
      <ul className={`${s.four} ${s.swipe}`} tabIndex={0} aria-label={bi(p.heading)}>
        {list.map((plan) => (
          <li key={plan.id} className={`${s.card} ${s.plan} ${plan.highlighted ? s.best : ""}`}>
            {plan.highlighted && (ar ? plan.badgeAr : plan.badgeEn) && <span className={s.badge}>{ar ? plan.badgeAr : plan.badgeEn}</span>}
            <h3>{ar ? plan.nameAr || plan.nameEn : plan.nameEn}</h3>
            <p className={s.price}>{plan.price !== null ? <><span>{ar ? `${planPrice(plan.price)} درهم` : `AED ${planPrice(plan.price)}`}</span><small>{ar ? "/ سنة" : "/year"}</small></> : <span>{ar ? plan.priceTextAr : plan.priceTextEn}</span>}</p>
            <p className={s.meta}>{[plan.maxAcUnits ? (ar ? `حتى ${plan.maxAcUnits} مكيفات` : `Up to ${plan.maxAcUnits} AC units`) : "", plan.lines.length ? (ar ? `${plan.lines.length} خدمة` : `${plan.lines.length} services`) : ""].filter(Boolean).join(" · ")}</p>
            <ul className={s.features}>{planFeatures(plan, home?.services ?? [], ar).map((f) => <li key={f}><Check size={14} aria-hidden />{f}</li>)}</ul>
            {p.planLink && <SmartLink href={p.planLink} className={s.planButton}>{bi(p.planButton) || (ar ? "اختر الباقة" : "Choose plan")}</SmartLink>}
          </li>
        ))}
      </ul>
    );
  }

  if (kind === "why") {
    const google = p.googleFigures !== "no" ? pickReviews(data.locations, p.reviewsBranch ?? "") : null;
    const figures = [
      ...(google ? [{ value: google.value.toFixed(1), label: ar ? "تقييم Google" : "Google rating" }, { value: String(google.count), label: ar ? "تقييم على Google" : "Google reviews" }] : []),
      ...provenFigures(p.figures).map((f) => ({ value: f.value, label: bi(f.label) })),
    ];
    if (items.length || figures.length) body = (
      <div className={`${s.why} ${figures.length ? "" : s.whyOne}`}>
        {items.length > 0 && <ul className={`${s.card} ${s.reasons}`}>{items.map((i, n) => <li key={n}><span className={`${s.tile} ${s[`t${(n + 2) % TINT_COUNT}`]}`} aria-hidden><DynamicIcon name={i.icon || "Check"} size={17} /></span><span><strong>{bi(i.title)}</strong><small>{bi(i.text)}</small></span></li>)}</ul>}
        {figures.length > 0 && <dl className={`${s.card} ${s.figures}`}>{figures.map((f, n) => <div key={n}><dt>{f.label}</dt><dd dir="ltr">{f.value}</dd></div>)}</dl>}
      </div>
    );
  }

  if (kind === "areas") {
    const offices = data.locations;
    if (serviceAreas.length || offices.length) body = (
      <div className={`${s.areas} ${serviceAreas.length && offices.length ? "" : s.areasOne}`}>
        {serviceAreas.length > 0 && (
          <ul className={`${s.card} ${s.chips}`}>
            {serviceAreas.map((a) => {
              const name = <><MapPin size={13} aria-hidden />{ar ? a.nameAr || a.nameEn : a.nameEn}</>;
              return <li key={a.slug}>{a.pageSlug ? <Link prefetch={false} href={`/${a.pageSlug}`} className={s.chip}>{name}</Link> : <span className={s.chip}>{name}</span>}</li>;
            })}
          </ul>
        )}
        {offices.length > 0 && <ul className={s.offices}>{offices.map((o) => <li key={o.slug} className={s.card}><strong>{ar ? o.branchNameAr || o.nameAr : o.branchNameEn || o.nameEn}</strong><small>{ar ? o.addressAr || o.addressEn : o.addressEn}</small></li>)}</ul>}
      </div>
    );
  }

  if (kind === "reviews") {
    const list = consentedReviews(p.reviews, bi);
    // The Google rating and count of one location, kept in the admin's Location Manager.
    const google = p.googleFigures !== "no" ? pickReviews(data.locations, p.reviewsBranch ?? "") : null;
    const summary = google && (
      <div className={`${s.card} ${s.google}`}>
        <p className={s.googleTitle}>{ar ? "تقييمات Google" : "Google Reviews"}</p>
        <ReviewerFaces reviewers={google.reviewers} className={s.googleFaces} iconSize={22} />
        <p className={s.googleScore}>
          <strong dir="ltr">{google.value.toFixed(1)}</strong>
          <span className={s.googleStars} role="img" aria-label={`${google.value.toFixed(1)} / 5`}>{Array.from({ length: Math.round(Math.min(5, google.value)) }, (_, i) => <Star key={i} size={22} fill="currentColor" aria-hidden />)}</span>
        </p>
        <p className={s.googleCount}>{google.count.toLocaleString("en-US")}</p>
        <p className={s.googleLabel}>{ar ? "تقييم على Google" : "reviews on Google"}</p>
        {google.url && <a href={google.url} target="_blank" rel="noopener noreferrer" className={s.googleLink}>{ar ? "اقرأ التقييمات على Google" : "Read the reviews on Google"}</a>}
        {google.reviewers && <p className={s.googleSync}><RefreshCw size={12} aria-hidden /> {ar ? "يتحدّث تلقائياً من Google" : "Updates automatically from Google"}</p>}
      </div>
    );
    const written = list.length > 0 && (
      <ul className={`${s.three} ${s.swipe}`} tabIndex={0} aria-label={bi(p.heading)}>
        {list.map((r, n) => (
          <li key={n} className={`${s.card} ${s.review}`}>
            <div className={s.who}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {r.photoUrl ? <img {...imgProps(r.photoUrl, "44px")} alt={altText(r.name)} width={44} height={44} /> : <span aria-hidden><User size={20} /></span>}
              <span><strong>{r.name}</strong><small>{[r.area, r.date].filter(Boolean).join(" · ")}</small></span>
              <span className={s.stars} role="img" aria-label={`${r.stars} / 5`}>{Array.from({ length: Math.min(5, Math.max(1, r.stars)) }, (_, i) => <Star key={i} size={13} fill="currentColor" aria-hidden />)}</span>
            </div>
            <blockquote>{bi(r.text)}</blockquote>
            {r.sourceUrl && <SmartLink href={r.sourceUrl} className={s.source}>{ar ? "مصدر التقييم" : "Source of this review"}</SmartLink>}
          </li>
        ))}
      </ul>
    );
    if (summary || written) body = <>{summary}{written}</>;
  }

  if (kind === "brands" && items.length) body = <ul className={s.brands}>{items.map((i, n) => <li key={n} className={s.chip}>{bi(i.title)}</li>)}</ul>;

  if (kind === "guides") {
    const posts = data.posts.slice(0, Math.max(1, Number(p.count) || 3));
    if (posts.length) body = (
      <ul className={s.three}>
        {posts.map((post, n) => (
          <li key={post.slug}>
            <Link prefetch={false} href={`/blogs/${post.slug}`} className={`${s.card} ${s.guide}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <span className={`${s.cover} ${s[`t${[0, 4, 3][n % 3]}`]}`}>{post.coverImageUrl ? <img {...imgProps(post.coverImageUrl, "(max-width: 639px) 90vw, 400px")} alt={altText(ar ? post.titleAr || post.titleEn : post.titleEn)} /> : <DynamicIcon name="Snowflake" size={34} aria-hidden />}</span>
              {post.category && <small>{ar ? post.category.nameAr || post.category.nameEn : post.category.nameEn}</small>}
              <strong>{ar ? post.titleAr || post.titleEn : post.titleEn}</strong>
              <span className={s.read}>{ar ? "اقرأ" : "Read"} <ArrowRight size={13} aria-hidden /></span>
            </Link>
          </li>
        ))}
      </ul>
    );
  }

  if (kind === "faq" && items.length) {
    body = (
      <div className={s.faq}>
        {/* Every answer is in the page, so search engines can read it while it is closed. */}
        {items.map((i, n) => (
          <details key={n} className={s.card} open={n === 0}>
            <summary><span>{bi(i.title)}</span><Plus size={16} aria-hidden /></summary>
            <p><RichInline text={bi(i.text)} /></p>
          </details>
        ))}
      </div>
    );
  }

  const theme = oneOf(p.theme, ["dark", "light", "system"] as const, "dark");

  if (kind === "cta") {
    const wa = p.whatsappButton !== "no" ? whatsappHref(settings.whatsapp, ar ? settings.whatsappMessageAr : settings.whatsappMessageEn) : "";
    return (
      <section className={s.root} data-theme={theme}>
        <div className={s.wrap}>
          <div className={`${s.cta} ${p.mascotUrl ? s.ctaWithMascot : ""}`}>
            <div>
              <h2>{bi(p.heading)}</h2>
              {bi(p.subtitle) && <p>{bi(p.subtitle)}</p>}
              <div className={s.ctaButtons}>
                {(p.buttons ?? []).filter((b) => bi(b.label) && b.url).map((b, i) => <SmartLink key={i} href={bookingLink(b.url, bi(b.label))} className={i === 0 ? s.white : s.outline}>{bi(b.label)}</SmartLink>)}
                {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className={s.outline}><Phone size={15} aria-hidden /> {bi(p.whatsappLabel) || "WhatsApp"}</a>}
              </div>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {p.mascotUrl && <img {...ctaPicture(p.mascotUrl)} alt={altText(bi(p.mascotAlt), bi(p.heading))} loading="lazy" decoding="async" className={s.ctaMascot} />}
          </div>
        </div>
      </section>
    );
  }

  // A section with nothing real to show (no consented review yet, for example) is not drawn at all.
  if (!body) return null;
  return (
    <section className={`${s.root} ${kind === "trust" ? s.tight : ""}`} data-theme={theme}>
      <div className={s.wrap}>
        {kind !== "trust" && bi(p.heading) && <header className={s.head}><h2>{bi(p.heading)}</h2>{bi(p.subtitle) && <p>{bi(p.subtitle)}</p>}</header>}
        {body}
      </div>
    </section>
  );
}
