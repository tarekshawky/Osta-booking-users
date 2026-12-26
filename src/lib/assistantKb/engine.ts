import kb from "./data.json";

// The fault assistant: it answers from the content in data.json, with the admin's changes on top (no AI service). Taken from the draft widget; the content has NOT been
// reviewed by a technician yet (published on the owner's decision; see src/lib/assistantSwitch.ts to take it off).
// Pure: the caller keeps the state of the talk, and asks the price list itself when the answer says so.

export type Lang = "en" | "ar";
export type Talk = { fault: string | null; asked: number };
export const NEW_TALK: Talk = { fault: null, asked: 0 };

export type Answer = {
  text: string;
  warning?: boolean;
  fault?: string; // the fault being talked about
  picture?: string; // key in DIAGRAMS
  options?: string[]; // ready replies to press
  yesNo?: boolean;
  handoff?: boolean; // offer booking and WhatsApp
};
// askSite: a question about prices, areas, hours or services, answered by the admin's price list; `answer` is shown if that fails.
export type Turn = { answer: Answer; talk: Talk; askSite?: boolean };

export type Fault = (typeof kb.faults)[number];
export type Spot = { name: Record<Lang, string>; box: number[]; use: Record<Lang, string> };
export type Diagram = { parts: string[]; image: string; schematic?: string };
const BUILT_IN: Fault[] = kb.faults;
export let FAULTS: Fault[] = BUILT_IN;
export const SPOTS = kb.spots as Record<string, Spot>;
export const DIAGRAMS = kb.diagrams as Record<string, Diagram>;
export const faultById = (id: string | null | undefined) => FAULTS.find((f) => f.id === id);

// The two safety warnings. {phone} is where the company number goes.
const WARNINGS: Record<"gas" | "electric", Record<Lang, string>> = {
  gas: {
    ar: "خطر، للسلامة أولاً: لا تشغّل ولا تطفئ أي مفتاح كهرباء، ولا تشعل أي نار. اخرج من المكان فوراً، واتصل بالدفاع المدني 997 من الخارج.",
    en: "Danger, safety first: do not switch anything electrical on or off, and light no flame. Leave the place now and call Civil Defence on 997 from outside.",
  },
  electric: {
    ar: "للسلامة أولاً: أطفئ الجهاز وافصل القاطع إن كان ذلك آمناً، ولا تلمس الأسلاك أو الجهاز، ثم اتصل بنا: {phone}. وفي حالة الحريق اتصل بالدفاع المدني 997.",
    en: "Safety first: switch off at the breaker if it is safe, do not touch the wires or the unit, then call us: {phone}. In case of fire call Civil Defence on 997.",
  },
};
let warnings = WARNINGS;

// Puts the admin's texts in place of the built-in ones. Anything not whole is left out, so a fault is never half empty;
// each call starts again from the built-in texts.
export function setReplies(replies: unknown): void {
  const all = (replies && typeof replies === "object" ? replies : {}) as Record<string, Partial<Fault> & { text?: Partial<Record<Lang, string>> }>;
  const filled = (v: unknown): v is string => typeof v === "string" && v.trim() !== "";
  const both = (v: Partial<Record<Lang, string>> | undefined): v is Record<Lang, string> => !!v && filled(v.ar) && filled(v.en);
  const three = (v: unknown) => Array.isArray(v) && v.length === 3 && v.every(filled);
  FAULTS = BUILT_IN.map((f) => {
    const r = all[f.id];
    if (!r || !both(r.title) || !both(r.causes) || !both(r.fix)) return f;
    if (!Array.isArray(r.questions) || r.questions.length !== f.questions.length || !r.questions.every((q) => three(q?.ar) && three(q?.en))) return f;
    return { ...f, title: r.title, causes: r.causes, fix: r.fix, questions: r.questions };
  });
  const warning = (key: string, built: Record<Lang, string>) => {
    const text = all[key]?.text;
    return both(text) ? text : built;
  };
  warnings = { gas: warning("safety-gas", WARNINGS.gas), electric: warning("safety-electric", WARNINGS.electric) };
}

