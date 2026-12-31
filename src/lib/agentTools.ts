import { api } from "@/lib/api";
import { searchPlaces, COVERAGE_LABEL } from "@/lib/areaFinder";
import { bodyOf, fetchKnowledge, searchKnowledge, titleOf } from "@/lib/knowledge";
import { localizePath } from "@/lib/localePath";
import { fetchLocations } from "@/lib/locations";
import { fetchPlaces } from "@/lib/places";
import { BOOK_PATH, EMIRATES } from "@/lib/quickBooking";
import { fetchSite } from "@/lib/site";
import { PRODUCTION_ORIGIN } from "@/lib/siteUrl";

// What AI assistants can ask this website: the same tools are offered by the MCP server (/mcp) and, inside an open page, by WebMCP
// (components/AgentTools). They only read what the public pages already show. None of them sends a booking: they give the address of
// the booking form, and the customer checks it and sends it.

type Args = Record<string, unknown>;
type Lang = "en" | "ar";
export type AgentTool = {
  name: string; title: string; description: string;
  inputSchema: { type: "object"; properties: Record<string, { type: "string"; description: string; enum?: string[]; maxLength?: number }>; required?: string[]; additionalProperties: false };
  run: (args: Args) => Promise<Record<string, unknown>>;
};

const MAX_TEXT = 200;
const MAX_PRICES = 15;
const LANG = { type: "string" as const, enum: ["en", "ar"], description: "Language of the answer: en (default) or ar." };
const EMIRATE = { type: "string" as const, enum: EMIRATES.map((e) => e.en as string), description: "Emirate or city." };

// Callers outside this code choose these values, so each is checked here, whatever the protocol in front has already checked.
const text = (a: Args, key: string) => (typeof a[key] === "string" ? (a[key] as string).trim().slice(0, MAX_TEXT) : "");
const langOf = (a: Args): Lang => (a.lang === "ar" ? "ar" : "en");
const name = (x: { nameEn: string; nameAr: string }, lang: Lang) => (lang === "ar" ? x.nameAr || x.nameEn : x.nameEn);
const url = (path: string, lang: Lang) => `${PRODUCTION_ORIGIN}${localizePath(path, lang)}`;
const aed = (fils: number) => fils / 100;
const plain = (v: string) => v.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

// The address of the booking form with the service and place filled in.
export function bookingPath(o: { service?: string; emirate?: string; area?: string }): string {
  const q = new URLSearchParams();
  if (o.service && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(o.service)) q.set("service", o.service);
  if (EMIRATES.some((e) => e.en === o.emirate)) q.set("emirate", o.emirate!);
  if (o.area) q.set("area", o.area);
  return q.size ? `${BOOK_PATH}?${q}` : BOOK_PATH;
}

export const BOOKING_INPUT: AgentTool["inputSchema"] = {
  type: "object",
  properties: {
    service: { type: "string", maxLength: MAX_TEXT, description: "Service slug, from list_services or get_prices." },
    emirate: EMIRATE,
    area: { type: "string", maxLength: MAX_TEXT, description: "Area or community name." },
    lang: LANG,
  },
  additionalProperties: false,
};
export const bookingPathFrom = (a: Args) => localizePath(bookingPath({ service: text(a, "service"), emirate: text(a, "emirate"), area: text(a, "area") }), langOf(a));

