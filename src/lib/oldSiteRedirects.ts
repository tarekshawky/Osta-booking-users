// Addresses of the old website (www.ostaservices.com before it moved here), so a visitor or a search engine arriving by an old link finds a
// page. Made from the old sitemap. "permanent" marks the matches that are certain (same page or clearly the same subject); the others are the
// closest page by the words in the address and are temporary, so they can be corrected later without browsers having remembered them.

export type OldRedirect = { source: string; destination: string } & ({ permanent: boolean } | { statusCode: 301 });

const PAGES: OldRedirect[] = [
  { source: "/prime-membership", destination: "/pricing", permanent: false },
  { source: "/ac-service-price", destination: "/pricing", permanent: true },
  { source: "/home-maintenance-ajman", destination: "/services/ac-repair-uae", permanent: false },
  { source: "/ac-services-uae", destination: "/services", permanent: false },
  { source: "/ac-clean-uae", destination: "/services/ac-cleaning-uae", permanent: true },
  { source: "/ac-coil-clean-uae", destination: "/services/ac-cleaning-uae", permanent: false },
  { source: "/ac-repair-maintenance-uae", destination: "/services/ac-repair-uae", permanent: false },
  { source: "/mold-removal-uae", destination: "/services/ac-cleaning-uae", permanent: false },
  { source: "/ac-duct-cleaning-uae", destination: "/services/duct-cleaning-uae", permanent: true },
  { source: "/ac-installation-replacement-uae", destination: "/services/split-ac-installation-uae", permanent: false },
  { source: "/general-maintenance", destination: "/services/ac-repair-uae", permanent: false },
  { source: "/interior-finishing-service-uae", destination: "/services/painting-decoration-uae", permanent: false },
  { source: "/areas-we-cover-uae", destination: "/locations", permanent: true },
  { source: "/llms", destination: "/llms.txt", permanent: true },
  { source: "/osta-services-chatgpt", destination: "/", permanent: false },
  { source: "/osta-services-vs-others", destination: "/", permanent: false },
  { source: "/our-client", destination: "/", permanent: false },
  { source: "/terms-and-conditions", destination: "/policies/terms-and-conditions", permanent: true },
  { source: "/careers", destination: "/join-osta-team/jobs", permanent: true },
  { source: "/faq", destination: "/knowledge/faq", permanent: true },
  { source: "/types-of-air-conditioners-uae", destination: "/services", permanent: false },
  { source: "/best-ac-brands-uae-guide", destination: "/services", permanent: false },
  { source: "/osta-best-ac-services-uae", destination: "/services", permanent: false },
  { source: "/blogs/page/2", destination: "/", permanent: false },
  { source: "/blogs/feed", destination: "/", permanent: false },
  { source: "/blogs/resources", destination: "/", permanent: false },
  { source: "/blogs/ac-maintenance", destination: "/knowledge/services/ac-maintenance", permanent: true },
  { source: "/blogs/tag/cleaning-services", destination: "/cleaning-services", permanent: true },
  { source: "/blogs/page/3", destination: "/", permanent: false },
  { source: "/blogs/ac-cleaning", destination: "/services/ac-cleaning-uae", permanent: false },
  { source: "/blogs/general-maintenance", destination: "/services/ac-repair-uae", permanent: false },
  { source: "/blogs/resources/page/2", destination: "/", permanent: false },
  { source: "/blogs/resources/feed", destination: "/", permanent: false },
  { source: "/blogs/ac-maintenance/page/2", destination: "/services/ac-repair-uae", permanent: false },
  { source: "/blogs/ac-maintenance/feed", destination: "/services/ac-repair-uae", permanent: false },
  { source: "/blogs/page/4", destination: "/", permanent: false },
  { source: "/blogs/ac-cleaning/page/2", destination: "/services/ac-cleaning-uae", permanent: false },
  { source: "/blogs/ac-cleaning/feed", destination: "/services/ac-cleaning-uae", permanent: false },
  { source: "/blogs/general-maintenance/feed", destination: "/services/ac-repair-uae", permanent: false },
  { source: "/blogs/ac-maintenance/page/3", destination: "/services/ac-repair-uae", permanent: false },
  { source: "/blogs/page/5", destination: "/", permanent: false },
  { source: "/blogs/ac-maintenance/page/4", destination: "/services/ac-repair-uae", permanent: false },
  { source: "/blogs/page/6", destination: "/", permanent: false },
  { source: "/blogs/page/7", destination: "/", permanent: false },
];

export const OLD_SITE_REDIRECTS: OldRedirect[] = [
  ...PAGES,
  // Lists of the old blog (by author or tag), and its front page.
  { source: "/blogs/post", destination: "/blogs", permanent: true },
  { source: "/blogs/author/:path*", destination: "/blogs", permanent: false },
  { source: "/blogs/tag/:path*", destination: "/blogs", permanent: false },
  // An article whose address had a picture's file name stuck to it ("...-2-ajmanwebp"); it is now called "...-2-ajman".
  { source: "/blog/ac-repair-al-jurf-2-ajmanwebp", destination: "/blogs/ac-repair-al-jurf-2-ajman", permanent: true },
  // About used to be /about; the page is at /about-us (the address of the old website too).
  { source: "/about", destination: "/about-us", permanent: true },
  // Other names the booking page is asked by (the developer guide asks for a 301 to the one page).
  { source: "/booking", destination: "/book", statusCode: 301 },
  { source: "/book-now", destination: "/book", statusCode: 301 },
  // The blog used to live at /blog (the list, every article, every category); it is /blogs now, with the same names after it.
  { source: "/blog", destination: "/blogs", permanent: true },
  { source: "/blog/:path*", destination: "/blogs/:path*", permanent: true },
];

// Old articles (/blogs/post/<name>): where each goes while there is no article with the same name here (see the route of that address).
// An article not listed goes to the blog.
export const OLD_POSTS: Record<string, string> = {
  "ac-repair-al-jurf-1-ajman": "/blogs/ac-repair-al-jurf-ajman",
  "ac-repair-al-jurf-2-ajman": "/blogs/ac-repair-al-jurf-2-ajman",
  "ac-repair-al-jurf-3-ajman": "/blogs/ac-repair-al-jurf-3-ajman",
  "ac-bad-smell-first-start-uae": "/blogs/ac-bad-smell-first-start-uae",
  "why-ac-leaking-water-inside-uae": "/blogs/why-ac-leaking-water-inside-uae",
};
