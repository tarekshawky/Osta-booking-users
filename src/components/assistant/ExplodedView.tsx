"use client";

import { useState } from "react";
import { SPOTS, type Lang } from "@/lib/assistantKb/engine";
import s from "./exploded.module.css";

const W = 1536;
const H = 1024;

/** The generic split AC drawing. Parts named by the assistant are lit; pressing any part says what it does. */
export function ExplodedView({ lang, lit, selected, onSelect }: { lang: Lang; lit: string[]; selected: string | null; onSelect: (part: string) => void }) {
  const [line, setLine] = useState(true);
  const info = selected ? SPOTS[selected] : null;
  const marked = selected ? [selected] : lit;
  return (
    <>
      <div className={s.head}>
        <b>{lang === "en" ? "Generic reference drawing, not your model" : "مخطط توضيحي عام، وليس مخطط موديلك"}</b>
        <button type="button" className={s.mode} onClick={() => setLine((v) => !v)} aria-pressed={!line}>{lang === "en" ? "Line / colour view" : "رسم هندسي / ملوّن"}</button>
      </div>
      {info && (
        <p className={s.info} role="status">
          <b>{info.name[lang]}</b> — {info.use[lang]}. {lang === "en" ? "A technician must inspect it." : "الفحص بواسطة فني."}
        </p>
      )}
      <div className={s.scroll}>
        <div className={`${s.stage} ${line ? s.line : ""}`} dir="ltr">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assistant/exploded.webp" width={W} height={H} loading="lazy" alt={lang === "en" ? "Exploded view of a split AC" : "رسم مفكك لمكيف سبليت"} />
          {Object.entries(SPOTS).map(([key, spot]) => {
            const [x, y, w, h] = spot.box;
            const on = marked.includes(key);
            // A lit part shows the coloured drawing cut to its box, over the grey line version.
            const crop = on ? { backgroundImage: "url(/assistant/exploded.webp)", backgroundSize: `${(W / w) * 100}% ${(H / h) * 100}%`, backgroundPosition: `${(x / (W - w)) * 100}% ${(y / (H - h)) * 100}%` } : {};
            return (
              <button key={key} type="button" className={`${s.spot} ${on ? s.on : ""}`} style={{ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`, width: `${(w / W) * 100}%`, height: `${(h / H) * 100}%`, ...crop }} title={spot.name[lang]} aria-label={spot.name[lang]} aria-pressed={on} onClick={() => onSelect(key)} />
            );
          })}
        </div>
      </div>
    </>
  );
}