// The likely causes, for the four kinds of AC problem that have them.
const KIND: Record<string, keyof typeof kb.causes> = {
  "ac-not-cooling": "cool",
  "ac-water-leak": "leak",
  "ac-strange-noise": "noise",
  "ac-not-turning-on": "off",
  "ac-keeps-switching-off": "off",
};
export const causesFor = (fault: string | null | undefined) => (fault && KIND[fault] ? kb.causes[KIND[fault]] : []);

const norm = (s: string) => s.toLowerCase().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");
const words = (s: string) => norm(s).split(/[^a-z0-9ء-ي]+/).filter(Boolean);
const plain = (s: string) => norm(s).replace(/[ً-ْ]/g, "");

// Spellings people use for the parts, brought to one form before matching.
const ALIASES: [RegExp, string][] = [
  [/(ال)?(كابستور|كباستور|كبستور|كبستر|كابستر|كاباستور|كباسيتور|كباستير|كابسيتور|capasitor|capacitator|capaster)/g, "الكباستر"],
  [/(كمبرسور|كومبروسر|كومبرسور|كمبروسور|كبروسر|compresor)/g, "كمبروسر"],
  [/(فريوم|فيريون|افريون)/g, "فريون"],
  [/(ترموستات|ثرموستت|ترموستت)/g, "حرارة thermostat"],
  [/(سينسور|سنسر)/g, "حساس"],
  [/(بوردة|برده التحكم)/g, "بورده"],
  [/(ايفابوريتور|ايفابريتر)/g, "مبخر"],
  [/(كندنسر|كوندينسر|كندانسر)/g, "كوندنسر"],
];
const fixSpelling = (t: string) => ALIASES.reduce((s, [from, to]) => s.replace(from, to), t);

const COMMON = ["المكيف", "مكيف", "ماء", "مياه", "ac", "water", "the", "not"].map(norm);

export function findFault(text: string): Fault | null {
  const q = words(text);
  let best: Fault | null = null;
  let score = 0;
  for (const fault of FAULTS) {
    let s = 0;
    for (const w of new Set(words(fault.keywords))) {
      if (w.length > 2 && q.some((x) => x === w || (w.length > 3 && x.includes(w)))) s += COMMON.includes(w) ? 0.4 : 2;
    }
    if (s > score) {
      score = s;
      best = fault;
    }
  }
  return score >= 2 ? best : null;
}

const PART_PICTURE: Record<string, string> = {
  capacitor: "in-capacitor", comp: "part-comp", outdoor: "outdoor-unit-not-running", pcb: "part-pcb", motor: "part-motor", blower: "part-blower",
  fan: "part-fan", cond: "part-cond", evap: "part-evap", sensor: "part-sensor", filter: "part-filter", drain: "part-drain", valve: "part-valve", remote: "part-display",
};

// A question about one part, in the words people use for it (Arabic).
function askedPart(text: string): Answer | null {
  const s = plain(text);
  if (/يبرد|تبرد|تسريب|يسرب|ريحه|رائحه|ثلج|ثلاجه|فريزر|فريون|سعر|بكام/.test(s)) return null;
  let best: (typeof kb.parts)[number] | undefined;
  let length = 0;
  for (const p of kb.parts) {
    for (const w of p.synonyms.map(plain)) {
      if (s.includes(w) && w.length > length) {
        best = p;
        length = w.length;
      }
    }
  }
  if (/بطاري/.test(s) && /ريموت|كنترول|remote/.test(s)) best = kb.parts.find((p) => p.key === "remote");
  if (!best) return null;
  const broken = /خربان|عطلان|تالف|محروق|ضرب|لا يعمل|مش شغال|مو شغال|ما يشتغل|مايشتغل|بايظ|تعبان|واقف/.test(s);
  const asking = /ما هو|ايه|شو|وش|وظيف|وين|فين|اين|صوره|مخطط|غير|تغيير|ابغي|ابي|عايز|اريد/.test(s);
  if (!broken && !asking && s.split(/\s+/).filter(Boolean).length > 4) return null;
  if (best.key === "comp" && /كمبروسر|كمبريسر|كبروسر|كباس(?!تر)/.test(s) && !/نفسه/.test(s)) {
    return { text: "كلمة «الكمبروسر» تُقال أحياناً للوحدة الخارجية كلها. أيهما تقصد؟", options: ["الوحدة الخارجية كلها لا تعمل", "الضاغط نفسه"] };
  }
  const slang = /بطاري/.test(s) && best.key === "capacitor" ? "(البطارية هنا يقصد بها عادة الكباستر)\n" : "";
  const safe = best.key === "filter" || best.key === "remote" ? "يمكنك فحصها بنفسك بأمان." : "الفحص والتغيير بواسطة فني، فلا تلمس الأجزاء الكهربائية.";
  return { text: `${slang}${best.name}\nوظيفتها: ${best.function}.\nعلامات العطل: ${best.signs}.\n${safe}`, picture: PART_PICTURE[best.key], handoff: true };
}

