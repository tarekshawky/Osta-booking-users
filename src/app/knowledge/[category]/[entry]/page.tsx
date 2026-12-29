import type { Metadata } from "next";
import { localeAlternates } from "@/lib/localeMeta";
import { VideoFacade } from "@/components/ClickToLoad";
import Link from "@/components/LocaleLink";
import { notFound, permanentRedirect } from "next/navigation";
import { EntryCards } from "@/components/knowledge/EntryCards";
import { KnowledgeFrame } from "@/components/knowledge/KnowledgeFrame";
import { RichHtml } from "@/components/cms/RichInline";
import { breadcrumbJsonLd, entryJsonLd, entryLang, entryPath, fetchKnowledgeEntry, fetchKnowledgeIndex, pickText, safeAttachments, withLang, type KEntryPage, type Lang } from "@/lib/knowledgePages";
import { fetchSite } from "@/lib/site";
import { langHref, serverLang } from "@/lib/serverLang";
import { SITE_URL } from "@/lib/siteUrl";
import { writtenDate } from "@/lib/writtenDate";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ category: string; entry: string }>; searchParams: Promise<{ lang?: string }> };
const langOf = async (sp: { lang?: string }): Promise<{ lang: Lang; explicit: Lang | null }> => {
  const explicit = sp.lang === "ar" || sp.lang === "en" ? sp.lang : null;
  return { lang: explicit ?? (await serverLang()), explicit };
};
const load = async ({ category, entry }: { category: string; entry: string }) => {
  const r = await fetchKnowledgeEntry(decodeURIComponent(category), decodeURIComponent(entry));
  return r && "redirect" in r ? r : (r as KEntryPage | null);
};
const day = (iso: string, lang: Lang) => writtenDate(new Date(iso), lang === "ar" ? "ar-AE" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Dubai" });

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [p, sp] = await Promise.all([params, searchParams]);
  const [{ lang }, data] = await Promise.all([langOf(sp), load(p)]);
  if (!data || "redirect" in data) return { robots: { index: false, follow: false } };
  const e = data.entry;
  const shown = entryLang(e.langs, lang);
  return {
    title: pickText(shown, e.titleEn, e.titleAr),
    description: pickText(shown, e.excerptEn, e.excerptAr),
    alternates: await localeAlternates(entryPath(e)),
    ...(!data.indexable ? { robots: { index: false, follow: false } } : {}),
  };
}

