// One address for the website: ostaservices.com without "www" is sent to www.ostaservices.com with the same path and query, so search
// engines do not see two copies. /api is left alone (the admin calls it), and so is /.well-known (used to renew certificates).
// Done in src/proxy.ts and not in next.config: Next sends no extra headers with the redirects listed there, and this one has to tell
// the browser to use https for the bare address too.
export function canonicalTarget(host: string | null, pathname: string, search: string): string | null {
  if ((host ?? "").toLowerCase().split(":")[0] !== "ostaservices.com") return null;
  if (pathname.startsWith("/api/") || pathname.startsWith("/.well-known/")) return null;
  return `https://www.ostaservices.com${pathname}${search}`;
}
