// The logic of the Corporate AMC calculator that has nothing to do with the screen: the form's shape, what is sent to the price calculation,
// what is checked before sending, and how a saved form is read back. Prices are never held or computed here: they only ever come from the
// server (the calculator shows what /amc/quote answers), and nothing in this file puts a price in a request.

export type Lang = "en" | "ar";
export type Scope = { en: string[]; ar: string[] };

export type CatalogService = {
  code: string; nameEn: string; nameAr: string; quantityLabelEn: string; quantityLabelAr: string; pricingUnit: string; frequencyRule: string;
  visitOptions: number[]; needsQuantity: boolean; manualQuote: boolean; included: Scope; notIncluded: Scope; conditions: Scope;
};

export type Catalog = {
  currency: "AED";
  emirates: { key: string; nameEn: string; nameAr: string }[];
  companyTypes: { value: string; ar: string }[];
  branchTypes: { value: string; ar: string }[];
  services: CatalogService[];
  settings: { displayMode: "exact" | "range"; otpEmailRequired: boolean; otpTtlMinutes: number; draftExpiryDays: number; inspectionUnitsThreshold: number; handymanIncludedHours: number };
  privacyPolicy: { slug: string; published: boolean };
  pricingVersion: number;
};

export type FormLine = { code: string; quantity: string; unknown: boolean; visits: number | null; area: string; description: string; notes: string };
export type FormBranch = {
  key: string; name: string; type: string; emirate: string; address: string; mapUrl: string; contactName: string; contactPhone: string; inspectionDate: string; notes: string;
  lines: FormLine[];
};
export type FormCompany = { legalName: string; contactName: string; jobTitle: string; email: string; mobile: string; website: string; trn: string; companyType: string };
export type FormState = { company: FormCompany; branches: FormBranch[]; notes: string };

export const MAX_BRANCHES = 50;
export const MAX_QUANTITY = 100000;

export const emptyCompany = (): FormCompany => ({ legalName: "", contactName: "", jobTitle: "", email: "", mobile: "", website: "", trn: "", companyType: "" });

export function newKey(): string {
  const c = typeof crypto !== "undefined" ? crypto : undefined;
  if (c?.randomUUID) return c.randomUUID().replace(/-/g, "").slice(0, 12);
  return Math.random().toString(36).slice(2, 14).padEnd(12, "0");
}

export const newBranch = (): FormBranch => ({ key: newKey(), name: "", type: "", emirate: "", address: "", mapUrl: "", contactName: "", contactPhone: "", inspectionDate: "", notes: "", lines: [] });
export const initialForm = (): FormState => ({ company: emptyCompany(), branches: [newBranch()], notes: "" });

// A request key that stays the same for one send, so that pressing the button twice (or a network retry) stores one request.
export function newIdempotencyKey(): string {
  const c = typeof crypto !== "undefined" ? crypto : undefined;
  const raw = c?.randomUUID ? c.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
  return `amc-${raw}`.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64).padEnd(16, "0");
}

export const defaultVisits = (s: CatalogService): number | null => (s.frequencyRule !== "VISITS" ? null : s.visitOptions.includes(4) ? 4 : (s.visitOptions[0] ?? null));
export const newLine = (s: CatalogService): FormLine => ({ code: s.code, quantity: "", unknown: false, visits: defaultVisits(s), area: "", description: "", notes: "" });

// A branch with the services a page is about already ticked. Codes the catalogue no longer has are skipped.
export function withServices(branch: FormBranch, catalog: Catalog, codes: string[]): FormBranch {
  const lines = codes.flatMap((code) => { const s = catalog.services.find((x) => x.code === code); return s ? [newLine(s)] : []; });
  return { ...branch, lines };
}

// A home owner types only their own name, phone and e-mail. The server's company fields are filled from those: the request is stored under the
// person's name, as a residential property.
export function asHome(form: FormState): FormState {
  return {
    ...form,
    company: { ...form.company, contactName: form.company.legalName, companyType: "Other", jobTitle: "", website: "", trn: "" },
    branches: form.branches.map((b) => ({ ...b, type: "Residential Accommodation", contactName: "", contactPhone: "" })),
  };
}

