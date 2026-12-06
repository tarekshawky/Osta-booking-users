import { OLD_POSTS } from "./oldSiteRedirects";

const decode = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

// Where an old article address leads. `exists` says whether an article with that name is published on this website.
export async function oldPostTarget(rawSlug: string, exists: (slug: string) => Promise<boolean>): Promise<{ path: string; permanent: boolean }> {
  const slug = decode(rawSlug);
  if (/^[a-z0-9][a-z0-9-]{0,200}$/.test(slug) && (await exists(slug))) return { path: `/blogs/${slug}`, permanent: true };
  return { path: Object.prototype.hasOwnProperty.call(OLD_POSTS, slug) ? OLD_POSTS[slug] : "/blogs", permanent: false };
}
