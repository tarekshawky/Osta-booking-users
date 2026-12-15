import { API_BASE } from "@/lib/cms";
import type { Catalog, Lang } from "@/lib/amcCalc";

// The calls the AMC calculator makes to the OSTA ERP. Every one sends selections and typed details only; the server prices and decides.

export class AmcApiError extends Error {
  constructor(message: string, public code: string, public status: number, public retryAfter = 0) {
    super(message);
  }
}

async function call<T>(path: string, init: RequestInit = {}): Promise<{ data: T; res: Response }> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/amc${path}`, { ...init, cache: "no-store" });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new AmcApiError("network", "network", 0);
  }
  if (res.headers.get("content-type")?.includes("application/pdf") && res.ok) return { data: undefined as T, res };
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new AmcApiError(json?.error?.message ?? "request failed", json?.error?.code ?? "error", res.status, Number(res.headers.get("retry-after")) || 0);
  return { data: json?.data as T, res };
}

const post = (body: unknown, extra: HeadersInit = {}, signal?: AbortSignal): RequestInit => ({ method: "POST", headers: { "Content-Type": "application/json", ...extra }, body: JSON.stringify(body), signal });
const bearer = (secret: string): HeadersInit => ({ Authorization: `Bearer ${secret}` });

export type EstimateLine = { serviceCode: string; serviceName: string; quantity: number | null; visitsPerYear: number | null; unitPrice: string | null; lineTotal: string | null; manualQuote: boolean; manualReason: string | null };
export type Estimate = {
  pricingVersion: number; vatRatePercent: number; subtotal: string; vat: string; total: string; manualQuoteCount: number; inspectionRequired: boolean;
  displayMode: "exact" | "range"; range: { from: string; to: string } | null;
  branches: { key: string; name: string; emirate: string; total: string; inspectionRequired: boolean; lines: EstimateLine[] }[];
};

export const amcApi = {
  catalog: async (signal?: AbortSignal) => (await call<Catalog>("/catalog", { signal })).data,
  quote: async (branches: unknown, signal?: AbortSignal) => (await call<Estimate>("/quote", post({ branches }, {}, signal))).data,
  sendOtp: async (email: string, lang: Lang) => (await call<{ required: boolean; expiresInMinutes: number; resendAfterSeconds: number }>("/otp/send", post({ email, lang }))).data,
  verifyOtp: async (email: string, code: string) => (await call<{ verificationToken: string; validMinutes: number }>("/otp/verify", post({ email, code }))).data,
  saveDraft: async (b: { code?: string; secret?: string; email: string; lang: Lang; payload: unknown; sendLink?: boolean }) =>
    (await call<{ code: string; secret?: string; expiresAt: string; emailed: boolean }>("/drafts", post(b))).data,
  loadDraft: async (code: string, secret: string) =>
    (await call<{ code: string; lang: Lang; payload: unknown; expiresAt: string; photos: { id: string; name: string; size: number; ref: string | null }[] }>(`/drafts/${encodeURIComponent(code)}`, { headers: bearer(secret) })).data,
  uploadPhoto: async (code: string, secret: string, file: File, ref: string) => {
    const form = new FormData();
    form.append("file", file);
    form.append("ref", ref);
    return (await call<{ id: string; name: string; size: number; ref: string }>(`/drafts/${encodeURIComponent(code)}/photos`, { method: "POST", headers: bearer(secret), body: form })).data;
  },
  deletePhoto: async (code: string, secret: string, id: string) => (await call<{ removed: boolean }>(`/drafts/${encodeURIComponent(code)}/photos/${encodeURIComponent(id)}`, { method: "DELETE", headers: bearer(secret) })).data,
  submit: async (body: unknown) => (await call<{ ref: string; estimate: Estimate; duplicate: boolean; pdfUrl: string }>("/submit", post(body))).data,
  previewPdf: async (body: unknown): Promise<Blob> => {
    const { res } = await call<void>("/pdf/preview", post(body));
    return res.blob();
  },
  // The same estimate as a web page, when the server cannot draw the PDF: the browser prints it (Save as PDF).
  previewHtml: async (body: unknown) => (await call<{ html: string; filename: string }>("/pdf/preview?format=html", post(body))).data,
};
