import { afterEach, describe, expect, it, vi } from "vitest";
import { AGENT_TOOLS, bookingPath, bookingPathFrom } from "./agentTools";
import { homeLd } from "./homeLd";
import { homeMarkdown, wantsMarkdown } from "./homeMarkdown";
import { serverCard } from "./mcpInfo";
import { DEFAULT_SITE } from "./site";
import { buildRobotsTxt } from "./technicalFiles";
import type { PricingConfig, ServiceSummary } from "./api";
import type { CmsPage } from "./cms";
import { OPTIONS, POST } from "@/app/mcp/route";

const SITE = "https://www.ostaservices.com";
const service = { slug: "ac-repair-uae", nameEn: "AC Repair", nameAr: "تصليح المكيفات", shortDescriptionEn: "Fast repair.", shortDescriptionAr: "تصليح سريع.", iconName: null, coverImageUrl: null, priceFrom: 120, priceNote: null } as ServiceSummary;
const tool = (n: string) => AGENT_TOOLS.find((t) => t.name === n)!;
const answer = (data: unknown) => vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ data }), { headers: { "Content-Type": "application/json" } })));
afterEach(() => vi.unstubAllGlobals());

describe("wantsMarkdown", () => {
  it("is for readers that name text/markdown at least as high as a web page", () => {
    expect(wantsMarkdown("text/markdown")).toBe(true);
    expect(wantsMarkdown("text/markdown, text/html, */*")).toBe(true);
    expect(wantsMarkdown("text/html;q=0.8, text/markdown")).toBe(true);
  });
  it("never takes the page away from a browser", () => {
    expect(wantsMarkdown("text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,*/*;q=0.8")).toBe(false);
    expect(wantsMarkdown("text/html, text/markdown;q=0.5")).toBe(false);
    expect(wantsMarkdown("text/markdown;q=0, text/html")).toBe(false);
    expect(wantsMarkdown("*/*")).toBe(false);
    expect(wantsMarkdown(null)).toBe(false);
  });
});

describe("homeMarkdown", () => {
  const cms = { blocks: [
    { type: "mascotHero", hidden: false, props: { heading: { en: "AC Repair\nin the UAE.", ar: "تصليح المكيفات" } } },
    { type: "homeSection", hidden: false, props: { kind: "services", heading: { en: "Our services", ar: "خدماتنا" } } },
    { type: "homeSection", hidden: false, props: { kind: "faq", heading: { en: "FAQs", ar: "أسئلة" }, items: [{ title: { en: "How do I book?", ar: "كيف أحجز؟" }, text: { en: "[Online](/book).", ar: "من الموقع." } }] } },
    { type: "homeSection", hidden: true, props: { kind: "why", heading: { en: "Hidden part", ar: "" }, items: [{ title: { en: "Secret", ar: "" } }] } },
  ] } as unknown as CmsPage;
  const base = { siteUrl: SITE, title: "Title", description: "About.", site: DEFAULT_SITE, services: [service], posts: [], plans: null, offices: [], reviews: null };
  it("writes the sections the page shows, and not the hidden ones", () => {
    const md = homeMarkdown({ ...base, lang: "en", cms });
    expect(md.startsWith("# AC Repair in the UAE.\n\n> About.")).toBe(true);
    expect(md).toContain("- [AC Repair](https://www.ostaservices.com/services/ac-repair-uae) (from AED 120): Fast repair.");
    expect(md).toContain("### How do I book?\n\n[Online](https://www.ostaservices.com/book).");
    expect(md).toContain(`${SITE}/policies/terms-and-conditions`);
    expect(md).not.toContain("Secret");
  });
  it("is in Arabic, with Arabic links, for /ar; and still lists the services without an editable homepage", () => {
    expect(homeMarkdown({ ...base, lang: "ar", cms })).toContain("[تصليح المكيفات](https://www.ostaservices.com/ar/services/ac-repair-uae)");
    expect(homeMarkdown({ ...base, lang: "en", cms: null })).toContain("/services/ac-repair-uae");
  });
});

describe("homeLd", () => {
  it("has an organization, a local business, the website and the services, linked together", () => {
    const ld = homeLd({ site: DEFAULT_SITE, office: undefined, services: [service], reviews: { value: 5, count: 210 }, siteUrl: SITE });
    expect(ld.map((x) => x["@type"])).toEqual(["Organization", ["LocalBusiness", "HomeAndConstructionBusiness"], "WebSite", "ItemList"]);
    expect(ld[1]).toMatchObject({ parentOrganization: { "@id": ld[0]["@id"] }, aggregateRating: { ratingValue: "5.0", reviewCount: "210" } });
    expect(JSON.stringify(ld[3])).toContain('"minPrice":120');
  });
  it("claims no address, rating or services it was not given", () => {
    const ld = homeLd({ site: DEFAULT_SITE, office: undefined, services: [], reviews: null, siteUrl: SITE });
    expect(ld).toHaveLength(3);
    expect(JSON.stringify(ld)).not.toMatch(/PostalAddress|AggregateRating/);
  });
});

