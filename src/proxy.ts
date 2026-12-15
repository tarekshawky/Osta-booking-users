import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { wantsMarkdown } from "@/lib/homeMarkdown";
import { LANG_HEADER, splitLocale } from "@/lib/localePath";

// The Arabic version of every page is served from /ar/<page>: this serves the normal page for <page> and tells it the language through a
// header (read by serverLang and the root layout). The homepage (/ and /ar) is served as Markdown to a reader that asks for it.
// It runs for /ar addresses, and for / only when the request names text/markdown; nothing else on the site goes through it.
export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();
  const { lang, path } = splitLocale(url.pathname);
  url.pathname = path === "/" && wantsMarkdown(request.headers.get("accept")) ? "/home.md" : path;
  const headers = new Headers(request.headers);
  if (lang === "ar") headers.set(LANG_HEADER, "ar");
  return NextResponse.rewrite(url, { request: { headers } });
}

export const config = { matcher: ["/ar", "/ar/:path*", { source: "/", has: [{ type: "header", key: "accept", value: ".*text/markdown.*" }] }] };
