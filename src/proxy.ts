import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { LANG_HEADER, splitLocale } from "@/lib/localePath";

// The Arabic version of every page is served from /ar/<page>: this serves the normal page for <page> and tells it the language through a
// header (read by serverLang and the root layout). It runs for /ar addresses only, nothing else on the site goes through it.
export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.pathname = splitLocale(url.pathname).path;
  const headers = new Headers(request.headers);
  headers.set(LANG_HEADER, "ar");
  return NextResponse.rewrite(url, { request: { headers } });
}

export const config = { matcher: ["/ar", "/ar/:path*"] };
