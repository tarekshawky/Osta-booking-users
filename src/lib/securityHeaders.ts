// Security headers for the public website. Written to close the gaps a scanner reports (clickjacking, content-type sniffing, no
// content-security-policy) WITHOUT breaking what the site does: Next.js's own inline scripts, tracking scripts the owner adds in the
// admin (Google Tag Manager, Meta Pixel …), embedded Google Maps, the "use my location" button, and the admin's page preview.
//
// A strict nonce-based script policy is deliberately not used: it would switch every page to per-request rendering (no caching) and
// block the scripts the owner pastes into Website → Integrations. What is enforced instead is everything that is safe to enforce.

export type Header = { key: string; value: string };

// A browser that has seen this goes straight to https for a year, even when http is typed or linked. No includeSubDomains or preload:
// they would force https on every other address under the domain too, and preload is slow to undo.
export const HSTS: Header = { key: "Strict-Transport-Security", value: "max-age=31536000" };

export function securityHeaders(opts: { framedBy?: string[] } = {}): Header[] {
  // Who may show this page inside a frame: the site itself, and (for the preview route only) the admin that embeds it.
  const ancestors = ["'self'", ...(opts.framedBy ?? [])].join(" ");
  const csp = [
    "object-src 'none'", // no plug-ins (Flash, Java applets …)
    "base-uri 'self'", // an injected <base> tag cannot redirect relative links
    `frame-ancestors ${ancestors}`, // clickjacking protection (the modern X-Frame-Options)
    // Next.js inline scripts + https tracking scripts; never http:, data: or blob:. 'unsafe-eval' is for Tag Manager: its "Custom
    // JavaScript" variables are run with eval, and are silently empty without it.
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https:",
    "frame-src https:", // embedded maps, video and the bot check: https only
  ].join("; ");
  return [
    { key: "Content-Security-Policy", value: csp },
    HSTS,
    // Keeps other sites' windows from reaching this page through window.opener. Pop-ups this site opens (WhatsApp, maps) still work, and
    // the admin's preview frame is not affected: the policy only applies to a page opened on its own, never to one shown inside a frame.
    { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    // geolocation stays on for this site: the booking form has a "use my location" button
    { key: "Permissions-Policy", value: "camera=(), microphone=(), payment=(), usb=(), geolocation=(self)" },
  ];
}

// The origins of the admin app that may show the website's draft preview in a frame (the page editor does).
export function adminOrigins(env: { apiBase?: string; extra?: string }): string[] {
  const out = new Set<string>();
  const add = (v: string) => { try { const u = new URL(v.trim()); if (u.protocol === "https:" || u.hostname === "localhost") out.add(u.origin); } catch { /* ignore a bad value */ } };
  if (env.apiBase) add(env.apiBase);
  for (const v of (env.extra ?? "").split(",")) if (v.trim()) add(v);
  return [...out];
}
