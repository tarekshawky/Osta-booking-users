"use client";

import { useState } from "react";
import { MapPin, Play } from "lucide-react";
import { useLanguage } from "@/lib/language-context";

// Embedded videos and maps are heavy (a YouTube player alone is hundreds of KB of script), so the page shows a light placeholder and
// the real embed is only loaded when the visitor asks for it.

const YOUTUBE = /^https:\/\/www\.youtube-nocookie\.com\/embed\/([A-Za-z0-9_-]{6,20})(?:[/?#]|$)/;

const withAutoplay = (src: string) => `${src}${src.includes("?") ? "&" : "?"}autoplay=1`;

export function youtubeIdOf(src: string): string | null {
  return YOUTUBE.exec(src)?.[1] ?? null;
}

// A video: YouTube shows its thumbnail with a play button, any other player (Vimeo) a plain dark card.
export const VIDEO_ALT_FALLBACK = "OSTA Services AC repair video";

// `alt` describes the thumbnail picture: callers pass the caption or video title, else the section heading; the last resort is the line above.
// It is part of the server-rendered HTML (this component is rendered on the server first), never added by the browser.
export function VideoFacade({ src, title, alt, className = "h-full w-full" }: { src: string; title: string; alt?: string; className?: string }) {
  const { lang } = useLanguage();
  const [on, setOn] = useState(false);
  const id = youtubeIdOf(src);
  if (on) {
    return <iframe src={withAutoplay(src)} title={title} allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className={className} />;
  }
  return (
    <button type="button" onClick={() => setOn(true)} aria-label={`${lang === "ar" ? "تشغيل الفيديو" : "Play video"}: ${title}`} className={`group relative block overflow-hidden bg-black ${className}`}>
      {id && (
        // Plain <img>: the thumbnail is one small file from YouTube, not worth sending through the image optimiser.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt={alt?.trim() || VIDEO_ALT_FALLBACK} loading="lazy" decoding="async" width={480} height={360} className="absolute left-0 top-1/2 h-auto min-h-full w-full -translate-y-1/2 object-cover" />
      )}
      <span className="absolute inset-0 bg-black/20 transition group-hover:bg-black/10" aria-hidden />
      <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-black shadow-lg transition group-hover:scale-105" aria-hidden>
        <Play size={28} className="ms-1" fill="currentColor" />
      </span>
    </button>
  );
}

// A map: a card with a button, the Google Maps frame is only added when it is pressed.
export function MapFacade({ src, title, className }: { src: string; title: string; className: string }) {
  const { lang } = useLanguage();
  const [on, setOn] = useState(false);
  if (on) return <iframe title={title} src={src} className={className} referrerPolicy="no-referrer-when-downgrade" allowFullScreen />;
  return (
    <button type="button" onClick={() => setOn(true)} className={`${className} flex flex-col items-center justify-center gap-3 bg-card text-text transition hover:border-accent`}>
      <MapPin size={32} className="text-accent-2" aria-hidden />
      <span className="text-sm font-semibold">{lang === "ar" ? "عرض الخريطة" : "Show map"}</span>
      <span className="px-4 text-center text-xs text-text-muted">{title}</span>
    </button>
  );
}
