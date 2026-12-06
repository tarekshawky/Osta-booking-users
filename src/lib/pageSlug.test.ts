import { describe, expect, it } from "vitest";
import { isPageSlug } from "@/lib/cms";

describe("isPageSlug", () => {
  it("accepts the addresses a page can have", () => {
    for (const s of ["about", "ac-repair-dubai", "area-1", "a"]) expect(isPageSlug(s)).toBe(true);
  });
  it("refuses probes and addresses no page can have", () => {
    for (const s of ["wp-login.php", ".env", "Admin", "a--b", "-a", "a-", "a_b", "a b", "%E0%A4%A", "", "إيه"]) expect(isPageSlug(s)).toBe(false);
  });
});
