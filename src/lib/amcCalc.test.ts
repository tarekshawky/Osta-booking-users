import { describe, expect, it } from "vitest";
import { formatUaePhone, phoneFull, toNational, allProblems, buildSelections, companyProblems, defaultVisits, fromPayload, initialForm, lineSelection, newBranch, newIdempotencyKey, newLine, parseQuantity, parseResume, submitBranches, toPayload, type Catalog, type CatalogService } from "./amcCalc";

const scope = { en: [], ar: [] };
const svc = (o: Partial<CatalogService>): CatalogService => ({ code: "SPLIT_AC", nameEn: "Split AC", nameAr: "سبليت", quantityLabelEn: "Units", quantityLabelAr: "وحدات", pricingUnit: "PER_UNIT_VISIT", frequencyRule: "VISITS", visitOptions: [2, 4, 6, 12], needsQuantity: true, manualQuote: false, included: scope, notIncluded: scope, conditions: scope, ...o });
const catalog: Catalog = {
  currency: "AED", emirates: [{ key: "dubai", nameEn: "Dubai", nameAr: "دبي" }, { key: "ajman", nameEn: "Ajman", nameAr: "عجمان" }],
  companyTypes: [{ value: "Office", ar: "مكتب" }], branchTypes: [{ value: "Office", ar: "مكتب" }],
  services: [svc({}), svc({ code: "DUCT_OPENING", frequencyRule: "ANNUAL_ONCE", visitOptions: [] }), svc({ code: "PAINTING", manualQuote: true, needsQuantity: false, frequencyRule: "NONE", visitOptions: [] }), svc({ code: "HANDYMAN", needsQuantity: false, pricingUnit: "HOURLY_VISIT" })],
  settings: { displayMode: "exact", otpEmailRequired: true, otpTtlMinutes: 10, draftExpiryDays: 14, inspectionUnitsThreshold: 50, handymanIncludedHours: 2 }, privacyPolicy: { slug: "privacy-policy", published: true }, pricingVersion: 1,
};
const [split, duct, painting, handyman] = catalog.services;

describe("quantities and visits", () => {
  it("reads only whole quantities from 1 to 100000", () => {
    expect(parseQuantity("12")).toBe(12);
    for (const bad of ["", "0", "-3", "2.5", "1e3", "abc", "100001", " "]) expect(parseQuantity(bad)).toBeNull();
  });
  it("starts with 4 visits when allowed, else the first option, and none when visits do not apply", () => {
    expect(defaultVisits(split)).toBe(4);
    expect(defaultVisits(svc({ visitOptions: [1, 2] }))).toBe(1);
    expect(defaultVisits(duct)).toBeNull();
  });
  it("leaves an incomplete service out and sends a complete one without any price", () => {
    expect(lineSelection(split, newLine(split))).toBeNull();
    expect(lineSelection(split, { ...newLine(split), quantity: "10" })).toEqual({ serviceCode: "SPLIT_AC", quantity: 10, visitsPerYear: 4 });
    expect(lineSelection(split, { ...newLine(split), unknown: true })).toEqual({ serviceCode: "SPLIT_AC", quantityUnknown: true, visitsPerYear: 4 });
    expect(lineSelection(duct, { ...newLine(duct), quantity: "40" })).toEqual({ serviceCode: "DUCT_OPENING", quantity: 40 });
    expect(lineSelection(handyman, newLine(handyman))).toEqual({ serviceCode: "HANDYMAN", visitsPerYear: 4 });
    expect(lineSelection(painting, { ...newLine(painting), description: "Repaint 3 floors", area: "900 sqm" })).toEqual({ serviceCode: "PAINTING", details: { area: "900 sqm", description: "Repaint 3 floors" } });
    expect(JSON.stringify(lineSelection(split, { ...newLine(split), quantity: "3" }))).not.toMatch(/price|total|amount|cost/i);
  });
});

describe("what is priced and sent", () => {
  const branch = { ...newBranch(), name: "Main", emirate: "dubai", address: "Shop 1, Deira", lines: [{ ...newLine(split), quantity: "5" }, newLine(handyman), newLine(duct)] };
  it("prices only branches with an emirate and a complete service", () => {
    const out = buildSelections([branch, { ...newBranch(), emirate: "dubai", lines: [newLine(split)] }, { ...newBranch(), lines: [{ ...newLine(split), quantity: "1" }] }], catalog, (n) => `Branch ${n}`);
    expect(out).toHaveLength(1);
    expect(out[0].lines.map((l) => l.serviceCode)).toEqual(["SPLIT_AC", "HANDYMAN"]);
  });
  it("names an unnamed branch", () => {
    const out = buildSelections([{ ...branch, name: " " }], catalog, (n) => `Branch ${n}`);
    expect(out[0].name).toBe("Branch 1");
  });
  it("sends branch information with the selections and never a price field", () => {
    const sent = submitBranches({ ...initialForm(), branches: [{ ...branch, mapUrl: "https://maps.example/x", inspectionDate: "2027-01-10" }] }, catalog);
    expect(sent[0]).toMatchObject({ key: branch.key, emirate: "dubai", address: "Shop 1, Deira", mapUrl: "https://maps.example/x", preferredInspectionDate: "2027-01-10", type: "Other" });
    expect(JSON.stringify(sent)).not.toMatch(/price|total|amount|cost|margin/i);
  });
});