export const parseQuantity = (v: string): number | null => {
  const t = v.trim();
  if (!/^\d{1,6}$/.test(t)) return null;
  const n = Number(t);
  return n >= 1 && n <= MAX_QUANTITY ? n : null;
};

export type ApiLine = { serviceCode: string; quantity?: number; quantityUnknown?: boolean; visitsPerYear?: number; notes?: string; details?: Record<string, string> };

// What one chosen service sends, or null while it is not complete yet (no quantity, no visits). Incomplete lines are left out of the live estimate.
export function lineSelection(service: CatalogService, line: FormLine): ApiLine | null {
  const out: ApiLine = { serviceCode: service.code };
  const details: Record<string, string> = {};
  if (line.area.trim()) details.area = line.area.trim().slice(0, 60);
  if (line.description.trim()) details.description = line.description.trim().slice(0, 2000);
  if (service.manualQuote) {
    const q = parseQuantity(line.quantity);
    if (q) out.quantity = q;
  } else {
    if (service.needsQuantity) {
      if (line.unknown) out.quantityUnknown = true;
      else {
        const q = parseQuantity(line.quantity);
        if (!q) return null;
        out.quantity = q;
      }
    }
    if (service.frequencyRule === "VISITS") {
      if (line.visits === null || !service.visitOptions.includes(line.visits)) return null;
      out.visitsPerYear = line.visits;
    }
  }
  if (line.notes.trim()) out.notes = line.notes.trim().slice(0, 1000);
  if (Object.keys(details).length) out.details = details;
  return out;
}

export type SelectionBranch = { key: string; name: string; emirate: string; lines: ApiLine[] };

// The branches that can already be priced: an emirate chosen and at least one complete service.
export function buildSelections(branches: FormBranch[], catalog: Catalog, fallbackName: (n: number) => string): SelectionBranch[] {
  const byCode = new Map(catalog.services.map((s) => [s.code, s]));
  const out: SelectionBranch[] = [];
  branches.forEach((b, i) => {
    if (!catalog.emirates.some((e) => e.key === b.emirate)) return;
    const lines = b.lines.map((l) => { const s = byCode.get(l.code); return s ? lineSelection(s, l) : null; }).filter((l): l is ApiLine => l !== null);
    if (lines.length) out.push({ key: b.key, name: b.name.trim() || fallbackName(i + 1), emirate: b.emirate, lines });
  });
  return out;
}

// ---------- checks before sending ----------

// UAE numbers only. Accepts +971 50 123 4567, 00971501234567, 971501234567 and 050 123 4567; returns "+971 50 123 4567", or null.
// A mobile is 5X followed by seven digits (50, 52, 54, 55, 56, 58); with landline on, an area code (2, 3, 4, 6, 7, 9) and seven digits also pass.
// What the visitor types after the fixed "+971": digits only, without the leading 0. Also takes a whole number pasted or saved earlier.
export function toNational(input: string): string {
  let d = input.replace(/\D/g, "");
  if (d.startsWith("00971")) d = d.slice(5);
  else if (d.startsWith("971") && d.length >= 11) d = d.slice(3);
  return d.replace(/^0+/, "").slice(0, 9);
}

export function formatUaePhone(input: string, landline: boolean): string | null {
  let d = input.replace(/[\s().-]/g, "");
  if (!/^\+?\d+$/.test(d)) return null;
  d = d.replace(/^\+/, "");
  if (d.startsWith("00971")) d = d.slice(5);
  else if (d.startsWith("971")) d = d.slice(3);
  else if (d.startsWith("0")) d = d.slice(1);
  else return null;
  if (/^5[024568]\d{7}$/.test(d)) return `+971 ${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5)}`;
  if (landline && /^[234679]\d{7}$/.test(d)) return `+971 ${d[0]} ${d.slice(1, 4)} ${d.slice(4)}`;
  return null;
}

