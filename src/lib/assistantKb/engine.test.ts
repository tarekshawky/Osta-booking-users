import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { causesFor, DIAGRAMS, findFault, FAULTS, NEW_TALK, respond, setReplies, SPOTS, type Talk } from "./engine";

const PHONE = "+971 56 867 6036";
const ask = (text: string, talk: Talk = NEW_TALK, lang: "ar" | "en" = "ar") => respond(text, lang, talk, PHONE);

describe("the fault assistant", () => {
  it("finds the fault from everyday words, in both languages", () => {
    expect(findFault("المكيف لا يبرد")?.id).toBe("ac-not-cooling");
    expect(findFault("المكيف يسرب ماء")?.id).toBe("ac-water-leak");
    expect(findFault("my AC is not cooling", )?.id).toBe("ac-not-cooling");
  });

  it("asks a follow-up, follows yes and no, then offers booking", () => {
    const first = ask("المكيف لا يبرد");
    expect(first.answer).toMatchObject({ fault: "ac-not-cooling", picture: "ac-not-cooling", yesNo: true });
    const second = ask("نعم", first.talk);
    expect(second.talk).toEqual({ fault: "ac-not-cooling", asked: 1 });
    const third = ask("لا", second.talk);
    expect(third.answer.handoff).toBe(true);
    expect(third.answer.yesNo).toBeUndefined();
  });

  it("starts the problem over when it is said again", () => {
    const first = ask("المكيف لا يبرد");
    const again = ask("المكيف لا يبرد", first.talk);
    expect(again.answer.text).toBe(first.answer.text);
    expect(again.talk).toEqual(first.talk);
  });

  it("takes the admin's texts, ignores a half-empty one, and goes back to the built-in ones", () => {
    const before = ask("المكيف لا يبرد").answer.text;
    const fault = FAULTS.find((f) => f.id === "ac-not-cooling")!;
    const edited = { title: fault.title, causes: fault.causes, fix: { ar: "جرّب نص الإدارة", en: "Admin text" }, questions: fault.questions };
    setReplies({ "ac-not-cooling": edited, "safety-gas": { text: { ar: "تحذير الإدارة", en: "Admin warning" } } });
    expect(ask("المكيف لا يبرد").answer.text).toContain("جرّب نص الإدارة");
    expect(ask("في ريحة غاز").answer.text).toBe("تحذير الإدارة");
    setReplies({ "ac-not-cooling": { ...edited, fix: { ar: "", en: "x" } } });
    expect(ask("المكيف لا يبرد").answer.text).toBe(before);
    setReplies(undefined);
    expect(ask("في ريحة غاز").answer.text).toContain("997");
  });

  it("puts safety first", () => {
    const turn = ask("فيه دخان طالع من المكيف");
    expect(turn.answer.warning).toBe(true);
    expect(turn.answer.text).toContain(PHONE);
    expect(turn.askSite).toBeUndefined();
  });

  it("warns about a gas smell without touching switches, and about burning smells and short circuits", () => {
    for (const q of ["ريحة غاز", "في تسريب غاز", "أشم غاز في المطبخ", "gas smell", "I smell gas", "gas leak"]) {
      const { answer } = ask(q, NEW_TALK, /[a-z]/.test(q) ? "en" : "ar");
      expect(answer.warning, q).toBe(true);
      expect(answer.text, q).toContain("997");
      expect(answer.handoff, q).toBeUndefined();
    }
    for (const q of ["ريحة احتراق", "ريحة شياط من المكيف", "في ماس كهربائي"]) expect(ask(q).answer.warning, q).toBe(true);
  });

  it("does not take the AC's refrigerant for a cooking gas leak", () => {
    for (const q of ["المكيف محتاج غاز", "تسريب غاز المكيف", "المكيف فيه تسريب غاز", "كم سعر تعبئة غاز", "AC gas leak"]) expect(ask(q).answer.warning, q).toBeUndefined();
  });

  it("does not take a high electricity bill for an electric shock", () => {
    expect(ask("فاتورة الكهرباء عالية بسبب المكيف").answer.warning).toBeUndefined();
  });

  it("sends price and area questions to the price list instead of answering from its own text", () => {
    for (const q of ["كم سعر تنظيف المكيف؟", "ما المناطق التي تغطونها؟", "how much is AC cleaning?"]) expect(ask(q).askSite).toBe(true);
    // also in the middle of a fault, without losing it
    const first = ask("المكيف لا يبرد");
    const price = ask("بكام التصليح", first.talk);
    expect(price.askSite).toBe(true);
    expect(price.talk).toEqual(first.talk);
  });

  it("never guesses an error code", () => {
    for (const q of ["E5", "المكيف يعطي كود F1", "CH 38"]) expect(ask(q).answer.text).toMatch(/فلن نخمّنه/);
    expect(ask("set AC 24", NEW_TALK, "en").answer.text).not.toMatch(/will not guess/);
    expect(ask("هل الغاز R32 أو R410a").answer.text).not.toMatch(/فلن نخمّنه/);
  });

  it("explains a named part, and asks which compressor is meant", () => {
    expect(ask("الكباستر خربان").answer).toMatchObject({ picture: "in-capacitor", handoff: true });
    expect(ask("الكمبروسر خربان").answer.options).toHaveLength(2);
  });

  it("has every picture it points to, and a place on the drawing for every part", () => {
    const folder = path.join(process.cwd(), "public", "assistant", "diagrams");
    for (const d of Object.values(DIAGRAMS)) {
      expect(existsSync(path.join(folder, d.image)), d.image).toBe(true);
      if (d.schematic) expect(existsSync(path.join(folder, d.schematic)), d.schematic).toBe(true);
      for (const p of d.parts) expect(SPOTS[p], p).toBeDefined();
    }
    for (const f of FAULTS) for (const c of causesFor(f.id)) expect(SPOTS[c.part], c.part).toBeDefined();
  });
});