const DANGER = /smoke|burn|spark|shock|short circuit|دخان|حريق|حرق|احتراق|يحترق|شياط|شرار|ماس كهرب|التماس كهرب|كهربني|يكهرب|صعق/i;
// Cooking gas. "Gas" is also what people call the AC's refrigerant, so a leak only counts when no AC or cooling is named; a smell always does.
// Both are matched on the normalised text (ة is ه there).
const GAS_SMELL = /(ريحه|رائحه|اشم|شامم|نشم)[^.]{0,12}غاز|غاز[^.]{0,12}(ريحه|رائحه)|smell\w*\s+(of\s+|like\s+)?gas|gas\s+smell/;
const GAS_LEAK = /(تسريب|تسرب|يسرب)\s+(ال)?غاز|gas\s+(is\s+)?leak/;
const COOLING = /مكيف|تكييف|فريون|تبريد|ثلاجه|\bac\b|air ?con|refrigerant|freon/;
const SITE = /سعر|اسعار|بكام|بكم|تكلف|باقه|باقات|عقد|عقود|منطقه|مناطق|تغطون|تخدمون|ساعات العمل|دوام|رقمكم|رقم الهاتف|تواصل|خدماتكم|price|cost|how much|package|contract|area|emirate|opening|working hours|contact|phone number|what services/;
const BOOKING = /احجز|حجز|فني|زياره|book|technician|visit/;
const YES = /^(نعم|ايوه|ايوا|ايه|اه|اكيد|صح|حصل|yes|yeah|yep|y)$/;
const NO = /^(لا|لاء|مش|لسه|no|nope|n)$/;
// An error code on the display, such as E5 or CH 38. Refrigerant names (R32) and everyday phrases ("AC 24") are not codes.
const CODE = /(?<![a-z0-9])(?!(?:ac|at|to|is|on|in|of|by|or|no)\s?\d)(?!r\s?(?:22|32)(?!\d))[a-z]{1,2}\s?\d{1,2}(?![a-z0-9])/i;

const say = (lang: Lang, ar: string, en: string) => (lang === "en" ? en : ar);

const clarify = (lang: Lang) =>
  say(lang, "اكتب لي ما يحدث بكلماتك: ماذا تعطل (المكيف، السخان، الماء، الكهرباء)، وما الذي تلاحظه؟", "Tell me what is wrong (AC, heater, water, power) and what you notice.");

// The next question of the fault, if one is left.
function nextQuestion(lang: Lang, talk: Talk): string {
  const fault = faultById(talk.fault);
  if (!fault || talk.asked >= fault.questions.length) return "";
  const lead = talk.asked % 2 ? say(lang, "وسؤال أخير: ", "One last thing: ") : say(lang, "لأحدد السبب: ", "To narrow it down: ");
  return `\n\n❓ ${lead}${fault.questions[talk.asked][lang][0]}`;
}

const closing = (lang: Lang) =>
  say(lang, "\n\nإن لم تُحل المشكلة فاضغط «احجز فني»، أو أرسل ملخصها لنا على واتساب.", "\n\nIf it is not solved, book a technician or send us the summary on WhatsApp.");

function withFollowUp(lang: Lang, base: Answer, talk: Talk): Answer {
  const question = nextQuestion(lang, talk);
  return question ? { ...base, text: base.text + question, yesNo: true } : { ...base, text: base.text + closing(lang), handoff: true };
}