// The number to check and send: "+971" plus what was typed. Null when it is not a UAE number.
export const phoneFull = (typed: string, landline: boolean): string | null => {
  const n = toNational(typed);
  return n ? formatUaePhone(`+971${n}`, landline) : null;
};
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const TRN_RE = /^(\d{15})?$/;

export type Problem = { id: string; kind: string };

export function companyProblems(c: FormCompany): Problem[] {
  const p: Problem[] = [];
  if (c.legalName.trim().length < 2) p.push({ id: "company-legalName", kind: "legalName" });
  if (c.companyType.trim() === "") p.push({ id: "company-companyType", kind: "companyType" });
  if (c.contactName.trim().length < 2) p.push({ id: "company-contactName", kind: "contactName" });
  if (!EMAIL_RE.test(c.email.trim())) p.push({ id: "company-email", kind: "email" });
  if (!phoneFull(c.mobile, false)) p.push({ id: "company-mobile", kind: "mobile" });
  if (!TRN_RE.test(c.trn.trim())) p.push({ id: "company-trn", kind: "trn" });
  return p;
}

const isHttpUrl = (v: string) => { try { return ["http:", "https:"].includes(new URL(v).protocol); } catch { return false; } };

export function branchProblems(b: FormBranch, i: number, catalog: Catalog): Problem[] {
  const p: Problem[] = [];
  const id = (f: string) => `branch-${i}-${f}`;
  if (b.name.trim().length < 1) p.push({ id: id("name"), kind: "branchName" });
  if (!catalog.emirates.some((e) => e.key === b.emirate)) p.push({ id: id("emirate"), kind: "emirate" });
  if (b.address.trim().length < 5) p.push({ id: id("address"), kind: "address" });
  if (b.mapUrl.trim() && !isHttpUrl(b.mapUrl.trim())) p.push({ id: id("mapUrl"), kind: "mapUrl" });
  if (b.contactPhone.trim() && !phoneFull(b.contactPhone, true)) p.push({ id: id("contactPhone"), kind: "contactPhone" });
  if (b.inspectionDate && !/^\d{4}-\d{2}-\d{2}$/.test(b.inspectionDate)) p.push({ id: id("inspectionDate"), kind: "inspectionDate" });
  if (b.lines.length === 0) p.push({ id: id("services"), kind: "noServices" });
  const byCode = new Map(catalog.services.map((s) => [s.code, s]));
  for (const l of b.lines) {
    const s = byCode.get(l.code);
    if (s && !s.manualQuote && lineSelection(s, l) === null) p.push({ id: `branch-${i}-line-${l.code}`, kind: "lineIncomplete" });
  }
  return p;
}

export function allProblems(form: FormState, catalog: Catalog): Problem[] {
  return [...companyProblems(form.company), ...form.branches.flatMap((b, i) => branchProblems(b, i, catalog))];
}

// ---------- what is sent ----------

export function submitBranches(form: FormState, catalog: Catalog) {
  const byCode = new Map(catalog.services.map((s) => [s.code, s]));
  return form.branches.map((b) => ({
    key: b.key, name: b.name.trim(), emirate: b.emirate, type: b.type || "Other", address: b.address.trim(),
    ...(b.mapUrl.trim() ? { mapUrl: b.mapUrl.trim() } : {}),
    contactName: b.contactName.trim(), contactPhone: phoneFull(b.contactPhone, true) ?? b.contactPhone.trim(),
    ...(b.inspectionDate ? { preferredInspectionDate: b.inspectionDate } : {}),
    ...(b.notes.trim() ? { notes: b.notes.trim() } : {}),
    lines: b.lines.map((l) => { const s = byCode.get(l.code); return s ? lineSelection(s, l) : null; }).filter((l): l is ApiLine => l !== null),
  }));
}

export const companyBody = (c: FormCompany) => ({
  legalName: c.legalName.trim(), contactName: c.contactName.trim(), jobTitle: c.jobTitle.trim(), email: c.email.trim().toLowerCase(), mobile: phoneFull(c.mobile, false) ?? c.mobile.trim(),
  website: c.website.trim(), trn: c.trn.trim(), companyType: c.companyType,
});

