// Picture addresses are saved in the database as full addresses of the first admin. When the website talks to another admin (a copy on
// another host with the same database), they are pointed at that one, so the pictures do not depend on the first admin staying up.
const FIRST_ADMIN_MEDIA = "https://osta-invoices.vercel.app/api/media/";
const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "https://osta-invoices.vercel.app/api/v1";
const OWN_MEDIA = `${API_BASE.replace(/\/api\/v1\/?$/, "")}/api/media/`;

export function ownMedia(text: string, own: string = OWN_MEDIA): string {
  return text.split(FIRST_ADMIN_MEDIA).join(own);
}

// res.json() for answers from the admin that can carry picture addresses (also those written inside article text).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function readJson(res: Response): Promise<any> {
  return JSON.parse(ownMedia(await res.text()));
}
