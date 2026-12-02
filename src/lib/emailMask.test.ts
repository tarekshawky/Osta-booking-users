import { describe, it, expect } from "vitest";
import { decodeEmail, encodeEmail } from "./emailMask";

describe("emailMask", () => {
  it("round-trips an address and does not contain it in plain text", () => {
    const enc = encodeEmail("info@ostaservices.com");
    expect(enc).not.toContain("info");
    expect(enc).not.toContain("@");
    expect(decodeEmail(enc)).toBe("info@ostaservices.com");
  });
  it("gives nothing for an empty or damaged value", () => {
    expect(encodeEmail("")).toBe("");
    expect(decodeEmail("")).toBe("");
    expect(decodeEmail("%%%")).toBe("");
  });
});
