"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MarketingNav } from "@/components/MarketingNav";
import { MarketingFooter } from "@/components/MarketingFooter";
import Link from "@/components/LocaleLink";
import { useLanguage } from "@/lib/language-context";
import { ERP_ORIGIN } from "@/lib/api";
import { amcApi, AmcApiError, type Estimate } from "@/lib/amcApi";
import {
  allProblems, asHome, buildSelections, companyBody, companyProblems, formatAed, formatWholeAed, fromPayload, initialForm, MAX_BRANCHES, newBranch, newIdempotencyKey, newKey,
  parseResume, submitBranches, toPayload, withServices, EMAIL_RE, type Catalog, type CatalogService, type FormBranch, type FormState, type Problem,
} from "@/lib/amcCalc";
import { COPY, fill, homeCopy } from "./copy";
import { CompanySection } from "./CompanySection";
import { BranchCard, type PhotoItem } from "./BranchSection";
import { EstimatePanel } from "./EstimatePanel";
import { IncludedModal } from "./IncludedModal";
import { EmailVerify, apiMessage } from "./EmailVerify";
import s from "./calculator.module.css";

const MAX_PHOTO_BYTES = 6 * 1024 * 1024;
type Draft = { code: string; secret: string };
type Done = { ref: string; pdfUrl: string; email: string };

