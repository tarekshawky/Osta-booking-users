import { describe, expect, it } from "vitest";
import { makeConsent } from "./consent";
import { pixelSnippet } from "./metaPixel";

const ID = "1814984176402432";
const off = { metaPixelId: ID, requireConsent: false };
const ask = { metaPixelId: ID, requireConsent: true };

// Runs the snippet in a pretend browser and tells what it did.
function run(integrations: Parameters<typeof pixelSnippet>[0], stored: string | null = null, pathname = "/") {
  const added: { src?: string }[] = [];
  const waiting: (() => void)[] = [];
  const window: Record<string, unknown> = { addEventListener: (_: string, f: () => void) => waiting.push(f), localStorage: { getItem: () => stored }, location: { pathname } };
  const document = { readyState: "loading", createElement: () => ({}), head: { appendChild: (s: { src?: string }) => added.push(s) } };
  new Function("window", "document", pixelSnippet(integrations)!)(window, document);
  const before = added.length;
  waiting.forEach((f) => f());
  const queue = ((window.fbq as { queue?: unknown[] } | undefined)?.queue ?? []).map((x) => Array.from(x as ArrayLike<unknown>));
  return { flag: window.__ostaPixel, before, sources: added.map((s) => s.src), queue };
}

describe("pixelSnippet", () => {
  it("writes nothing without a proper pixel ID", () => {
    for (const i of [null, undefined, {}, { ...off, metaPixelId: "" }, { ...off, metaPixelId: "12" }, { ...off, metaPixelId: "1';alert(1)//" }]) expect(pixelSnippet(i)).toBeNull();
  });

  it("is Meta's own code, readable by tools that look at the page's source", () => {
    const s = pixelSnippet(ask)!;
    expect(s).toContain("https://connect.facebook.net/en_US/fbevents.js");
    expect(s).toContain(`fbq('init', '${ID}')`);
    expect(s).toContain("fbq('track', 'PageView')");
  });

  it("fetches Meta's file once, after the page has loaded, and marks that it started", () => {
    expect(run(off)).toMatchObject({ flag: 1, before: 0, sources: ["https://connect.facebook.net/en_US/fbevents.js"], queue: [["init", ID], ["track", "PageView"]] });
  });

  it("revokes consent first when consent is asked and marketing was not allowed", () => {
    expect(run(ask).queue).toEqual([["consent", "revoke"], ["init", ID], ["track", "PageView"]]);
    expect(run({ metaPixelId: ID }).queue[0]).toEqual(["consent", "revoke"]);
    expect(run(ask, JSON.stringify(makeConsent(true, false, Date.now()))).queue[0]).toEqual(["consent", "revoke"]);
  });

  it("does not revoke for a visitor who allowed marketing earlier, unless the choice is too old or unreadable", () => {
    expect(run(ask, JSON.stringify(makeConsent(false, true, Date.now()))).queue).toEqual([["init", ID], ["track", "PageView"]]);
    for (const bad of [JSON.stringify(makeConsent(true, true, 0)), "{", "null"]) expect(run(ask, bad).queue[0]).toEqual(["consent", "revoke"]);
  });

  it("fetches nothing on private link pages until marketing is allowed", () => {
    for (const path of ["/quote/abc", "/ar/split-quote/abc", "/duct-quote/abc", "/agreement/abc", "/reset-password"]) expect(run(ask, null, path), path).toMatchObject({ flag: undefined, sources: [] });
    expect(run(ask, JSON.stringify(makeConsent(false, true, Date.now())), "/quote/abc").sources).toHaveLength(1);
    expect(run(ask, null, "/quotes-guide").sources).toHaveLength(1);
  });
});
