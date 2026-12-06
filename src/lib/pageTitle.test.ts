import { describe, expect, it } from "vitest";
import { pageTitle } from "./pageTitle";

describe("pageTitle", () => {
  it("keeps a title that already has the brand as it is", () => {
    expect(pageTitle("Home Maintenance Services UAE | OSTA Services")).toEqual({ absolute: "Home Maintenance Services UAE | OSTA Services" });
    expect(pageTitle("خدمات آسطا | صيانة")).toEqual({ absolute: "خدمات آسطا | صيانة" });
  });
  it("leaves other titles to the layout, which adds the brand", () => {
    expect(pageTitle("Spider Control")).toBe("Spider Control");
  });
});