export const AGENT_TOOLS: AgentTool[] = [
  {
    name: "list_services",
    title: "List services",
    description: "List the home services Osta Services offers in the UAE (AC repair, cleaning, installation, electrical, painting, handyman, home cleaning), each with its starting price in AED and page address.",
    inputSchema: { type: "object", properties: { lang: LANG }, additionalProperties: false },
    async run(a) {
      const lang = langOf(a);
      const services = await api.services();
      return {
        services: services.map((s) => ({
          slug: s.slug, name: name(s, lang), description: (lang === "ar" && s.shortDescriptionAr) || s.shortDescriptionEn,
          startingPriceAed: s.priceFrom, url: url(`/services/${s.slug}`, lang),
        })),
      };
    },
  },
  {
    name: "get_prices",
    title: "Get prices",
    description: "Get current unit prices in AED for a service, by emirate. Search by what the customer needs, for example 'ac cleaning' or 'gas refill'. Prices are per unit; the final cost depends on the quantity and the booking type.",
    inputSchema: {
      type: "object",
      properties: { service: { type: "string", maxLength: MAX_TEXT, description: "Words to look for in the service name, in English or Arabic." }, emirate: EMIRATE, lang: LANG },
      required: ["service"],
      additionalProperties: false,
    },
    async run(a) {
      const lang = langOf(a);
      const words = plain(text(a, "service")).split(" ").filter(Boolean);
      const config = await api.pricingConfig();
      const regionName = new Map(config.regions.map((r) => [r.id, r]));
      const emirate = text(a, "emirate");
      const pricesOf = (rows: { regionId: string; unitPriceFils: number }[]) =>
        rows.flatMap((p) => {
          const r = regionName.get(p.regionId);
          return r && (!emirate || r.nameEn === emirate) ? [{ emirate: name(r, lang), priceAed: aed(p.unitPriceFils) }] : [];
        });
      const found = words.length ? config.services.filter((s) => { const hay = plain(`${s.nameEn} ${s.nameAr} ${s.slug}`); return words.every((w) => hay.includes(w)); }) : [];
      return {
        matches: found.length,
        services: found.slice(0, MAX_PRICES).map((s) => ({
          slug: s.slug, name: name(s, lang),
          unit: (lang === "ar" && s.unitLabelAr) || s.unitLabelEn || s.pricingUnit,
          minimumQuantity: s.minQuantity,
          ...(s.priceMode === "INSPECTION" ? { priceAfterInspection: true } : { prices: pricesOf(s.prices) }),
          ...(s.options?.length ? { options: s.options.map((o) => ({ name: name(o, lang), prices: pricesOf(o.prices) })) } : {}),
          ...(s.noteEn || s.noteAr ? { note: (lang === "ar" && s.noteAr) || s.noteEn || s.noteAr } : {}),
          bookingUrl: url(bookingPath({ service: s.slug, emirate }), lang),
        })),
        ...(config.rules?.minimumOrderFils ? { minimumOrderAed: aed(config.rules.minimumOrderFils) } : {}),
        ...(config.tax.vatRatePercent > 0 ? { vatPercent: config.tax.vatRatePercent, pricesIncludeVat: config.tax.pricesIncludeVat } : {}),
        pricingUrl: url("/pricing", lang),
      };
    },
  },
  {
    name: "check_area",
    title: "Check service area",
    description: "Check whether Osta Services has a service page for an area or community in the UAE, and whether cover there is active, limited or coming soon.",
    inputSchema: { type: "object", properties: { area: { type: "string", maxLength: MAX_TEXT, description: "Area, community or emirate name, in English or Arabic." }, lang: LANG }, required: ["area"], additionalProperties: false },
    async run(a) {
      const lang = langOf(a);
      const rows = searchPlaces(await fetchPlaces(), text(a, "area"));
      return {
        areas: rows.map((r) => ({ name: name(r, lang), emirate: name(r.emirate, lang), coverage: COVERAGE_LABEL[r.coverage]?.[lang] ?? r.coverage, url: url(r.path, lang) })),
        // The list holds the areas that have their own page, so an empty answer is not a "no".
        ...(rows.length ? {} : { note: "No page for this area. That does not mean it is not served: ask on WhatsApp.", areasUrl: url("/locations", lang) }),
      };
    },
  },
  {
    name: "search_knowledge",
    title: "Search company facts",
    description: "Answer a question about Osta Services (warranty, cancellation, booking, payments, packages, offices) from the company's own checked facts. An empty list means there is no checked answer.",
    inputSchema: { type: "object", properties: { question: { type: "string", maxLength: MAX_TEXT, description: "The question, in the language given in lang." }, lang: LANG }, required: ["question"], additionalProperties: false },
    async run(a) {
      const lang = langOf(a);
      const k = await fetchKnowledge(300);
      const items = k ? [...k.sections, ...(k.aiSections ?? [])].flatMap((s) => s.items) : [];
      return {
        answers: searchKnowledge(items, text(a, "question"), lang).map((i) => ({
          title: titleOf(i, lang), text: bodyOf(i, lang), source: i.sourceUrl.startsWith("/") ? url(i.sourceUrl, lang) : i.sourceUrl || null, checkedAt: i.verifiedAt,
        })),
      };
    },
  },
  {
    name: "get_contact",
    title: "Get contact details",
    description: "Get Osta Services' phone number, WhatsApp link, office addresses, and the addresses of the contact and terms pages.",
    inputSchema: { type: "object", properties: { lang: LANG }, additionalProperties: false },
    async run(a) {
      const lang = langOf(a);
      const [{ settings }, offices] = await Promise.all([fetchSite(), fetchLocations()]);
      return {
        phone: settings.phone,
        ...(settings.whatsapp ? { whatsappUrl: `https://wa.me/${settings.whatsapp}` } : {}),
        offices: offices.map((o) => ({ name: name(o, lang), address: (lang === "ar" && o.addressAr) || o.addressEn, phone: o.phone, mapUrl: o.mapsUrl })),
        contactUrl: url("/contact-us", lang),
        termsUrl: url("/policies/terms-and-conditions", lang),
      };
    },
  },
];

// Only on the MCP server: inside an open page the same thing is done by opening the form (components/AgentTools).
export const BOOKING_LINK_TOOL: AgentTool = {
  name: "get_booking_link",
  title: "Get a booking link",
  description: "Get a link to the Osta Services booking form with the service and place filled in. This does not make a booking: give the link to the customer, who completes the form and sends it.",
  inputSchema: BOOKING_INPUT,
  run: async (a) => ({ bookingUrl: `${PRODUCTION_ORIGIN}${bookingPathFrom(a)}` }),
};
