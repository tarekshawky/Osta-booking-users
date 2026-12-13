import { NextResponse } from "next/server";
import { ERP_ORIGIN } from "@/lib/api";
import { fetchSite } from "@/lib/site";

// The favicon is the image chosen in the admin (Website → Site & Contact). Browsers, Google and iPhones want small, square,
// reliable files, so the picture (often large, sometimes WebP) is resized here to a PNG of the size asked for.
async function sourceBytes(src: string): Promise<Buffer | null> {
  if (src.startsWith("data:")) {
    const comma = src.indexOf(",");
    return comma < 0 ? null : Buffer.from(src.slice(comma + 1), /;base64/.test(src.slice(0, comma)) ? "base64" : "utf8");
  }
  const res = await fetch(src.startsWith("/") ? `${ERP_ORIGIN}${src}` : src, { next: { revalidate: 3600 } });
  return res.ok ? Buffer.from(await res.arrayBuffer()) : null;
}

// What kind of picture these bytes are, from their first bytes (never from a name or header). SVG is left out: it can carry script.
export function imageType(b: Buffer): string | null {
  if (b.length < 12) return null;
  if (b.subarray(0, 4).toString("hex") === "89504e47") return "image/png";
  if (b.subarray(0, 3).toString("hex") === "ffd8ff") return "image/jpeg";
  if (b.subarray(0, 4).toString("latin1") === "GIF8") return "image/gif";
  if (b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return "image/webp";
  if (b.subarray(0, 4).toString("hex") === "00000100") return "image/x-icon";
  return null;
}

export async function faviconResponse(size: number, requestUrl: string): Promise<Response> {
  // No favicon chosen yet (or it can't be read): the built-in icon, for a short time so a fix shows quickly.
  const fallback = () => NextResponse.redirect(new URL("/favicon-default.ico", requestUrl), { status: 307, headers: { "Cache-Control": "public, max-age=300" } });
  const { settings } = await fetchSite();
  if (!settings.faviconUrl) return fallback();
  try {
    const bytes = await sourceBytes(settings.faviconUrl);
    if (!bytes) return fallback();
    const cache = "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800";
    // sharp is a native library: it runs on Vercel but not on Cloudflare Workers, where the chosen picture is served as it is
    // (browsers scale it down themselves).
    const sharp = await import("sharp").then((m) => m.default).catch(() => null);
    if (!sharp) {
      const type = imageType(bytes);
      return type ? new Response(new Uint8Array(bytes), { headers: { "Content-Type": type, "Cache-Control": cache } }) : fallback();
    }
    const png = await sharp(bytes).resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png({ compressionLevel: 9 }).toBuffer();
    return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png", "Cache-Control": cache } });
  } catch {
    return fallback();
  }
}