describe("robots.txt Content-Signal", () => {
  const robots = (aiPolicy: "allow" | "block-training" | "block-all", allowIndexing = true) => buildRobotsTxt({ allowIndexing, aiPolicy, extra: "", sitemapUrl: `${SITE}/sitemap.xml` });
  it("follows the AI choice made in the admin, inside the group for every crawler", () => {
    expect(robots("allow")).toContain("User-agent: *\nContent-Signal: search=yes, ai-input=yes\nAllow: /");
    expect(robots("block-training")).toContain("ai-input=yes, ai-train=no");
    expect(robots("block-all")).toContain("ai-input=no, ai-train=no");
  });
  it("promises nothing while the site is closed to search engines", () => expect(robots("allow", false)).not.toContain("Content-Signal"));
});

describe("booking links", () => {
  it("fills in only a real slug and a known emirate", () => {
    expect(bookingPath({ service: "ac-cleaning", emirate: "Ajman", area: "Al Zorah" })).toBe("/book?service=ac-cleaning&emirate=Ajman&area=Al+Zorah");
    expect(bookingPath({ service: "../x?y=1", emirate: "Paris" })).toBe("/book");
    expect(bookingPathFrom({ service: 5, lang: "ar" })).toBe("/ar/book");
  });
});

describe("get_prices", () => {
  const config = {
    regions: [{ id: "r1", slug: "ajman", nameEn: "Ajman", nameAr: "عجمان" }, { id: "r2", slug: "dubai", nameEn: "Dubai", nameAr: "دبي" }],
    services: [
      { id: "1", slug: "ac-cleaning", nameEn: "Split AC Cleaning", nameAr: "تنظيف مكيف سبليت", pricingUnit: "AC_UNIT", unitLabelEn: "per AC unit", minQuantity: 1, prices: [{ regionId: "r1", unitPriceFils: 12050 }, { regionId: "r2", unitPriceFils: 15000 }] },
      { id: "2", slug: "gas", nameEn: "Gas", nameAr: "غاز", pricingUnit: "VISIT", priceMode: "INSPECTION", minQuantity: 1, prices: [] },
    ],
    rules: { minimumOrderFils: 10000 }, tax: { vatRatePercent: 0, pricesIncludeVat: true },
  } as unknown as PricingConfig;
  it("gives the price of the asked emirate in dirhams", async () => {
    answer(config);
    const r = await tool("get_prices").run({ service: "ac cleaning", emirate: "Ajman" });
    expect(r).toMatchObject({ matches: 1, minimumOrderAed: 100, services: [{ slug: "ac-cleaning", prices: [{ emirate: "Ajman", priceAed: 120.5 }] }] });
  });
  it("says when a price needs a visit, and finds nothing for an empty search", async () => {
    answer(config);
    expect(await tool("get_prices").run({ service: "gas" })).toMatchObject({ services: [{ priceAfterInspection: true }] });
    expect(await tool("get_prices").run({})).toMatchObject({ matches: 0, services: [] });
  });
});

describe("MCP server", () => {
  const call = (method: string, params: object = {}) =>
    POST(new Request(`${SITE}/mcp`, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", "MCP-Protocol-Version": "2025-11-25" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) }))
      .then(async (r) => { const t = await r.text(); return JSON.parse(/^data: (\{.*)$/m.exec(t)?.[1] ?? t); });
  it("introduces itself with the same name and version as its card", async () => {
    const { result } = await call("initialize", { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "test", version: "1" } });
    const card = serverCard();
    expect(result.serverInfo).toMatchObject(card.serverInfo);
    expect(result.capabilities).toEqual(card.capabilities);
    expect(card).toMatchObject({ name: card.serverInfo.name, version: card.serverInfo.version, transport: { endpoint: `${SITE}/mcp` } });
    expect(card.description.length).toBeLessThanOrEqual(100);
  });
  it("lists the tools and answers a call", async () => {
    const { result } = await call("tools/list");
    expect(result.tools.map((t: { name: string }) => t.name)).toEqual(["list_services", "get_prices", "check_area", "search_knowledge", "get_contact", "get_booking_link"]);
    answer([service]);
    const called = await call("tools/call", { name: "list_services", arguments: {} });
    expect(called.result.structuredContent.services[0]).toMatchObject({ slug: "ac-repair-uae", startingPriceAed: 120 });
  });
  it("reports a failure without its details, and can be reached from another website", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("internal address"); }));
    const { result } = await call("tools/call", { name: "list_services", arguments: {} });
    expect(result.isError).toBe(true);
    expect(JSON.stringify(result)).not.toContain("internal address");
    expect(OPTIONS().headers.get("Access-Control-Allow-Origin")).toBe("*");
  });
});
