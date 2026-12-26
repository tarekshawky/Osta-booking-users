import { describe, expect, it } from "vitest";
import { OLD_POSTS, OLD_SITE_REDIRECTS } from "./oldSiteRedirects";
import { oldPostTarget } from "./oldPost";

describe("old website addresses", () => {
  it("every redirect goes to an address on this website, never to itself, and no address is listed twice", () => {
    const seen = new Set<string>();
    for (const r of OLD_SITE_REDIRECTS) {
      expect(r.source.startsWith("/"), r.source).toBe(true);
      expect(r.destination.startsWith("/") && !r.destination.startsWith("//"), r.destination).toBe(true);
      expect(r.destination).not.toBe(r.source);
      expect(seen.has(r.source), `twice: ${r.source}`).toBe(false);
      seen.add(r.source);
    }
  });
  it("never takes over a page of this website", () => {
    const sources = new Set(OLD_SITE_REDIRECTS.map((r) => r.source));
    for (const page of ["/", "/services", "/pricing", "/ac-services-al-ain", "/blogs", "/about-us", "/contact", "/book", "/locations", "/knowledge", "/knowledge-center", "/contact-us", "/policies", "/sitemap.xml", "/robots.txt", "/llms.txt"]) expect(sources.has(page), page).toBe(false);
    // nothing may send a visitor to an address that is itself redirected
    for (const r of OLD_SITE_REDIRECTS) expect(sources.has(r.destination), `${r.source} -> ${r.destination}`).toBe(false);
  });
  it("leads the other names of the booking page to it with a 301", () => {
    for (const source of ["/booking", "/book-now"]) expect(OLD_SITE_REDIRECTS.find((r) => r.source === source), source).toEqual({ source, destination: "/book", statusCode: 301 });
  });
  it("sends an old article to the article of the same name when it is published", async () => {
    expect(await oldPostTarget("ac-repair-al-jurf-1-ajman", async () => true)).toEqual({ path: "/blogs/ac-repair-al-jurf-1-ajman", permanent: true });
  });
  it("otherwise to the closest one we know, or the blog, without making it permanent", async () => {
    expect(await oldPostTarget("ac-repair-al-jurf-1-ajman", async () => false)).toEqual({ path: OLD_POSTS["ac-repair-al-jurf-1-ajman"], permanent: false });
    expect(await oldPostTarget("something-else", async () => false)).toEqual({ path: "/blogs", permanent: false });
    expect(await oldPostTarget("constructor", async () => false)).toEqual({ path: "/blogs", permanent: false });
  });
  it("does not ask about names that are not article names", async () => {
    let asked = 0;
    const r = await oldPostTarget("%D8%AF%D9%84%D9%8A%D9%84", async () => { asked++; return true; });
    expect(asked).toBe(0);
    expect(r.permanent).toBe(false);
  });
});
