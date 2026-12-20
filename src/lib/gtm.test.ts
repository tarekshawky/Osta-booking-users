import { describe, expect, it } from "vitest";
import { makeConsent } from "./consent";
import { gtmSnippet } from "./gtm";

const ID = "GTM-ABC123";
const off = { gtmId: ID, requireConsent: false };
const ask = { gtmId: ID, requireConsent: true };

// Runs the snippet in a pretend browser and tells what it did.
function run(integrations: Parameters<typeof gtmSnippet>[0], stored: string | null = null, pathname = "/") {
  const added: { src?: string }[] = [];
  const waiting: (() => void)[] = [];
  const window: Record<string, unknown> = { addEventListener: (_: string, f: () => void) => waiting.push(f), localStorage: { getItem: () => stored }, location: { pathname } };
  const document = { readyState: "loading", createElement: () => ({}), head: { appendChild: (s: { src?: string }) => added.push(s) } };
  new Function("window", "document", gtmSnippet(integrations)!)(window, document);
  const before = added.length;
  waiting.forEach((f) => f());
  const layer = ((window.dataLayer ?? []) as Record<string, unknown>[]).map((x) => ("event" in x ? x.event : Array.from(x as unknown as ArrayLike<unknown>)));
  return { flag: window.__ostaGtm, before, sources: added.map((s) => s.src), layer };
}
const signals = (analytics: string, ads: string) => ["consent", "default", { analytics_storage: analytics, ad_storage: ads, ad_user_data: ads, ad_personalization: ads }];

describe("gtmSnippet", () => {
  it("writes nothing without a proper container ID", () => {
    for (const i of [null, undefined, {}, { ...off, gtmId: "" }, { ...off, gtmId: 'GTM-A";alert(1)//' }]) expect(gtmSnippet(i)).toBeNull();
  });

  it("fetches the container once, after the page has loaded, and marks that it did", () => {
    const r = run(off);
    expect(r).toMatchObject({ flag: 1, before: 0, sources: [`https://www.googletagmanager.com/gtm.js?id=${ID}`], layer: ["gtm.js"] });
  });

  it("denies every permission first when consent is asked and the visitor has not chosen", () => {
    expect(run(ask).layer).toEqual([signals("denied", "denied"), "gtm.js"]);
    expect(run({ gtmId: ID }).layer[0]).toEqual(signals("denied", "denied"));
  });

  it("starts with the visitor's earlier choice, unless it is too old or unreadable", () => {
    expect(run(ask, JSON.stringify(makeConsent(true, false, Date.now()))).layer[0]).toEqual(signals("granted", "denied"));
    expect(run(ask, JSON.stringify(makeConsent(true, true, Date.now()))).layer[0]).toEqual(signals("granted", "granted"));
    for (const bad of [JSON.stringify(makeConsent(true, true, 0)), "{", "null"]) expect(run(ask, bad).layer[0]).toEqual(signals("denied", "denied"));
  });

  it("fetches nothing on private link pages until analytics is allowed", () => {
    for (const path of ["/quote/abc", "/ar/split-quote/abc", "/duct-quote/abc", "/agreement/abc", "/reset-password"]) expect(run(ask, null, path), path).toMatchObject({ flag: undefined, sources: [] });
    expect(run(ask, JSON.stringify(makeConsent(true, false, Date.now())), "/quote/abc").sources).toHaveLength(1);
    expect(run(ask, null, "/quotes-guide").sources).toHaveLength(1);
  });
});