describe("checks before sending", () => {
  const ok = { legalName: "Acme LLC", contactName: "Sam", jobTitle: "", email: "sam@acme.ae", mobile: "+971 50 123 4567", website: "", trn: "", companyType: "Office" };
  it("accepts good company details", () => expect(companyProblems(ok)).toEqual([]));
  it("names each wrong company field", () => {
    const kinds = companyProblems({ ...ok, legalName: "A", email: "nope", mobile: "12", trn: "123", companyType: "", contactName: "" }).map((p) => p.kind).sort();
    expect(kinds).toEqual(["companyType", "contactName", "email", "legalName", "mobile", "trn"]);
  });
  it("wants a name, emirate, address and a complete service for every branch", () => {
    const form = initialForm();
    expect(allProblems(form, catalog).map((p) => p.kind)).toEqual(expect.arrayContaining(["legalName", "branchName", "emirate", "address", "noServices"]));
    const b = { ...form.branches[0], name: "Main", emirate: "ajman", address: "Industrial Area 3", lines: [{ ...newLine(split), quantity: "2" }] };
    expect(allProblems({ ...form, company: ok, branches: [b] }, catalog)).toEqual([]);
    expect(allProblems({ ...form, company: ok, branches: [{ ...b, lines: [newLine(split)] }] }, catalog).map((p) => p.kind)).toEqual(["lineIncomplete"]);
  });
  it("rejects a map link that is not http(s)", () => {
    const b = { ...newBranch(), name: "M", emirate: "dubai", address: "Somewhere 1", mapUrl: "javascript:alert(1)", lines: [{ ...newLine(split), quantity: "1" }] };
    expect(allProblems({ ...initialForm(), company: ok, branches: [b] }, catalog).map((p) => p.kind)).toEqual(["mapUrl"]);
  });
});

describe("saving and resuming", () => {
  it("round-trips the typed details", () => {
    const form = { ...initialForm(), notes: "Call first", company: { ...initialForm().company, legalName: "Acme", companyType: "Office" }, branches: [{ ...newBranch(), name: "HQ", emirate: "dubai", lines: [{ ...newLine(split), quantity: "8", visits: 6 }] }] };
    expect(fromPayload(JSON.parse(JSON.stringify(toPayload(form))), catalog)).toEqual(form);
  });
  it("does not trust a saved payload: unknown services, emirates, visits and junk are cleaned", () => {
    const back = fromPayload({ company: { legalName: 5, companyType: "Hacker" }, branches: [{ key: "bad key!", emirate: "mars", lines: [{ code: "NOPE" }, { code: "SPLIT_AC", quantity: "1a2", visits: 99, price: 1 }] }, 7] }, catalog)!;
    expect(back.company.legalName).toBe("");
    expect(back.company.companyType).toBe("");
    expect(back.branches[0].emirate).toBe("");
    expect(back.branches[0].key).toMatch(/^[A-Za-z0-9_-]{1,60}$/);
    expect(back.branches[0].lines).toEqual([{ code: "SPLIT_AC", quantity: "12", unknown: false, visits: 4, area: "", description: "", notes: "" }]);
    expect(back.branches).toHaveLength(2);
    expect(fromPayload(null, catalog)).toBeNull();
  });
  it("reads the resume link", () => {
    expect(parseResume("abcd2345.ABCDEFGHIJKLMNOPQRST1234")).toEqual({ code: "ABCD2345", secret: "ABCDEFGHIJKLMNOPQRST1234" });
    for (const bad of [null, "", "abc.def", "ABCD2345", "ABCD2345.short", "ABCD2345.has space inside here ok ok", "<script>.x"]) expect(parseResume(bad)).toBeNull();
  });
  it("makes request keys the server accepts", () => {
    expect(newIdempotencyKey()).toMatch(/^[A-Za-z0-9_-]{16,64}$/);
    expect(newIdempotencyKey()).not.toBe(newIdempotencyKey());
  });
});

describe("UAE phone numbers", () => {
  it("accepts UAE mobiles in the usual spellings and writes them one way", () => {
    for (const v of ["+971 50 123 4567", "+971501234567", "00971501234567", "971501234567", "050 123 4567", "0501234567", "+971 (50) 123-4567"]) {
      expect(formatUaePhone(v, false)).toBe("+971 50 123 4567");
    }
    expect(formatUaePhone("0551234567", false)).toBe("+971 55 123 4567");
  });
  it("rejects other countries, wrong lengths and non-mobile numbers", () => {
    for (const v of ["+44 7911 123456", "+1 415 555 2671", "501234567", "+971 50 123 456", "+971 50 123 45678", "+971 51 123 4567", "+971 4 123 4567", "abc", ""]) {
      expect(formatUaePhone(v, false)).toBeNull();
    }
  });
  it("lets the on-site phone be a landline", () => {
    expect(formatUaePhone("04 123 4567", true)).toBe("+971 4 123 4567");
    expect(formatUaePhone("+971 6 123 4567", true)).toBe("+971 6 123 4567");
    expect(formatUaePhone("+971 1 123 4567", true)).toBeNull();
  });
  it("keeps only the digits after the fixed +971", () => {
    expect(toNational("050 123 4567")).toBe("501234567");
    expect(toNational("+971 50 123 4567")).toBe("501234567");
    expect(toNational("00971501234567")).toBe("501234567");
    expect(toNational("abc50-12x3")).toBe("50123");
    expect(toNational("5012345678901")).toBe("501234567");
    expect(phoneFull("501234567", false)).toBe("+971 50 123 4567");
    expect(phoneFull("41234567", false)).toBeNull();
    expect(phoneFull("41234567", true)).toBe("+971 4 123 4567");
    expect(phoneFull("", true)).toBeNull();
  });
  it("reports a non-UAE company mobile before sending", () => {
    const f = initialForm();
    f.company.mobile = "+44 7911 123456";
    expect(companyProblems(f.company).some((p) => p.kind === "mobile")).toBe(true);
    f.company.mobile = "+971 50 123 4567";
    expect(companyProblems(f.company).some((p) => p.kind === "mobile")).toBe(false);
  });
});
