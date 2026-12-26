import s from "./mascot.module.css";

export type Mood = "" | "welcome" | "listening" | "thinking" | "typing" | "talking" | "warning" | "success";

const pic = (name: string) => <image href={`/assistant/${name}.webp`} width="464" height="464" />;
const KEYS = [98 + 14, 98 + 18, 98 + 22].flatMap((x, row) => Array.from({ length: 8 }, (_, i) => ({ x: x + i * 31, y: 392 + row * 22, delay: ((i * 7 + row) % 18) / 18 })));

/** The animated OSTA character from the draft: three picture layers with eyes, mouth, keyboard and signs drawn over them. */
export function Mascot({ mood, label }: { mood: Mood; label?: string }) {
  return (
    <div className={`${s.pup} ${mood ? s[mood] : ""}`} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <svg viewBox="0 0 464 464" aria-hidden="true">
        {pic("mascot-body")}
        <g className={s.hd}>
          {pic("mascot-head")}
          {[[184, 163, "M159 169q25 9 50 0"], [291, 192, "M266 198q25 9 50 0"]].map(([cx, cy, d]) => (
            <g key={cx} className={s.lid} transform={`rotate(14 ${cx} ${cy})`}>
              <ellipse cx={cx} cy={cy} rx="34" ry="31" fill="#05081a" />
              <path d={String(d)} stroke="#6fe8ff" strokeWidth="9" fill="none" strokeLinecap="round" />
            </g>
          ))}
          <g className={s.mo}>
            <ellipse cx="231" cy="221" rx="44" ry="19" fill="#05081a" />
            <ellipse cx="231" cy="221" rx="26" ry="15" fill="#6fe8ff" />
          </g>
          <g className={s.joy} stroke="#6fe8ff" strokeWidth="11" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <ellipse cx="184" cy="163" rx="35" ry="32" fill="#05081a" stroke="none" />
            <ellipse cx="291" cy="192" rx="35" ry="32" fill="#05081a" stroke="none" />
            <path d="M165 145l32 20-35 14M312 176l-33 16 29 22" />
          </g>
        </g>
        <g className={s.hn}>{pic("mascot-hand")}</g>
        <g className={s.kb}>
          <rect x="98" y="380" width="282" height="84" rx="14" fill="rgba(6,20,60,.9)" stroke="#5ec8ff" strokeWidth="3" />
          {KEYS.map((k, i) => <rect key={i} className={s.k} x={k.x} y={k.y} width="25" height="15" rx="4" fill="#1d4f9c" style={{ animationDelay: `${k.delay.toFixed(2)}s` }} />)}
        </g>
        <g className={s.fx} stroke="#ffb15c" strokeWidth="10" strokeLinecap="round"><path d="M28 80l34 24M70 28l18 38M436 80l-34 24M394 28l-18 38M20 160h34M444 160h-34" /></g>
        <g className={s.al}>
          <path d="M408 20l44 76h-88z" fill="#ff4d5a" />
          <path d="M408 46v24M408 82v2" stroke="#fff" strokeWidth="9" strokeLinecap="round" />
        </g>
        <g className={s.th} fill="#5ec8ff"><circle cx="390" cy="70" r="11" /><circle cx="420" cy="48" r="14" /><circle cx="455" cy="24" r="17" /></g>
      </svg>
    </div>
  );
}
