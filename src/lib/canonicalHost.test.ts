import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { canonicalTarget } from "./canonicalHost";
import { proxy } from "../proxy";

const ask = (url: string) => proxy(new NextRequest(url, { headers: { host: new URL(url).host } }));

describe("ostaservices.com without www", () => {
  it("is sent permanently to www with its path and query, and told to use https", () => {
    const res = ask("https://ostaservices.com/ar/services?from=ad");
    expect(res.status).toBe(308);
    expect(res.headers.get("location")).toBe("https://www.ostaservices.com/ar/services?from=ad");
    expect(res.headers.get("strict-transport-security")).toBe("max-age=31536000");
  });
  it("moves only that exact address, and leaves /api and /.well-known", () => {
    expect(canonicalTarget("ostaservices.com:443", "/", "")).toBe("https://www.ostaservices.com/");
    for (const other of ["www.ostaservices.com", "ostaservicesxcom", "localhost:3000", "choice.hostingersite.com", null]) expect(canonicalTarget(other, "/", ""), String(other)).toBeNull();
    for (const path of ["/api/revalidate", "/.well-known/acme-challenge/x"]) expect(canonicalTarget("ostaservices.com", path, ""), path).toBeNull();
  });
  it("leaves the www address to the language rewrite", () => {
    expect(ask("https://www.ostaservices.com/ar/services").headers.get("x-middleware-rewrite")).toContain("/services");
  });
});
