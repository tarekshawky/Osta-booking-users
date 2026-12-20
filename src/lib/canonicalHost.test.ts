import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";

describe("ostaservices.com without www", () => {
  it("is sent permanently to www, and only that exact address", async () => {
    const rules = await nextConfig.redirects!();
    const rule = rules.find((r) => r.destination === "https://www.ostaservices.com/:path" && r.has);
    expect(rule).toMatchObject({ permanent: true });
    const host = rule!.has![0] as { type: string; value: string };
    const matches = (h: string) => new RegExp(`^${host.value}$`).test(h);
    expect(host.type).toBe("host");
    expect(matches("ostaservices.com")).toBe(true);
    for (const other of ["www.ostaservices.com", "ostaservicesxcom", "localhost", "choice.hostingersite.com"]) expect(matches(other), other).toBe(false);
  });
});
