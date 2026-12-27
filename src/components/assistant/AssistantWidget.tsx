"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLanguage } from "@/lib/language-context";
import s from "./widget.module.css";

// The floating assistant button. The chat itself (content and pictures) is loaded only when the button is pressed.
const Panel = dynamic(() => import("./AssistantPanel").then((m) => m.AssistantPanel), { ssr: false });

export function AssistantWidget() {
  const { lang } = useLanguage();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [tip, setTip] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  // Not on the booking pages: the button would cover the live price.
  const hidden = /^(\/ar)?\/book(\/|$)/.test(pathname);
  // The troubleshooting page has the chat on it already, so no bubble inviting to open it there.
  const noTip = hidden || pathname.endsWith("/ac-troubleshooting");

  useEffect(() => {
    if (noTip) return;
    const timer = window.setTimeout(() => {
      try {
        if (window.sessionStorage.getItem("osta-tip")) return;
        window.sessionStorage.setItem("osta-tip", "1");
      } catch {
        return;
      }
      setTip(true);
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [noTip]);

  // The bubble goes away by itself: on a phone it would sit over the page's own buttons.
  useEffect(() => {
    if (!tip) return;
    const timer = window.setTimeout(() => setTip(false), 6000);
    return () => window.clearTimeout(timer);
  }, [tip]);

  const close = useCallback(() => {
    setOpen(false);
    button.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  if (hidden) return null;
  const label = lang === "en" ? "OSTA assistant" : "مساعد أسطا";

  return (
    <div className="print:hidden">
      {tip && !noTip && !open && <button type="button" className={s.tip} onClick={() => { setTip(false); setOpen(true); }}>{lang === "en" ? "👋 Need help? Ask me" : "👋 محتاج مساعدة؟ اسألني"}</button>}
      {open && <Panel onClose={close} />}
      <button ref={button} type="button" className={s.fab} onClick={() => { setTip(false); setOpen((o) => !o); }} aria-expanded={open} aria-label={label} title={label}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assistant/avatar.webp" width={220} height={220} alt={label} />
      </button>
    </div>
  );
}