export default async function KnowledgeEntryPage({ params, searchParams }: Props) {
  const [p, sp] = await Promise.all([params, searchParams]);
  const [{ lang, explicit }, data, index, site] = await Promise.all([langOf(sp), load(p), fetchKnowledgeIndex(), fetchSite()]);
  if (!data) notFound();
  if ("redirect" in data) permanentRedirect(withLang(await langHref(data.redirect), explicit));
  const e = data.entry;
  const shown = entryLang(e.langs, lang);
  const t = (en: string, ar: string) => pickText(lang, en, ar);
  const crumbs = [
    { en: "Home", ar: "الرئيسية", path: "/" }, { en: "Knowledge Center", ar: "مركز المعرفة", path: "/knowledge" },
    ...data.breadcrumb.map((b) => ({ en: b.titleEn, ar: b.titleAr, path: `/knowledge/${b.key}` })),
    { en: e.titleEn, ar: e.titleAr, path: entryPath(e) },
  ];
  const jsonLd = [...entryJsonLd(data, lang, SITE_URL, site.settings.siteNameEn), breadcrumbJsonLd(crumbs, lang, SITE_URL)];
  const html = shown === "ar" ? e.htmlAr : e.htmlEn;
  const sourceIsLink = /^(https:\/\/\S+|\/(?!\/)\S*)$/.test(e.sourceUrl);

  return (
    <KnowledgeFrame lang={lang} explicit={explicit} here={entryPath(e)} crumbs={crumbs} categories={index?.categories ?? []}>
      {jsonLd.map((j, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(j).replace(/</g, "\\u003c") }} />)}
      <article lang={shown} dir={shown === "ar" ? "rtl" : "ltr"}>
        <p className="text-sm font-semibold text-accent-2">{pickText(shown, e.sectionTitleEn, e.sectionTitleAr)}</p>
        <h1 className="mt-1 text-3xl font-bold leading-tight text-text">{pickText(shown, e.titleEn, e.titleAr)}</h1>
        {shown !== lang && <p className="mt-2 text-xs text-text-faint">{t("This article is available in English only.", "هذا المقال متاح بالعربية فقط.")}</p>}
        <RichHtml html={html} className="mt-6" />
        {safeAttachments(e.attachments).length > 0 && (
          <section aria-labelledby="att" className="mt-8">
            <h2 id="att" className="text-base font-bold text-text">{t("Files, videos and pictures", "ملفات وفيديوهات وصور")}</h2>
            <div className="mt-3 flex flex-col gap-4">
              {safeAttachments(e.attachments).filter((a) => a.kind === "video").map((a) => (
                <figure key={a.url}>
                  {a.embed?.kind === "embed"
                    ? <div className="relative aspect-video overflow-hidden rounded-xl border border-card-border"><VideoFacade src={a.embed.src} title={a.name || t("Video", "فيديو")} alt={a.name || pickText(shown, e.titleEn, e.titleAr)} className="absolute inset-0 h-full w-full" /></div>
                    : <video controls preload="metadata" src={a.embed?.src} className="w-full rounded-xl border border-card-border" />}
                  {a.name && <figcaption className="mt-1 text-xs text-text-muted">{a.name}</figcaption>}
                </figure>
              ))}
              {safeAttachments(e.attachments).filter((a) => a.kind === "image").map((a) => (
                <figure key={a.url}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={a.url} alt={a.name || pickText(shown, e.titleEn, e.titleAr)} loading="lazy" decoding="async" className="h-auto max-w-full rounded-xl" />
                  {a.name && <figcaption className="mt-1 text-xs text-text-muted">{a.name}</figcaption>}
                </figure>
              ))}
              <ul className="flex flex-col gap-2">
                {safeAttachments(e.attachments).filter((a) => a.kind === "file").map((a) => (
                  <li key={a.url}><a href={a.url} {...(a.url.startsWith("/") ? {} : { target: "_blank", rel: "noopener noreferrer" })} className="inline-flex items-center gap-2 rounded-xl border border-card-border px-4 py-2 text-sm font-semibold text-accent-2 hover:bg-card">{a.name || a.url}</a></li>
                ))}
              </ul>
            </div>
          </section>
        )}
        {e.tags.length > 0 && <ul className="mt-6 flex flex-wrap gap-2" aria-label={t("Tags", "الوسوم")}>{e.tags.map((tag) => <li key={tag}><Link href={withLang(`/knowledge?q=${encodeURIComponent(tag)}`, explicit)} className="rounded-full border border-card-border px-3 py-1 text-xs text-text-muted hover:text-text">{tag}</Link></li>)}</ul>}
        <dl className="mt-8 grid gap-1 border-t border-card-border pt-4 text-xs text-text-muted">
          {e.verifiedAt && <div className="flex gap-2"><dt className="font-semibold text-text">{t("Last checked", "آخر مراجعة")}</dt><dd>{day(e.verifiedAt, lang)}</dd></div>}
          <div className="flex gap-2"><dt className="font-semibold text-text">{t("Last updated", "آخر تحديث")}</dt><dd>{day(e.updatedAt, lang)}</dd></div>
          {e.sourceUrl && <div className="flex gap-2"><dt className="font-semibold text-text">{t("Source", "المصدر")}</dt><dd className="min-w-0 break-all">{sourceIsLink ? (e.sourceUrl.startsWith("/") ? <Link href={e.sourceUrl} className="text-accent-2 hover:underline">{e.sourceUrl}</Link> : <a href={e.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-accent-2 hover:underline">{e.sourceUrl}</a>) : e.sourceUrl}</dd></div>}
        </dl>
        {e.services.length > 0 && (
          <section aria-labelledby="svc" className="mt-8">
            <h2 id="svc" className="text-base font-bold text-text">{t("Related services", "خدمات ذات صلة")}</h2>
            <ul className="mt-3 flex flex-wrap gap-2">{e.services.map((s) => <li key={s.slug}><Link href={`/services/${s.slug}`} className="rounded-full bg-accent/10 px-4 py-2 text-sm font-semibold text-accent-2 hover:bg-accent/20">{pickText(lang, s.nameEn, s.nameAr)}</Link></li>)}</ul>
          </section>
        )}
      </article>
      {e.related.length > 0 && (
        <section aria-labelledby="rel" className="mt-10">
          <h2 id="rel" className="text-lg font-bold text-text">{t("Related articles", "مقالات ذات صلة")}</h2>
          <div className="mt-4"><EntryCards entries={e.related} lang={lang} explicit={explicit} /></div>
        </section>
      )}
    </KnowledgeFrame>
  );
}
