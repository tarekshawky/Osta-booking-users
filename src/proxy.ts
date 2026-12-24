import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { wantsMarkdown } from "@/lib/homeMarkdown";
import { LANG_HEADER, splitLocale } from "@/lib/localePath";
import { canonicalTarget } from "@/lib/canonicalHost";
import { HSTS } from "@/lib/securityHeaders";

// The Arabic version of every page is served from /ar/<page>: this serves the normal page for <page> and tells it the language through a
// header (read by serverLang and the root layout). The homepage (/ and /ar) is served as Markdown to a reader that asks for it.
// It runs for /ar addresses, for / when the request names text/markdown, and for every address asked without "www" (which it moves to
// www); nothing else on the site goes through it.
export function proxy(request: NextRequest) {
  const target = canonicalTarget(request.headers.get("host"), request.nextUrl.pathname, request.nextUrl.search);
  if (target) return NextResponse.redirect(target, { status: 308, headers: { [HSTS.key]: HSTS.value } });
  const url = request.nextUrl.clone();
  const { lang, path } = splitLocale(url.pathname);
  url.pathname = path === "/" && wantsMarkdown(request.headers.get("accept")) ? "/home.md" : path;
  const headers = new Headers(request.headers);
  if (lang === "ar") headers.set(LANG_HEADER, "ar");
  return NextResponse.rewrite(url, { request: { headers } });
}

// The matcher must be written out here (Next reads it at build time).
export const config = {
  matcher: [
    "/ar",
    "/ar/:path*",
    { source: "/", has: [{ type: "header", key: "accept", value: ".*text/markdown.*" }] },
    { source: "/:path((?!api/|\\.well-known/).*)", has: [{ type: "host", value: "ostaservices\\.com" }] },
  ],
};
