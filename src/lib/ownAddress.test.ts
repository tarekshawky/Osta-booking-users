import { describe, expect, it } from "vitest";
import { ownPath } from "./ownAddress";

const origin = "https://www.ostaservices.com";

describe("ownPath", () => {
  it("turns a full address of this website into its path, with or without www", () => {
    expect(ownPath("https://www.ostaservices.com/about-us", origin)).toBe("/about-us");
    expect(ownPath("https://ostaservices.com/ar/services", origin)).toBe("/ar/services");
    expect(ownPath("http://www.ostaservices.com/", origin)).toBe("/");
  });
  it("leaves paths, other websites and nonsense alone", () => {
    for (const v of ["/about-us", "https://example.test/about-us", "https://ostaservices.com.example.test/x", "not an address", "mailto:info@ostaservices.com"]) expect(ownPath(v, origin)).toBe(v);
  });
});
