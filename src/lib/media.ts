// Picture addresses are saved in the database as full addresses of the first admin. When the website talks to another admin (a copy on
// another host with the same database), they are pointed at that one, so the pictures do not depend on the first admin staying up.
const FIRST_ADMIN_MEDIA = "https://osta-invoices.vercel.app/api/media/";
const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "https://osta-invoices.com/api/v1";
const OWN_MEDIA = `${API_BASE.replace(/\/api\/v1\/?$/, "")}/api/media/`;

export function ownMedia(text: string, own: string = OWN_MEDIA): string {
  return text.split(FIRST_ADMIN_MEDIA).join(own);
}

// res.json() for answers from the admin that can carry picture addresses (also those written inside article text).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function readJson(res: Response): Promise<any> {
  return JSON.parse(ownMedia(await res.text()));
}

// The origin of the admin that keeps the pictures (the API address without /api/v1).
export const ADMIN_ORIGIN = API_BASE.replace(/\/api\/v1\/?$/, "");

const ADMIN_PICTURE = /^https:\/\/[^/\s]+\/api\/media\/([A-Za-z0-9_-]+)(\?[^#\s]*)?$/;

// The address of a picture for Open Graph / Twitter cards. A picture kept by the admin is given on this website's own address
// (/media/<id>, which next.config.ts forwards to the admin), so cards never name the admin's host. Anything else is passed on
// unchanged when it is a web address, and dropped otherwise.
export function shareImage(url: string | null | undefined, origin: string): string | undefined {
  const u = (url ?? "").trim();
  if (!/^https?:\/\//.test(u)) return undefined;
  const m = ADMIN_PICTURE.exec(u);
  return m ? `${origin}/media/${m[1]}${m[2] ?? ""}` : u;
}

// A picture of the admin's library, asked for on this website's own address (/media/<id>, see next.config.ts), so the browser uses the
// connection it already has instead of opening a second one to the admin. For the picture at the top of a page; anything else is unchanged.
export function sameSitePicture(url: string, own: string = OWN_MEDIA): string {
  return url.startsWith(own) ? `/media/${url.slice(own.length)}` : url;
}
