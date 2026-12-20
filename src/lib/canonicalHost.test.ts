import { describe, expect, it } from "vitest";
import { CANONICAL_HOST_REDIRECT } from "./canonicalHost";

// Not imported from next.config: on the server that import fails the type check and stops the build.
describe("ostaservices.com without www", () => {
  it("is sent permanently to www, and only that exact address", () => {
    expect(CANONICAL_HOST_REDIRECT).toMatchObject({ permanent: true, destination: "https://www.ostaservices.com/:path" });
    const matches = (h: string) => new RegExp(`^${CANONICAL_HOST_REDIRECT.has[0].value}$`).test(h);
    expect(matches("ostaservices.com")).toBe(true);
    for (const other of ["www.ostaservices.com", "ostaservicesxcom", "localhost", "choice.hostingersite.com"]) expect(matches(other), other).toBe(false);
  });
});
