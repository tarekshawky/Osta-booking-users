"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { pictureSet, say, type CasePicture } from "@/lib/caseStudies";
import type { SiteLang } from "@/lib/localePath";

// Project pictures; pressing one opens it large (arrow keys move, Esc closes).
export function Gallery({ pictures, lang }: { pictures: CasePicture[]; lang: SiteLang }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [at, setAt] = useState<number | null>(null);
  const ar = lang === "ar";
  const step = (by: number) => setAt((i) => (i === null ? i : (i + by + pictures.length) % pictures.length));

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (at !== null && !el.open) el.showModal();
    if (at === null && el.open) el.close();
  }, [at]);

  const current = at === null ? null : pictures[at];
  const round = "flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25";

  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {pictures.map((p, i) => (
          <li key={`${p.url}-${i}`}>
            <figure>
              <button type="button" onClick={() => setAt(i)} aria-label={`${ar ? "تكبير الصورة" : "Enlarge picture"}: ${say(lang, p.alt)}`} className="block aspect-[4/3] w-full cursor-zoom-in overflow-hidden rounded-xl border border-card-border bg-card">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img {...pictureSet(p.url)} sizes="(min-width: 640px) 300px, 50vw" alt={say(lang, p.alt) || say(lang, p.caption) || "OSTA Services"} width={p.width ?? 1200} height={p.height ?? 900} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-300 hover:scale-105" />
              </button>
              {say(lang, p.caption) && <figcaption className="mt-1.5 text-xs text-text-muted">{say(lang, p.caption)}</figcaption>}
            </figure>
          </li>
        ))}
      </ul>
      <dialog ref={dialog} onClose={() => setAt(null)} aria-label={ar ? "صور المشروع" : "Project pictures"}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") step(ar ? -1 : 1);
          if (e.key === "ArrowLeft") step(ar ? 1 : -1);
        }}
        onClick={(e) => { if (e.target === e.currentTarget) setAt(null); }}
        className="m-0 h-full max-h-none w-full max-w-none bg-black/95 p-0 backdrop:bg-black/80">
        {current && (
          <div className="flex h-full flex-col gap-3 p-3 sm:p-6" onClick={(e) => { if (e.target === e.currentTarget) setAt(null); }}>
            <div className="flex items-center justify-between text-sm text-white">
              <span dir="ltr">{at! + 1} / {pictures.length}</span>
              <button type="button" autoFocus onClick={() => setAt(null)} aria-label={ar ? "إغلاق" : "Close"} className={round}><X size={20} aria-hidden /></button>
            </div>
            <div className="flex min-h-0 flex-1 items-center justify-center gap-2" onClick={(e) => { if (e.target === e.currentTarget) setAt(null); }}>
              {pictures.length > 1 && <button type="button" onClick={() => step(-1)} aria-label={ar ? "السابقة" : "Previous"} className={`${round} shrink-0`}><ChevronLeft size={22} aria-hidden className="rtl:rotate-180" /></button>}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={pictureSet(current.url).srcSet ? `${current.url}?w=1600` : current.url} alt={say(lang, current.alt) || say(lang, current.caption) || "OSTA Services"} className="max-h-full min-w-0 max-w-full object-contain" />
              {pictures.length > 1 && <button type="button" onClick={() => step(1)} aria-label={ar ? "التالية" : "Next"} className={`${round} shrink-0`}><ChevronRight size={22} aria-hidden className="rtl:rotate-180" /></button>}
            </div>
            <p className="min-h-5 text-center text-sm text-white/80">{say(lang, current.caption)}</p>
          </div>
        )}
      </dialog>
    </>
  );
}
