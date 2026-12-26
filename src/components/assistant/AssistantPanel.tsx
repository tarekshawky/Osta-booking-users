"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { useLanguage } from "@/lib/language-context";
import { AssistantChat } from "./AssistantChat";
import { Mascot, type Mood } from "./Mascot";
import s from "./widget.module.css";

export function AssistantPanel({ onClose }: { onClose: () => void }) {
  const { lang } = useLanguage();
  const [mood, setMood] = useState<Mood>("welcome");
  const name = lang === "en" ? "OSTA assistant" : "مساعد أسطا";
  return (
    <div className={s.panel} role="dialog" aria-label={name}>
      <button type="button" className={s.close} onClick={onClose} aria-label={lang === "en" ? "Close" : "إغلاق"}><X size={18} aria-hidden /></button>
      <div className={s.face}><Mascot mood={mood} label={name} /></div>
      <AssistantChat onMood={setMood} widget />
    </div>
  );
}
