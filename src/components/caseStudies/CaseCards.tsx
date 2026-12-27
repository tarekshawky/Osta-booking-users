import Link from "@/components/LocaleLink";
import { casePath, pictureSet, say, type CaseCard } from "@/lib/caseStudies";
import type { SiteLang } from "@/lib/localePath";

// One project in a list. `level` keeps the page's headings in order; the first card above the fold loads at once.
export function CaseCardView({ item, lang, level = 3, large = false, eager = false }: { item: CaseCard; lang: SiteLang; level?: 2 | 3; large?: boolean; eager?: boolean }) {
  const Heading = level === 2 ? "h2" : "h3";
  const facts = [say(lang, item.industry), item.emirate ? say(lang, item.emirate) : ""].filter(Boolean);
  return (
    <article className={`osta-card osta-pick group relative flex h-full flex-col overflow-hidden ${large ? "sm:flex-row" : ""}`}>
      <div className={`relative aspect-[16/10] shrink-0 overflow-hidden bg-bg-elevated ${large ? "sm:aspect-auto sm:min-h-64 sm:w-1/2" : ""}`}>
        {item.image.url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img {...pictureSet(item.image.url)} sizes={large ? "(min-width: 640px) 560px, 100vw" : "(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"}
            alt={say(lang, item.image.alt) || say(lang, item.title)} width={item.image.width ?? 1200} height={item.image.height ?? 750} loading={eager ? "eager" : "lazy"} decoding="async"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        {!!facts.length && <p className="text-xs font-semibold text-accent-2">{facts.join(" · ")}</p>}
        <Heading className={`font-bold leading-snug text-text ${large ? "text-xl sm:text-2xl" : "text-lg"}`}>
          {/* The whole card opens the project. */}
          <Link href={casePath(item.slug)} className="after:absolute after:inset-0">{say(lang, item.title)}</Link>
        </Heading>
        <p className="line-clamp-3 text-sm leading-relaxed text-text-muted">{say(lang, item.summary)}</p>
        {say(lang, item.clientName) && <p className="mt-auto pt-2 text-xs text-text-faint">{say(lang, item.clientName)}</p>}
      </div>
    </article>
  );
}
