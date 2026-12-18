import { BOOK_PATH, EMIRATES } from "@/lib/quickBooking";

// Readable booking addresses: /book/sharjah/mleiha opens the booking form with the emirate and the area already written.
// The old /book?emirate=Sharjah&area=Mleiha form still works (it is sent to the clean address when that loses nothing).

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_AREA_SLUG = 60;

export function slugify(text: string): string {
  return text.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export const isSlug = (s: string) => SLUG.test(s) && s.length <= MAX_AREA_SLUG;

// "umm-al-quwain" -> "Umm Al Quwain" (the name the form and the booking message use), or "" when it is not one of the eight emirates.
export const emirateFromSlug = (slug: string): string => EMIRATES.find((e) => slugify(e.en) === slug)?.en ?? "";

const titleCase = (slug: string) => slug.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");

// "mleiha" -> "Mleiha". A name we already list (a published area or one waiting for its page) is used as written there, so "jvc" gives
// "JVC"; any other slug is written with capital letters.
export function areaFromSlug(slug: string, known: readonly string[] = []): string {
  return known.find((n) => slugify(n) === slug) ?? titleCase(slug);
}

// The readable booking address for a place. Falls back to the old address with parameters when the emirate is not one of ours or the
// area has no letters or digits a clean address could carry (for example a name typed in Arabic).
export function bookPlacePath(emirate: string, area?: string): string {
  const e = EMIRATES.find((x) => x.en === emirate);
  const a = area ? slugify(area) : "";
  if (!e || (area && (!a || !isSlug(a)))) {
    const q = new URLSearchParams();
    if (emirate) q.set("emirate", emirate);
    if (area) q.set("area", area);
    return q.size ? `${BOOK_PATH}?${q.toString().replace(/\+/g, "%20")}` : BOOK_PATH;
  }
  return `${BOOK_PATH}/${slugify(e.en)}${a ? `/${a}` : ""}`;
}

// Where an old /book?emirate=…&area=… address should go, or null when it should stay where it is: the emirate is not recognised, or
// turning the area into an address would change how it reads (the form would then show a different name).
export function cleanBookPath(emirate: string | undefined, area: string | undefined, known: readonly string[] = []): string | null {
  const e = EMIRATES.find((x) => x.en === emirate);
  if (!e) return null;
  const typed = (area ?? "").trim();
  if (!typed) return bookPlacePath(e.en);
  const slug = slugify(typed);
  if (!slug || !isSlug(slug) || areaFromSlug(slug, known) !== typed) return null;
  return bookPlacePath(e.en, typed);
}
