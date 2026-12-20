import { describe, expect, it } from "vitest";
import { gtmSnippet } from "./gtm";

const on = { gtmId: "GTM-ABC123", requireConsent: false };

describe("gtmSnippet", () => {
  it("writes nothing while consent is asked for, or without a proper container ID", () => {
    for (const i of [null, undefined, {}, { gtmId: "GTM-ABC123" }, { ...on, requireConsent: true }, { ...on, gtmId: "" }, { ...on, gtmId: 'GTM-A";alert(1)//' }]) expect(gtmSnippet(i)).toBeNull();
  });

  it("fetches the container once, after the page has loaded, and marks that it did", () => {
    const added: { src?: string }[] = [];
    const waiting: (() => void)[] = [];
    const window: Record<string, unknown> = { addEventListener: (_: string, f: () => void) => waiting.push(f) };
    const document = { readyState: "loading", createElement: () => ({}), head: { appendChild: (s: { src?: string }) => added.push(s) } };
    new Function("window", "document", gtmSnippet(on)!)(window, document);
    expect(window.__ostaGtm).toBe(1);
    expect(added).toHaveLength(0);
    waiting.forEach((f) => f());
    expect(added.map((s) => s.src)).toEqual(["https://www.googletagmanager.com/gtm.js?id=GTM-ABC123"]);
  });
});
