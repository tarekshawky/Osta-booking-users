"use client";

import { useState } from "react";
import { Check, Link2 } from "lucide-react";
import type { SiteLang } from "@/lib/localePath";

// Ordinary share links (no outside scripts, nothing tracked) and a copy button for the page's permanent address.
export function ShareLinks({ url, title, lang }: { url: string; title: string; lang: SiteLang }) {
  const [copied, setCopied] = useState(false);
  const ar = lang === "ar";
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  const links = [
    ["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${u}`],
    ["WhatsApp", `https://wa.me/?text=${t}%20${u}`],
    ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${u}`],
    ["X", `https://twitter.com/intent/tweet?url=${u}&text=${t}`],
  ];
  const chip = "inline-flex min-h-10 items-center gap-1.5 rounded-full border border-card-border bg-card px-4 text-sm font-medium text-text hover:border-accent";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-semibold text-text-muted">{ar ? "مشاركة:" : "Share:"}</span>
      {links.map(([name, href]) => <a key={name} href={href} target="_blank" rel="noopener noreferrer" className={chip}>{name}</a>)}
      <button type="button" className={chip} onClick={() => void navigator.clipboard.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); })}>
        {copied ? <Check size={15} aria-hidden /> : <Link2 size={15} aria-hidden />}
        <span aria-live="polite">{copied ? (ar ? "تم النسخ" : "Copied") : ar ? "نسخ الرابط" : "Copy link"}</span>
      </button>
    </div>
  );
}
