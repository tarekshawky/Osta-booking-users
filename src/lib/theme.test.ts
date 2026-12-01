import { describe, expect, it } from "vitest";
import { onDark, themeFrom } from "./theme";

describe("themeFrom", () => {
  it("is dark unless the visitor chose light", () => {
    expect(themeFrom(undefined)).toBe("dark");
    expect(themeFrom("anything")).toBe("dark");
    expect(themeFrom("dark")).toBe("dark");
    expect(themeFrom("light")).toBe("light");
  });
});

describe("onDark", () => {
  it("keeps light writing on a dark colour only", () => {
    expect(onDark("#050b1a")).toBe("osta-on-dark");
    expect(onDark("#0c1a33")).toBe("osta-on-dark");
    expect(onDark("#2563eb")).toBe("osta-on-dark");
    expect(onDark("#ffffff")).toBe("");
    expect(onDark("#fde68a")).toBe("");
  });
  it("ignores anything that is not a colour", () => {
    expect(onDark(undefined)).toBe("");
    expect(onDark("navy")).toBe("");
    expect(onDark("#000")).toBe("");
  });
});
