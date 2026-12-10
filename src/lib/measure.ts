// The website's own visit counter. It sends page views and actions to the admin, where management reads them (Website → Analytics).
// Everyone is counted without any identifier and nothing is stored on their device. Only visitors who accepted analytics cookies get a
// random visitor and session number, so their pages can be followed from one to the next. The server keeps no internet address.
import { ERP_ORIGIN } from "./api";
import { allowed, CONSENT_KEY, parseConsent } from "./consent";
import { splitLocale } from "./localePath";

const ENDPOINT = `${ERP_ORIGIN}/api/v1/analytics/collect`;
const VISITOR_KEY = "osta_vid";
const SESSION_KEY = "osta_sid";
const SKIP_KEY = "osta_notrack"; // staff open the site once with ?osta_notrack=1 so their own visits are not counted
const SESSION_GAP = 30 * 60_000;

export type Hit =
  | { kind: "view"; path: string; lang: "en" | "ar"; entry: boolean }
  | { kind: "event"; path: string; lang: "en" | "ar"; name: string }
  | { kind: "leave"; path: string; lang: "en" | "ar"; title: string; seconds: number }
  | { kind: "vital"; path: string; lang: "en" | "ar"; name: string; value: number };

// Funnel steps are reported once per visit, however often a box is edited.
const ONCE = new Set(["service_selected", "location_selected", "details_filled", "booking_started"]);

type Arrival = { referrer: string; landing: string; utmSource: string; utmMedium: string; utmCampaign: string; paidClick: boolean };

let arrival: Arrival | null = null;
let requireConsent = true;
let current: { path: string; lang: "en" | "ar" } | null = null;
let visibleSince: number | null = null;
let onScreen = 0;
const queue: Hit[] = [];
const done = new Set<string>();

export const setConsentRequired = (v: boolean) => {
  requireConsent = v;
};

function off(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const flag = new URLSearchParams(window.location.search).get(SKIP_KEY);
    if (flag === "1") window.localStorage.setItem(SKIP_KEY, "1");
    if (flag === "0") window.localStorage.removeItem(SKIP_KEY);
    if (window.localStorage.getItem(SKIP_KEY) === "1") return true;
  } catch {
    // storage is blocked: count anyway, without identifiers
  }
  // Not automated browsers, and not the admin's preview frame.
  return navigator.webdriver === true || window.self !== window.top || window.location.pathname.startsWith("/preview");
}

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`).replace(/[^A-Za-z0-9_-]/g, "").slice(0, 36);

function identity(): { visitor?: string; session?: string; firstVisit?: boolean } {
  try {
    const store = window.localStorage;
    if (!allowed(parseConsent(store.getItem(CONSENT_KEY), Date.now()), requireConsent).analytics) {
      store.removeItem(VISITOR_KEY);
      store.removeItem(SESSION_KEY);
      return {};
    }
    const now = Date.now();
    let visitor = store.getItem(VISITOR_KEY);
    const fresh = !visitor;
    if (!visitor) store.setItem(VISITOR_KEY, (visitor = newId()));
    let session: { id: string; last: number; first: boolean } | null = null;
    try {
      session = JSON.parse(store.getItem(SESSION_KEY) ?? "null");
    } catch {
      session = null;
    }
    if (!session?.id || now - session.last > SESSION_GAP) session = { id: newId(), last: now, first: fresh };
    session.last = now;
    store.setItem(SESSION_KEY, JSON.stringify(session));
    return { visitor, session: session.id, firstVisit: session.first };
  } catch {
    return {};
  }
}

function readArrival(path: string): Arrival {
  const q = new URLSearchParams(window.location.search);
  let referrer = "";
  try {
    referrer = document.referrer ? new URL(document.referrer).hostname : "";
  } catch {
    referrer = "";
  }
  return {
    referrer, landing: path,
    utmSource: q.get("utm_source") ?? "", utmMedium: q.get("utm_medium") ?? "", utmCampaign: q.get("utm_campaign") ?? "",
    paidClick: ["gclid", "gbraid", "wbraid", "msclkid", "ttclid"].some((k) => q.has(k)),
  };
}

function flush() {
  if (!queue.length || !arrival) return;
  const hits = queue.splice(0, 20);
  const body = JSON.stringify({ ...arrival, ...identity(), screen: `${window.screen.width}x${window.screen.height}`, hits });
  try {
    // A plain-text body needs no permission request first, and is still delivered if the page is being closed.
    if (navigator.sendBeacon?.(ENDPOINT, body)) return;
    void fetch(ENDPOINT, { method: "POST", body, keepalive: true, mode: "no-cors" }).catch(() => {});
  } catch {
    // counting must never break the page
  }
}

const here = () => {
  const { lang, path } = splitLocale(window.location.pathname);
  return { lang, path };
};

// Time the current page was actually on screen since it was last reported.
function leave() {
  if (visibleSince !== null) onScreen += Date.now() - visibleSince;
  visibleSince = null;
  const seconds = Math.round(onScreen / 1000);
  if (current && seconds >= 1) {
    queue.push({ kind: "leave", ...current, title: document.title, seconds: Math.min(seconds, 1800) });
    onScreen = 0;
  }
}

export function measureView() {
  if (off()) return;
  const page = here();
  if (current && current.path === page.path && current.lang === page.lang) return;
  let entry = false;
  if (!arrival) {
    arrival = readArrival(page.path);
    entry = arrival.referrer.replace(/^www\./, "") !== window.location.hostname.replace(/^www\./, "");
  } else leave();
  current = page;
  onScreen = 0;
  visibleSince = document.visibilityState === "visible" ? Date.now() : null;
  queue.push({ kind: "view", ...page, entry });
  flush();
}

export function measureEvent(name: string) {
  if (off()) return;
  if (ONCE.has(name)) {
    if (done.has(name)) return;
    done.add(name);
  }
  const page = here();
  arrival ??= readArrival(page.path);
  queue.push({ kind: "event", ...page, name });
  flush();
}

export function measureVital(name: string, value: number) {
  if (off() || !current || !["LCP", "INP", "CLS", "FCP", "TTFB"].includes(name)) return;
  // One figure of each kind per page load.
  if (done.has(`vital:${name}`)) return;
  done.add(`vital:${name}`);
  queue.push({ kind: "vital", ...current, name, value: name === "CLS" ? Math.round(value * 1000) / 1000 : Math.round(value) });
  // Some measurements only arrive as the page is being left: send those at once, otherwise they travel with the next report.
  if (document.visibilityState === "hidden") queueMicrotask(flush);
}

export function measureVisibility() {
  if (off()) return;
  if (document.visibilityState === "hidden") {
    leave();
    flush();
  } else visibleSince = Date.now();
}
