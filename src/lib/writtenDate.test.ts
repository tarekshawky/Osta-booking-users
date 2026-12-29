import { describe, expect, it } from "vitest";
import { writtenDate } from "./writtenDate";

describe("a written date", () => {
  const date = new Date("2026-01-05T21:00:00Z");
  const options = { day: "2-digit", month: "long", year: "numeric", timeZone: "Asia/Dubai" } as const;

  it("is day, month and year with no punctuation, in the UAE's day", () => {
    expect(writtenDate(date, "ar-AE", options)).toBe("06 يناير 2026");
    expect(writtenDate(date, "en-GB", options)).toBe("06 January 2026");
  });
});