function introduce(lang: Lang, fault: Fault): string {
  const [title, causes, fix] = [fault.title[lang], fault.causes[lang], fault.fix[lang]];
  const variants =
    lang === "en"
      ? [`${title}.\nStart here: ${fix}.\nIf that fails, likely causes: ${causes}.`, `Got it: ${title}.\nUsually it is: ${causes}.\nTry now: ${fix}.`, `Let us take it step by step.\n${fix}.\nPossible causes: ${causes}.`]
      : [`${title}.\nابدأ بهذا: ${fix}.\nوإن لم ينفع فالسبب غالباً: ${causes}.`, `تمام، فهمت: ${title}.\nفي العادة يكون السبب ${causes}.\nجرّب الآن: ${fix}.`, `خلينا نحلها خطوة خطوة.\n${fix}.\nالأسباب الواردة: ${causes}.`];
  return variants[FAULTS.indexOf(fault) % variants.length];
}

export function respond(input: string, lang: Lang, talk: Talk, phone: string): Turn {
  const text = fixSpelling(input.trim());
  const flat = norm(text);

  // Gas comes first: its advice is the opposite for switches, and no booking is offered while it is happening.
  if (GAS_SMELL.test(flat) || (GAS_LEAK.test(flat) && !COOLING.test(flat))) {
    return { talk, answer: { warning: true, text: warnings.gas[lang] } };
  }
  if (DANGER.test(text)) {
    return { talk, answer: { warning: true, handoff: true, text: warnings.electric[lang].replaceAll("{phone}", phone) } };
  }
  if (SITE.test(flat)) return { talk, askSite: true, answer: { text: say(lang, "تقدر تشوف الأسعار في صفحة الأسعار، أو تراسلنا على واتساب.", "See the pricing page, or message us on WhatsApp."), handoff: true } };
  if (CODE.test(text)) {
    const code = text.match(CODE)![0];
    return {
      talk,
      answer: {
        handoff: true,
        text: say(
          lang,
          `الكود ${code} يختلف معناه حسب الماركة والموديل، فلن نخمّنه. جرّب: أطفئ المكيف وافصله 5 دقائق ثم شغّله، ونظّف الفلتر. إن عاد الكود فأرسل لنا الماركة ورقم الموديل أو صورة للكود على واتساب.`,
          `Code ${code} means different things on different brands and models, so we will not guess. Try: switch the unit off and unplug it for 5 minutes, clean the filter, and start it again. If the code returns, send us the brand, model number or a photo of the code on WhatsApp.`,
        ),
      },
    };
  }

  if (lang === "ar") {
    const part = askedPart(text);
    if (part) return { talk: NEW_TALK, answer: part };
  }

  const q = words(text);
  const yes = q.length <= 3 && YES.test(q[0] ?? "");
  const no = q.length <= 3 && NO.test(q[0] ?? "");
  const current = faultById(talk.fault);
  const hit = findFault(text);

  if (hit && hit.id !== talk.fault && !((yes || no) && current)) {
    const next = { fault: hit.id, asked: 0 };
    return { talk: next, answer: withFollowUp(lang, { text: introduce(lang, hit), fault: hit.id, picture: DIAGRAMS[hit.id] ? hit.id : undefined }, next) };
  }
  if (current) {
    if ((yes || no) && talk.asked < current.questions.length) {
      const reply = current.questions[talk.asked][lang][yes ? 1 : 2];
      const next = { fault: current.id, asked: talk.asked + 1 };
      return { talk: next, answer: withFollowUp(lang, { text: reply, fault: current.id }, next) };
    }
    if (BOOKING.test(flat)) return { talk, answer: { fault: current.id, handoff: true, text: say(lang, `بخصوص «${current.title.ar}»: اضغط «احجز فني»، أو أرسل الملخص على واتساب.`, `About “${current.title.en}”: book a technician, or send the summary on WhatsApp.`) } };
    // The same problem said again: start it over instead of taking it for an unclear answer.
    if (hit && !yes && !no) {
      const again = { fault: hit.id, asked: 0 };
      return { talk: again, answer: withFollowUp(lang, { text: introduce(lang, hit), fault: hit.id, picture: DIAGRAMS[hit.id] ? hit.id : undefined }, again) };
    }
    return { talk, answer: { fault: current.id, text: say(lang, `لم أفهم «${input.trim()}». اكتب اسم القطعة أو ما تلاحظه، مثل: الكباستر، الفريون، تسريب ماء، صوت.`, `I did not catch “${input.trim()}”. Name the part or what you notice, for example: capacitor, refrigerant, leak, noise.`) } };
  }
  return { talk, askSite: true, answer: { text: clarify(lang) } };
}
