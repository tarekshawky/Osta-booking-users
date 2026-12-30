import { PRODUCTION_ORIGIN } from "@/lib/siteUrl";

// An address of this website written in full ("https://www.ostaservices.com/about-us") as its path ("/about-us"). Anything else,
// another website's address included, stays as it is.
export function ownPath(address: string, origin: string): string {
  const bare = (host: string) => host.toLowerCase().replace(/^www\./, "");
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    return address;
  }
  const own = [origin, PRODUCTION_ORIGIN].some((o) => bare(new URL(o).host) === bare(url.host));
  return own && /^https?:$/.test(url.protocol) ? `${url.pathname}${url.search}` : address;
}
