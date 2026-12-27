"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "@/components/LocaleLink";
import { useLanguage } from "@/lib/language-context";
import { useSite } from "@/lib/site-context";
import { whatsappHref } from "@/lib/site";
import { askAssistant, MAX_QUESTION } from "@/lib/assistant";
import { track } from "@/lib/analytics";
import { DIAGRAMS, faultById, respond, SPOTS } from "@/lib/assistantKb/engine";
import { loadReplies } from "@/lib/assistantKb/replies";
import { chatStore, type ChatItem } from "./chatStore";
import type { Mood } from "./Mascot";
import s from "./chat.module.css";

const wait = (ms: number) => new Promise((done) => window.setTimeout(done, ms));

type Props = {
  onMood: (mood: Mood) => void;
  /** A question put in from outside the box (the search field and the ready buttons of the page). A new `id` sends it. */
  request?: { id: number; text: string };
  /** Brand and model the visitor chose, added to the WhatsApp summary. */
  device?: string;
  /** In the floating window: the look and the two fixed buttons of the draft widget. */
  widget?: boolean;
};

export function AssistantChat({ onMood, request, device, widget }: Props) {
  const { lang } = useLanguage();
  const { settings } = useSite();
  const chat = useSyncExternalStore(chatStore.subscribe, chatStore.get, chatStore.server);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const log = useRef<HTMLDivElement>(null);
  const rest = useRef<number | undefined>(undefined);
  const T = (ar: string, en: string) => (lang === "en" ? en : ar);

  const mood = useCallback((m: Mood, ms = 0) => {
    window.clearTimeout(rest.current);
    onMood(m);
    if (ms) rest.current = window.setTimeout(() => onMood(""), ms);
  }, [onMood]);

  // A new answer is shown from its first line (with its drawing under it); what the visitor wrote scrolls to the end.
  useEffect(() => {
    const box = log.current;
    if (!box) return;
    const newest = chatStore.get().items.at(-1);
    const answer = newest && !newest.me ? box.querySelector<HTMLElement>(`[data-id="${newest.id}"]`) : null;
    box.scrollTop = answer ? answer.offsetTop - 6 : box.scrollHeight;
  }, [chat.items.length, busy]);
  useEffect(() => () => window.clearTimeout(rest.current), []);
  useEffect(() => void loadReplies(), []);

  const send = useCallback(async (raw: string) => {
    const q = raw.trim().slice(0, MAX_QUESTION);
    if (!q || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setText("");
    chatStore.add({ me: true, text: q });
    track("assistant_question");
    mood("thinking");
    await Promise.all([wait(500), loadReplies()]);
    mood("typing");
    const turn = respond(q, lang, chatStore.get().talk, settings.phone);
    let answer: Omit<ChatItem, "id"> = turn.answer;
    if (turn.askSite) {
      // Prices, areas, hours and services come from the admin's own data, the same as the price page.
      const res = await askAssistant(q, lang);
      if (res.ok) answer = { text: res.reply.answer, matches: res.reply.matches, links: res.reply.links };
    } else {
      await wait(500);
    }
    chatStore.add(answer, turn.talk);
    mood(answer.warning ? "warning" : "talking", 3500);
    busyRef.current = false;
    setBusy(false);
  }, [lang, mood, settings.phone]);

  const sent = useRef(request?.id);
  useEffect(() => {
    if (!request || request.id === sent.current) return;
    sent.current = request.id;
    // Started in a microtask so the effect itself does not set state.
    queueMicrotask(() => void send(request.text));
  }, [request, send]);

  function summary() {
    const said = chat.items.filter((i) => i.me).map((i) => i.text).slice(-6).join(" / ");
    const fault = faultById(chat.talk.fault)?.title[lang];
    return [T("مرحباً، أحتاج فني.", "Hello, I need a technician."), fault && `${T("المشكلة", "Problem")}: ${fault}`, device && `${T("الجهاز", "Unit")}: ${device}`, said && `${T("ما كتبته", "What I wrote")}: ${said}`].filter(Boolean).join("\n");
  }

  const last = chat.items.at(-1);

  return (
    <div className={widget ? `${s.chat} ${s.draft}` : s.chat}>
      <div ref={log} className={s.log} aria-live="polite">
        <p className={s.msg}>{widget ? T("أهلاً، أنا مساعد أسطا الذكي. كيف أساعدك؟", "Hi, I am the OSTA assistant. How can I help?") : T("أهلاً بك في أسطا. ما مشكلة المكيف؟", "Welcome to OSTA. What is wrong with your AC?")}</p>
        {chat.items.map((m) => {
          const diagram = m.picture ? DIAGRAMS[m.picture] : undefined;
          return (
            <div key={m.id} data-id={m.id}>
              <p className={`${s.msg} ${m.me ? s.me : ""} ${m.warning ? s.warn : ""}`} dir="auto">{m.text}</p>
              {diagram && (
                <figure className={s.figure}>
                  <a href={`/assistant/diagrams/${diagram.image}`} target="_blank" rel="noopener" title={T("تكبير الرسم", "Open the drawing full size")}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/assistant/diagrams/${diagram.image}`} width={640} height={593} loading="lazy" alt={T("رسم توضيحي للقطع المقصودة", "Drawing of the parts meant")} />
                  </a>
                  {diagram.schematic && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/assistant/diagrams/${diagram.schematic}`} width={640} height={360} loading="lazy" alt={T("رسم تخطيطي للقطع المقصودة", "Schematic of the parts meant")} />
                  )}
                  <figcaption>{T("القطع المقصودة (رسم عام وليس لموديلك): ", "Parts shown (generic drawing, not your model): ")}{diagram.parts.map((p, i) => `${i + 1}. ${SPOTS[p].name[lang]}`).join("، ")}</figcaption>
                </figure>
              )}
              {m.matches && m.matches.length > 0 && (
                <ul className={s.matches}>
                  {m.matches.map((x) => (
                    <li key={x.bookSlug}><Link href={`/book?service=${encodeURIComponent(x.bookSlug)}`}>{lang === "en" ? x.nameEn : x.nameAr}</Link><span>{x.priceText}</span></li>
                  ))}
                </ul>
              )}
              {m.links && m.links.length > 0 && (
                <p className={s.row}>{m.links.map((l) => <Link key={l.href} href={l.href} className={s.chip}>{l.label}</Link>)}</p>
              )}
            </div>
          );
        })}
      </div>
      {!busy && (last?.yesNo || last?.options) && (
        // Outside the scrolling talk, so the ready replies are never hidden under a drawing.
        <p className={s.row}>
          {(last.options ?? [T("نعم", "Yes"), T("لا", "No")]).map((x) => <button key={x} type="button" className={s.chip} onClick={() => void send(x)}>{x}</button>)}
        </p>
      )}
      {(widget || last?.handoff) && (
        <div className={s.handoff}>
          <Link href="/book" className={`osta-btn-primary ${s.book}`} onClick={() => mood("success", 3000)}>{T("احجز فني", "Book a technician")}</Link>
          <a href={whatsappHref(settings, lang, summary())} target="_blank" rel="noopener noreferrer" className={s.wa}>{widget ? "WhatsApp" : T("أرسل الملخص على واتساب", "Send the summary on WhatsApp")}</a>
        </div>
      )}
      <form className={s.form} onSubmit={(e) => { e.preventDefault(); void send(text); }}>
        <input value={text} onChange={(e) => { setText(e.target.value); mood("listening", 1800); }} maxLength={MAX_QUESTION} aria-label={T("اكتب سؤالك", "Type your question")} placeholder={widget ? T("اكتب سؤالك…", "Type your question…") : T("أكمل المحادثة هنا…", "Continue here…")} />
        <button type="submit" className="osta-btn-primary" disabled={busy || !text.trim()} aria-label={T("إرسال", "Send")}>{T("إرسال", "Send")}</button>
      </form>
    </div>
  );
}
