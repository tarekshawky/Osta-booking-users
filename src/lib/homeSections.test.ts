import { describe, expect, it } from "vitest";
import type { MaintenancePackage, ServiceSummary } from "./api";
import { consentedReviews, pickServices, planFeatures, provenFigures, type Review } from "./homeSections";

const svc = (slug: string) => ({ slug }) as ServiceSummary;
const review = (o: Partial<Review>): Review => ({ name: "A", area: "", date: "", stars: 5, text: { en: "Good", ar: "" }, sourceUrl: "", photoUrl: "", consent: "yes", ...o });

describe("homepage sections", () => {
  it("shows the chosen services in the chosen order, skipping unknown names", () => {
    const all = [svc("a"), svc("b"), svc("c")];
    expect(pickServices(all, "", 2).map((s) => s.slug)).toEqual(["a", "b"]);
    expect(pickServices(all, "/services/c, a, zzz", 8).map((s) => s.slug)).toEqual(["c", "a"]);
  });
  it("lists a package's first lines by service name", () => {
    const plan = { lines: [{ serviceId: "1", quantityEn: "2", quantityAr: "" }, { serviceId: "x", quantityEn: "1", quantityAr: "" }, { serviceId: "2", quantityEn: "", quantityAr: "" }] } as unknown as MaintenancePackage;
    expect(planFeatures(plan, [{ id: "1", nameEn: "AC visits", nameAr: "" }, { id: "2", nameEn: "Check", nameAr: "" }], false)).toEqual(["AC visits: 2", "Check"]);
  });
  it("hides a review without consent, a name or words", () => {
    const shown = consentedReviews([review({}), review({ consent: "no" }), review({ name: " " }), review({ text: { en: "", ar: "" } })], (v) => v.en);
    expect(shown).toHaveLength(1);
  });
  it("hides a figure without a source", () => {
    const label = { en: "Emirates", ar: "" };
    expect(provenFigures([{ value: "7", label, source: "Company records, 2026" }, { value: "2,500+", label, source: " " }]).map((f) => f.value)).toEqual(["7"]);
  });
});