// The calculator itself, without the page around it: /amc-calculator shows it under its own heading, and each contract page embeds it with
// that contract's services already ticked. "home" is the short form for a house or flat.
export function AmcCalculatorBody({ preselect = [], home = false }: { preselect?: string[]; home?: boolean }) {
  const { lang } = useLanguage();
  const copy = home ? homeCopy(lang) : COPY[lang];
  const STORE = home ? "osta_amc_draft_home" : "osta_amc_draft";
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [typed, setForm] = useState<FormState>(initialForm);
  const form = useMemo(() => (home ? asHome(typed) : typed), [typed, home]);
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const [estBusy, setEstBusy] = useState(false);
  const [estFailed, setEstFailed] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [consent, setConsent] = useState(false);
  const [token, setToken] = useState<{ email: string; value: string } | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [stored, setStored] = useState<Draft | null>(null);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [uploading, setUploading] = useState<string>("");
  const [photoErr, setPhotoErr] = useState<Record<string, string>>({});
  const [modal, setModal] = useState<CatalogService | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitErr, setSubmitErr] = useState("");
  const [done, setDone] = useState<Done | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [saveBusy, setSaveBusy] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [notice, setNotice] = useState("");
  const idemKey = useRef(newIdempotencyKey());
  const lastSaved = useRef("");
  const topRef = useRef<HTMLDivElement>(null);

  // ---- catalog, then a saved form from the e-mailed link or from this device ----
  const loadCatalog = useCallback(async () => {
    setLoadError(false);
    try {
      const c = await amcApi.catalog();
      setCatalog(c);
      if (preselect.length) setForm((f) => (f.branches[0].lines.length ? f : { ...f, branches: [withServices(f.branches[0], c, preselect), ...f.branches.slice(1)] }));
      const url = new URL(window.location.href);
      const resume = parseResume(url.searchParams.get("resume"));
      let saved: Draft | null = null;
      try { const raw = JSON.parse(window.localStorage.getItem(STORE) ?? "null"); if (raw && typeof raw.code === "string" && typeof raw.secret === "string") saved = { code: raw.code, secret: raw.secret }; } catch { /* none */ }
      if (resume) {
        url.searchParams.delete("resume");
        window.history.replaceState(null, "", url.pathname + url.search + url.hash); // the secret must not stay in the address bar or history
        await restore(resume, c);
      } else if (saved) setStored(saved);
    } catch { setLoadError(true); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { void loadCatalog(); }, [loadCatalog]);

  async function restore(d: Draft, c: Catalog) {
    try {
      const r = await amcApi.loadDraft(d.code, d.secret);
      const f = fromPayload(r.payload, c);
      if (!f) throw new Error("bad");
      setForm(f); setDraft(d); setStored(null);
      setPhotos(r.photos.filter((p) => p.ref).map((p) => ({ id: p.id, name: p.name, ref: p.ref as string })));
      lastSaved.current = JSON.stringify(toPayload(f));
      window.localStorage.setItem(STORE, JSON.stringify(d));
      setNotice(copy.resumed);
    } catch {
      window.localStorage.removeItem(STORE); setStored(null); setNotice(copy.resumeFailed);
    }
  }

  // ---- live estimate (server-priced) ----
  const selections = useMemo(() => (catalog ? buildSelections(form.branches, catalog, (n) => `${copy.branch} ${n}`) : []), [form.branches, catalog, copy.branch]);
  const selKey = JSON.stringify(selections);
  useEffect(() => {
    if (!catalog) return;
    if (!selections.length) { setEstimate(null); setEstFailed(false); return; }
    const ctrl = new AbortController();
    setEstBusy(true);
    const t = setTimeout(async () => {
      try { setEstimate(await amcApi.quote(selections, ctrl.signal)); setEstFailed(false); }
      catch (e) { if (!(e instanceof DOMException)) setEstFailed(true); }
      if (!ctrl.signal.aborted) setEstBusy(false);
    }, 600);
    return () => { clearTimeout(t); ctrl.abort(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selKey, catalog]);

  // ---- autosave once a saved form exists ----
  useEffect(() => {
    if (!draft || done) return;
    const payload = toPayload(form);
    const json = JSON.stringify(payload);
    if (json === lastSaved.current) return;
    const t = setTimeout(() => {
      amcApi.saveDraft({ ...draft, email: form.company.email.trim().toLowerCase(), lang, payload }).then(() => { lastSaved.current = json; }).catch(() => { /* retried on the next change */ });
    }, 2500);
    return () => clearTimeout(t);
  }, [form, draft, lang, done]);

  const problems: Problem[] = useMemo(() => (attempted && catalog ? allProblems(form, catalog) : []), [attempted, form, catalog]);
  const verified = !!token && token.email === form.company.email.trim().toLowerCase();
  const emailOk = EMAIL_RE.test(form.company.email.trim());
  const needOtp = !!catalog?.settings.otpEmailRequired;
  const policyHref = catalog?.privacyPolicy.published ? `/policies/${catalog.privacyPolicy.slug}` : null;

  const setBranch = (i: number, b: FormBranch) => setForm((f) => ({ ...f, branches: f.branches.map((x, j) => (j === i ? b : x)) }));
  const ensureDraft = async (): Promise<Draft> => {
    if (draft) return draft;
    const r = await amcApi.saveDraft({ email: form.company.email.trim().toLowerCase(), lang, payload: toPayload(form) });
    const d = { code: r.code, secret: r.secret as string };
    setDraft(d); lastSaved.current = JSON.stringify(toPayload(form));
    window.localStorage.setItem(STORE, JSON.stringify(d));
    return d;
  };

  const addPhotos = async (b: FormBranch, files: File[]) => {
    setPhotoErr((e) => ({ ...e, [b.key]: "" }));
    setUploading(b.key);
    try {
      const d = await ensureDraft();
      for (const file of files) {
        if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { setPhotoErr((e) => ({ ...e, [b.key]: copy.errors.invalid_file })); continue; }
        if (file.size > MAX_PHOTO_BYTES) { setPhotoErr((e) => ({ ...e, [b.key]: `${file.name}: max 6 MB` })); continue; }
        try {
          const r = await amcApi.uploadPhoto(d.code, d.secret, file, b.key);
          setPhotos((p) => [...p, { id: r.id, name: r.name, ref: b.key, preview: URL.createObjectURL(file) }]);
        } catch (e) { setPhotoErr((x) => ({ ...x, [b.key]: apiMessage(copy, e) })); break; }
      }
    } catch (e) { setPhotoErr((x) => ({ ...x, [b.key]: apiMessage(copy, e) })); }
    setUploading("");
  };
  const removePhoto = async (id: string) => {
    setPhotos((p) => p.filter((x) => x.id !== id));
    if (draft) await amcApi.deletePhoto(draft.code, draft.secret, id).catch(() => undefined);
  };
  const removeBranch = (i: number) => {
    const key = form.branches[i].key;
    photos.filter((p) => p.ref === key).forEach((p) => void removePhoto(p.id));
    setForm((f) => ({ ...f, branches: f.branches.filter((_, j) => j !== i) }));
  };

  const focusFirst = (list: Problem[]) => {
    const el = document.getElementById(list[0]?.id ?? "");
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
    (el as HTMLElement | null)?.focus?.({ preventScroll: true });
  };

  const saveLater = async () => {
    const cp = companyProblems(form.company).filter((p) => p.kind === "email");
    if (cp.length) { setAttempted(true); focusFirst(cp); return; }
    setSaveBusy(true); setSaveMsg("");
    try {
      const email = form.company.email.trim().toLowerCase();
      const payload = toPayload(form);
      if (draft) {
        await amcApi.saveDraft({ ...draft, email, lang, payload, sendLink: true });
      } else {
        const r = await amcApi.saveDraft({ email, lang, payload, sendLink: true });
        const d = { code: r.code, secret: r.secret as string };
        setDraft(d); window.localStorage.setItem(STORE, JSON.stringify(d));
      }
      lastSaved.current = JSON.stringify(payload);
      setSaveMsg(copy.saved);
    } catch (e) { setSaveMsg(apiMessage(copy, e)); }
    setSaveBusy(false);
  };

  const previewBody = () => {
    if (!catalog) return null;
    const infoByKey = new Map(form.branches.map((b) => [b.key, b]));
    const branches = selections.map((sel) => ({ ...sel, type: infoByKey.get(sel.key)?.type ?? "", address: infoByKey.get(sel.key)?.address ?? "" }));
    return branches.length ? { lang, company: companyBody(form.company), branches } : null;
  };
  const printHtml = (html: string) => {
    const frame = document.createElement("iframe");
    frame.setAttribute("aria-hidden", "true");
    frame.style.cssText = "position:fixed;inset-inline-start:-9999px;top:0;width:794px;height:1123px;border:0";
    frame.onload = () => { const w = frame.contentWindow; if (w) { w.focus(); w.print(); } setTimeout(() => frame.remove(), 60_000); };
    frame.srcdoc = html;
    document.body.appendChild(frame);
  };

  const downloadPreview = async () => {
    const body = previewBody();
    if (!body) return;
    setPdfBusy(true); setSubmitErr("");
    try {
      try {
        const blob = await amcApi.previewPdf(body);
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a"); a.href = url; a.download = "OSTA-AMC-preliminary-estimate.pdf"; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
      } catch (e) {
        // The server could not draw the PDF: print the same estimate from here, so the visitor can save it as a PDF.
        if (!(e instanceof AmcApiError) || e.code !== "server_error") throw e;
        printHtml((await amcApi.previewHtml(body)).html);
      }
    } catch (e) { setSubmitErr(apiMessage(copy, e)); }
    setPdfBusy(false);
  };

  const submit = async () => {
    if (!catalog) return;
    setAttempted(true); setSubmitErr("");
    const list = allProblems(form, catalog);
    if (needOtp && !verified) list.push({ id: "amc-verify", kind: "notVerified" });
    if (!consent) list.push({ id: "amc-consent", kind: "consent" });
    if (list.length) { setSubmitErr(copy.fixThese); focusFirst(list); return; }
    setSubmitting(true);
    try {
      const r = await amcApi.submit({
        lang, idempotencyKey: idemKey.current, consent: true, verificationToken: verified ? token!.value : "", company: companyBody(form.company), notes: form.notes.trim(),
        ...(draft ? { draft: { code: draft.code, token: draft.secret } } : {}), branches: submitBranches(form, catalog),
      });
      window.localStorage.removeItem(STORE);
      setDone({ ref: r.ref, pdfUrl: r.pdfUrl, email: form.company.email.trim() });
      topRef.current?.scrollIntoView({ behavior: "smooth" });
    } catch (e) {
      if (e instanceof AmcApiError && e.code === "not_verified") setToken(null);
      setSubmitErr(e instanceof AmcApiError && e.status === 400 ? copy.fixThese : apiMessage(copy, e));
    }
    setSubmitting(false);
  };

  const reset = () => { const blank = initialForm(); setForm(catalog ? { ...blank, branches: [withServices(blank.branches[0], catalog, preselect)] } : blank); setEstimate(null); setPhotos([]); setDraft(null); setToken(null); setConsent(false); setAttempted(false); setDone(null); idemKey.current = newIdempotencyKey(); lastSaved.current = ""; };
  const range = estimate?.displayMode === "range" && estimate.range;
  const consentErr = attempted && !consent;

  return (
    <>
        <div className={s.shell} ref={topRef}>
          <div>
            {loadError && <div className={s.card}><p className={s.alert}>{copy.loadFailed}</p><button type="button" className={`${s.btn} ${s.navy}`} onClick={() => void loadCatalog()}>{copy.retry}</button></div>}
            {!catalog && !loadError && <div className={s.skeleton} role="status" aria-label={copy.loading} />}

            {catalog && done && (
              <div className={`${s.card} ${s.done}`}>
                <div className={s.tick} aria-hidden>✓</div>
                <h2 style={{ margin: 0 }}>{copy.doneTitle}</h2>
                <p>{copy.doneText}</p>
                <div className={s.ref} dir="ltr">{done.ref}</div>
                <p>{fill(copy.doneEmail, { email: done.email })}</p>
                <p><a className={`${s.btn} ${s.primary}`} href={`${ERP_ORIGIN}${done.pdfUrl}`} target="_blank" rel="noopener noreferrer">{copy.doneDownload}</a></p>
                <h3>{copy.doneNext}</h3>
                <ol className={s.steps}>{copy.doneSteps.map((t) => <li key={t}>{t}</li>)}</ol>
                <button type="button" className={`${s.btn} ${s.ghost}`} onClick={reset}>{copy.doneNew}</button>
              </div>
            )}

            {catalog && !done && (
              <>
                {notice && <div className={s.okBox} role="status">{notice}</div>}
                {stored && (
                  <div className={s.banner}>
                    <div><strong>{copy.resumeTitle}</strong><div className={s.hint}>{copy.resumeText}</div></div>
                    <div className={s.row}>
                      <button type="button" className={`${s.btn} ${s.primary}`} onClick={() => void restore(stored, catalog)}>{copy.resumeBtn}</button>
                      <button type="button" className={`${s.btn} ${s.ghost}`} onClick={() => { window.localStorage.removeItem(STORE); setStored(null); }}>{copy.startOver}</button>
                    </div>
                  </div>
                )}

                <section className={s.card}>
                  <h2 className={s.step}><span className={s.stepNo}>1</span>{copy.stepCompany}</h2>
                  <CompanySection home={home} company={form.company} onChange={(company) => setForm((f) => ({ ...f, company }))} catalog={catalog} lang={lang} copy={copy} problems={problems} />
                </section>

                <section className={s.card}>
                  <h2 className={s.step}><span className={s.stepNo}>2</span>{copy.stepBranches}</h2>
                  {form.branches.map((b, i) => (
                    <BranchCard key={b.key} home={home} branch={b} index={i} count={form.branches.length} catalog={catalog} lang={lang} copy={copy} problems={problems}
                      photos={photos.filter((p) => p.ref === b.key)} uploading={uploading === b.key} photoError={photoErr[b.key] ?? ""}
                      onChange={(nb) => setBranch(i, nb)} onRemove={() => removeBranch(i)}
                      onDuplicate={() => form.branches.length < MAX_BRANCHES && setForm((f) => ({ ...f, branches: [...f.branches.slice(0, i + 1), { ...b, key: newKey(), name: b.name ? `${b.name} (2)` : "" }, ...f.branches.slice(i + 1)] }))}
                      onShowIncluded={setModal} onAddPhotos={(files) => void addPhotos(b, files)} onRemovePhoto={(id) => void removePhoto(id)} />
                  ))}
                  {form.branches.length < MAX_BRANCHES
                    ? <button type="button" className={`${s.btn} ${s.ghost}`} style={{ marginTop: 16 }} onClick={() => setForm((f) => ({ ...f, branches: [...f.branches, withServices(newBranch(), catalog, preselect)] }))}>+ {copy.addBranch}</button>
                    : <p className={s.hint}>{copy.maxBranches}</p>}
                </section>

                <section className={s.card}>
                  <h2 className={s.step}><span className={s.stepNo}>3</span>{copy.stepSend}</h2>
                  <div className={s.field}>
                    <label className={s.label} htmlFor="amc-notes">{copy.notes}</label>
                    <textarea id="amc-notes" className={s.textarea} maxLength={3000} value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />
                  </div>
                  {needOtp && <div id="amc-verify" tabIndex={-1}><EmailVerify key={form.company.email.trim().toLowerCase()} email={form.company.email} validEmail={emailOk} lang={lang} copy={copy} ttl={catalog.settings.otpTtlMinutes} verified={verified} onVerified={(value) => setToken({ email: form.company.email.trim().toLowerCase(), value })} />{attempted && !verified && <p className={s.err}>{copy.p.notVerified}</p>}</div>}
                  {token && !verified && <p className={s.hint}>{copy.changeEmailNote}</p>}
                  <label className={s.consent} id="amc-consent">
                    <input type="checkbox" className={s.check} checked={consent} onChange={(e) => setConsent(e.target.checked)} aria-invalid={consentErr} />
                    <span>{copy.consent} {policyHref ? <Link href={policyHref} target="_blank" rel="noopener noreferrer">{copy.privacyPolicy}</Link> : copy.privacyPolicy}.{consentErr && <span className={s.err}> {copy.consentRequired}</span>}</span>
                  </label>
                  {submitErr && <div className={s.alert} role="alert">{submitErr}</div>}
                  <div className={s.row}>
                    <button type="button" className={`${s.btn} ${s.primary}`} disabled={submitting} onClick={() => void submit()}>{submitting ? copy.submitting : copy.submit}</button>
                    <button type="button" className={`${s.btn} ${s.ghost}`} disabled={pdfBusy || !selections.length} onClick={() => void downloadPreview()}>{pdfBusy ? copy.preparing : copy.downloadPdf}</button>
                  </div>
                  {!selections.length && <p className={s.hint}>{copy.needBranch}</p>}

                  {/* The e-mailed link opens the company calculator, so a home form is only kept on this device. */}
                  {!home && <>
                  <h3 className={s.sub} style={{ marginTop: 26 }}>{copy.saveLater}</h3>
                  <p className={s.hint} style={{ marginBlock: "0 8px" }}>{fill(copy.saveText, { d: catalog.settings.draftExpiryDays })}</p>
                  <button type="button" className={`${s.btn} ${s.navy}`} disabled={saveBusy} onClick={() => void saveLater()}>{saveBusy ? copy.saving : copy.saveSend}</button>
                  {saveMsg && <p className={s.hint} role="status">{saveMsg}</p>}
                  </>}
                </section>
              </>
            )}
          </div>

          {catalog && !done && (
            <div className={s.side} id="amc-estimate">
              <EstimatePanel estimate={estimate} busy={estBusy} failed={estFailed} catalog={catalog} lang={lang} copy={copy} />
            </div>
          )}
        </div>

        {catalog && !done && estimate && (
          <div className={s.sticky}>
            <span>{copy.stickyTotal}: <strong>{range ? `${formatWholeAed(estimate.range!.from, lang)} – ${formatWholeAed(estimate.range!.to, lang)}` : formatAed(estimate.subtotal, lang)}</strong></span>
            <button type="button" className={`${s.btn} ${s.primary}`} style={{ minBlockSize: 38 }} onClick={() => document.getElementById("amc-estimate")?.scrollIntoView({ behavior: "smooth" })}>{copy.jump}</button>
          </div>
        )}
        {modal && <IncludedModal service={modal} lang={lang} copy={copy} onClose={() => setModal(null)} />}
    </>
  );
}

export function AmcCalculator() {
  const { lang } = useLanguage();
  const copy = COPY[lang];
  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav />
      <main className={s.page} dir={copy.dir as "ltr" | "rtl"}>
        <header className={s.hero}>
          <div className={s.heroInner}>
            <h1>{copy.heroTitle}</h1>
            <p>{copy.heroText}</p>
            <ul className={s.points}>{copy.heroPoints.map((t) => <li key={t}>{t}</li>)}</ul>
          </div>
        </header>
        <AmcCalculatorBody />
      </main>
      <MarketingFooter />
    </div>
  );
}