// ---------- saving and resuming ----------

// A saved form holds typed details only. No price, total or token is ever part of it.
export function toPayload(form: FormState) {
  return { v: 1, company: form.company, notes: form.notes, branches: form.branches };
}

const str = (v: unknown, max: number): string => (typeof v === "string" ? v.slice(0, max) : "");

export function fromPayload(payload: unknown, catalog: Catalog): FormState | null {
  if (!payload || typeof payload !== "object") return null;
  const p = payload as Record<string, unknown>;
  const c = (p.company && typeof p.company === "object" ? p.company : {}) as Record<string, unknown>;
  const company: FormCompany = {
    legalName: str(c.legalName, 160), contactName: str(c.contactName, 120), jobTitle: str(c.jobTitle, 100), email: str(c.email, 160), mobile: str(c.mobile, 30),
    website: str(c.website, 200), trn: str(c.trn, 15), companyType: catalog.companyTypes.some((t) => t.value === c.companyType) ? (c.companyType as string) : "",
  };
  const byCode = new Map(catalog.services.map((s) => [s.code, s]));
  const rawBranches = Array.isArray(p.branches) ? p.branches.slice(0, MAX_BRANCHES) : [];
  const branches: FormBranch[] = rawBranches.map((rb): FormBranch => {
    const b = (rb && typeof rb === "object" ? rb : {}) as Record<string, unknown>;
    const lines: FormLine[] = (Array.isArray(b.lines) ? b.lines : []).flatMap((rl: unknown) => {
      const l = (rl && typeof rl === "object" ? rl : {}) as Record<string, unknown>;
      const s = typeof l.code === "string" ? byCode.get(l.code) : undefined;
      if (!s) return [];
      const visits = typeof l.visits === "number" && s.visitOptions.includes(l.visits) ? l.visits : defaultVisits(s);
      return [{ code: s.code, quantity: str(l.quantity, 6).replace(/\D/g, ""), unknown: l.unknown === true, visits, area: str(l.area, 60), description: str(l.description, 2000), notes: str(l.notes, 1000) }];
    });
    const key = typeof b.key === "string" && /^[A-Za-z0-9_-]{1,60}$/.test(b.key) ? b.key : newKey();
    return {
      key, name: str(b.name, 120), type: catalog.branchTypes.some((t) => t.value === b.type) ? (b.type as string) : "", emirate: catalog.emirates.some((e) => e.key === b.emirate) ? (b.emirate as string) : "",
      address: str(b.address, 500), mapUrl: str(b.mapUrl, 500), contactName: str(b.contactName, 120), contactPhone: str(b.contactPhone, 30),
      inspectionDate: /^\d{4}-\d{2}-\d{2}$/.test(str(b.inspectionDate, 10)) ? str(b.inspectionDate, 10) : "", notes: str(b.notes, 2000), lines,
    };
  });
  return { company, notes: str(p.notes, 3000), branches: branches.length ? branches : [newBranch()] };
}

// "?resume=<code>.<secret>" from the e-mailed link.
export function parseResume(value: string | null | undefined): { code: string; secret: string } | null {
  const m = /^([A-Za-z0-9]{8})\.([A-Za-z0-9_-]{20,80})$/.exec((value ?? "").trim());
  return m ? { code: m[1].toUpperCase(), secret: m[2] } : null;
}

// ---------- showing money ----------

export function formatAed(value: string | number | null | undefined, lang: Lang): string {
  if (value === null || value === undefined || value === "") return "—";
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  const s = n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return lang === "ar" ? `${s} د.إ` : `AED ${s}`;
}
export function formatWholeAed(value: string | number, lang: Lang): string {
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  const s = n.toLocaleString("en-US", { maximumFractionDigits: 0 });
  return lang === "ar" ? `${s} د.إ` : `AED ${s}`;
}
