// A page's data travels to the browser twice: as the HTML, and again as the data React starts from. These trims make the second copy
// smaller without changing anything on screen.
import type { CmsBlock } from "@/lib/cms";
import type { BlockData } from "@/lib/cms-data";

// An English page never shows the Arabic words (the language only changes by opening the /ar address, which loads new data), so they are
// emptied. Only where an English one exists, so anything written in Arabic alone still shows. An Arabic page keeps everything: it falls
// back to English, and matches packages and services by their English names.
export function oneLanguage<T>(value: T, lang: "en" | "ar"): T {
  return lang === "en" ? (dropArabic(value) as T) : value;
}

const written = (v: unknown) => (typeof v === "string" ? v.trim() !== "" : Array.isArray(v) && v.length > 0);

function dropArabic(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(dropArabic);
  if (!value || typeof value !== "object") return value;
  const obj = value as Record<string, unknown>;
  return Object.fromEntries(
    Object.entries(obj).map(([key, v]) => {
      const english = key === "ar" ? "en" : key.endsWith("Ar") ? `${key.slice(0, -2)}En` : "";
      if (english && written(v) && written(obj[english])) return [key, typeof v === "string" ? "" : []];
      return [key, dropArabic(v)];
    }),
  );
}

// Keeps only what the page's blocks can show (see which block reads what in components/cms).
export function slimBlockData(blocks: CmsBlock[], data: BlockData, lang: "en" | "ar"): BlockData {
  const shown = blocks.filter((b) => !b.hidden);
  const has = (type: CmsBlock["type"]) => shown.some((b) => b.type === type);

  // The "guides" section shows a few titles and pictures; only the blog preview block shows more, with a summary.
  const guides = shown.filter((b) => b.type === "homeSection" && b.props.kind === "guides").map((b) => Math.max(1, Number(b.props.count) || 3));
  const posts = has("blogPreview") ? data.posts : data.posts.slice(0, Math.max(0, ...guides)).map((p) => ({ ...p, excerptEn: "", excerptAr: "" }));

  // A branch's questions, areas, services and photos are only drawn by the branches block.
  const locations = has("locations") ? data.locations : data.locations.map((l) => ({ ...l, faqs: [], coverage: [], categories: [], images: [], embedUrl: "" }));

  // The comparison table, the terms and the package builder are only drawn by the packages block.
  const maintenance = has("maintenancePackages")
    ? data.maintenance
    : Object.fromEntries(Object.entries(data.maintenance).map(([k, m]) => [k, m && { ...m, settings: null, comparison: [], terms: { en: [], ar: [] }, builder: null }]));

  // The area finder searches names in both languages, so those stay; only the chosen area's services and office are in one.
  const places = data.places.map((p) => ({ ...p, services: oneLanguage(p.services, lang), office: oneLanguage(p.office, lang) }));

  return {
    ...data,
    places,
    posts: oneLanguage(posts, lang),
    locations: oneLanguage(locations, lang),
    maintenance: oneLanguage(maintenance, lang),
    services: oneLanguage(data.services, lang),
  };
}
