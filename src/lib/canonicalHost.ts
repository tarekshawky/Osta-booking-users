// One address for the website: ostaservices.com without "www" is sent to www.ostaservices.com with the same path and query, so search
// engines do not see two copies. /api is left alone (the admin calls it), and so is /.well-known (used to renew certificates).
export const CANONICAL_HOST_REDIRECT = {
  source: "/:path((?!api/|\\.well-known/).*)",
  has: [{ type: "host" as const, value: "ostaservices\\.com" }],
  destination: "https://www.ostaservices.com/:path",
  permanent: true,
};
