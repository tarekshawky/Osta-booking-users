"use client";

import { useEffect, useRef } from "react";
import type { CatalogService, Lang } from "@/lib/amcCalc";
import type { Copy } from "./copy";
import s from "./calculator.module.css";

// "What's Included" for one service: what the contract covers, what it does not, and the conditions. Scope text comes from the server.
export function IncludedModal({ service, lang, copy, onClose }: { service: CatalogService; lang: Lang; copy: Copy; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const opener = useRef<Element | null>(null);
  useEffect(() => {
    opener.current = document.activeElement;
    closeRef.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", key);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", key); document.body.style.overflow = prev; (opener.current as HTMLElement | null)?.focus?.(); };
  }, [onClose]);
  const pick = (v: { en: string[]; ar: string[] }) => (lang === "ar" && v.ar.length ? v.ar : v.en);
  const inc = pick(service.included), not = pick(service.notIncluded), cond = pick(service.conditions);
  const name = lang === "ar" ? service.nameAr : service.nameEn;
  return (
    <div className={s.modalBack} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={s.modal} role="dialog" aria-modal="true" aria-label={`${copy.whatsIncluded}: ${name}`} dir={copy.dir as "ltr" | "rtl"}>
        <div className={s.modalHead}>
          <h3>{name}</h3>
          <button ref={closeRef} type="button" className={s.xBtn} onClick={onClose} aria-label={copy.close}>×</button>
        </div>
        {inc.length + not.length + cond.length === 0 && <p className={s.hint}>{copy.nothingListed}</p>}
        {inc.length > 0 && <><h4>{copy.included}</h4><ul>{inc.map((t, i) => <li key={i}>{t}</li>)}</ul></>}
        {not.length > 0 && <><h4>{copy.notIncluded}</h4><ul className={s.no}>{not.map((t, i) => <li key={i}>{t}</li>)}</ul></>}
        {cond.length > 0 && <><h4>{copy.conditions}</h4><ul>{cond.map((t, i) => <li key={i}>{t}</li>)}</ul></>}
        <p style={{ marginTop: 18 }}><button type="button" className={`${s.btn} ${s.navy}`} onClick={onClose}>{copy.close}</button></p>
      </div>
    </div>
  );
}
