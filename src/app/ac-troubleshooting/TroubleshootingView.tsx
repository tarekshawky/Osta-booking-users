"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { useLanguage } from "@/lib/language-context";
import { causesFor, DIAGRAMS, SPOTS } from "@/lib/assistantKb/engine";
import { AssistantChat } from "@/components/assistant/AssistantChat";
import { chatStore } from "@/components/assistant/chatStore";
import { ExplodedView } from "@/components/assistant/ExplodedView";
import { Mascot, type Mood } from "@/components/assistant/Mascot";
import { BRANDS, COPY } from "./copy";
import { NetworkBackground } from "./NetworkBackground";
import s from "./troubleshooting.module.css";

const INDOOR = /^(filter|evap|blower|sensor|pcb|drain|front|pan|louver|blade|plate|template|display|harness)$/;

export function TroubleshootingView() {
  const { lang } = useLanguage();
  const t = COPY[lang];
  const chat = useSyncExternalStore(chatStore.subscribe, chatStore.get, chatStore.server);
  const [mood, setMood] = useState<Mood>("welcome");
  const [problem, setProblem] = useState("");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [request, setRequest] = useState<{ id: number; text: string }>({ id: 0, text: "" });
  const [picked, setPicked] = useState<{ part: string; fault: string | null } | null>(null);
  const thread = useRef<HTMLElement>(null);

  const fault = chat.talk.fault;
  const causes = causesFor(fault);
  const parts = causes.length ? causes.map((c) => c.part) : fault ? (DIAGRAMS[fault]?.parts ?? []) : [];
  // A part pressed while one fault was open is forgotten when the talk moves to another.
  const selected = picked && picked.fault === fault ? picked.part : null;
  const pick = (part: string) => setPicked({ part, fault });

  function ask(text: string) {
    if (!text.trim()) return;
    setProblem("");
    setRequest((r) => ({ id: r.id + 1, text }));
    thread.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  return (
    <div className={s.page}>
      <NetworkBackground className={s.net} />
      <header className={s.hero}>
        <div className={s.face}><Mascot mood={mood} /></div>
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
      </header>

      <div className={s.body}>
        <form className={`${s.card} ${s.search}`} onSubmit={(e) => { e.preventDefault(); ask(problem); }}>
          <div className={s.line}>
            <input value={problem} onChange={(e) => setProblem(e.target.value)} placeholder={t.ask} aria-label={t.ask} maxLength={300} />
            <button type="submit" className={s.go}>{t.diagnose}</button>
          </div>
          <p className={s.muted}>{t.optional}</p>
          <div className={s.line}>
            <select value={brand} onChange={(e) => setBrand(e.target.value)} aria-label={t.brand}>
              <option value="">{t.brand}</option>
              {[...BRANDS, t.other].map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
            <input value={model} onChange={(e) => setModel(e.target.value)} placeholder={t.model} aria-label={t.model} maxLength={40} />
          </div>
        </form>
        <div className={s.chips}>
          {t.chips.map((c, i) => <button key={c} type="button" onClick={() => ask(c)}>{t.chipLabels[i]}</button>)}
        </div>

        <section ref={thread} className={`${s.card} ${s.thread}`}>
          <AssistantChat onMood={setMood} request={request} device={[brand, model].filter(Boolean).join(" ")} />
        </section>

        {parts.length > 0 && (
          <div className={s.two}>
            {causes.length > 0 && (
              <section>
                <h2>{t.causes}</h2>
                {causes.map((c, i) => (
                  <button key={c.part} type="button" className={`${s.card} ${s.cause} ${selected === c.part ? s.picked : ""}`} onClick={() => pick(c.part)}>
                    <b>{t.possibility} {i + 1}: {SPOTS[c.part].name[lang]}</b>
                    <span>{c.why[lang]}</span>
                    <span className={s.muted}>{t.verify}</span>
                  </button>
                ))}
              </section>
            )}
            <section>
              <h2>{t.parts}</h2>
              <div className={s.card}>
                <table>
                  <tbody>
                    {parts.map((p, i) => (
                      <tr key={p}>
                        <td>{i + 1}</td>
                        <td><button type="button" onClick={() => pick(p)}>{SPOTS[p].name[lang]}</button></td>
                        <td className={s.muted}>{INDOOR.test(p) ? t.indoor : t.outdoor}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        <section className={s.card}>
          <ExplodedView lang={lang} lit={parts} selected={selected} onSelect={pick} />
        </section>

        <section className={s.card}>
          {t.faq.map(([q, a]) => (
            <div key={q}>
              <h2>{q}</h2>
              <p>{a}</p>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
