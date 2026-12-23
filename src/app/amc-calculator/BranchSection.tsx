/* eslint-disable @next/next/no-img-element */
"use client";

import { useRef } from "react";
import { newLine, type Catalog, type CatalogService, type FormBranch, type FormLine, type Lang, type Problem } from "@/lib/amcCalc";
import { fill, type Copy } from "./copy";
import { Field, PhoneInput, problemText } from "./CompanySection";
import s from "./calculator.module.css";

export type PhotoItem = { id: string; name: string; ref: string; preview?: string };

type Props = {
  branch: FormBranch; index: number; count: number; catalog: Catalog; lang: Lang; copy: Copy; problems: Problem[];
  photos: PhotoItem[]; uploading: boolean; photoError: string;
  home?: boolean;
  onChange: (b: FormBranch) => void; onRemove: () => void; onDuplicate: () => void; onShowIncluded: (s: CatalogService) => void;
  onAddPhotos: (files: File[]) => void; onRemovePhoto: (id: string) => void;
};

export function BranchCard(p: Props) {
  const { branch: b, index: i, catalog, lang, copy, problems } = p;
  const set = (k: keyof FormBranch) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => p.onChange({ ...b, [k]: e.target.value });
  const fileRef = useRef<HTMLInputElement>(null);
  const id = (f: string) => `branch-${i}-${f}`;
  const text = (k: "name" | "address" | "mapUrl" | "contactName", label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}, ltr = false, full = false) => {
    const err = problemText(copy, problems, id(k));
    return (
      <Field id={id(k)} label={label} error={err} full={full}>
        <input id={id(k)} className={`${s.input} ${err ? s.invalid : ""} ${ltr ? s.ltr : ""}`} value={b[k]} onChange={set(k)} aria-invalid={!!err} aria-describedby={err ? `${id(k)}-err` : undefined} {...extra} />
      </Field>
    );
  };
  const emirateErr = problemText(copy, problems, id("emirate"));
  const dateErr = problemText(copy, problems, id("inspectionDate"));
  const servicesErr = problemText(copy, problems, id("services"));

  const toggle = (svc: CatalogService, on: boolean) => p.onChange({ ...b, lines: on ? [...b.lines, newLine(svc)] : b.lines.filter((l) => l.code !== svc.code) });
  const setLine = (code: string, patch: Partial<FormLine>) => p.onChange({ ...b, lines: b.lines.map((l) => (l.code === code ? { ...l, ...patch } : l)) });

  return (
    <section className={s.branch} aria-label={`${copy.branch} ${i + 1}`}>
      <div className={s.branchHead}>
        <span className={s.branchTitle}>{copy.branch} {i + 1}{b.name.trim() ? ` · ${b.name.trim()}` : ""}</span>
        <span className={s.branchActions}>
          <button type="button" className={`${s.btn} ${s.ghost}`} style={{ minBlockSize: 38, padding: "0 14px" }} onClick={p.onDuplicate}>{copy.duplicateBranch}</button>
          {p.count > 1 && <button type="button" className={`${s.btn} ${s.danger}`} onClick={p.onRemove}>{copy.removeBranch}</button>}
        </span>
      </div>

      <div className={s.grid}>
        {p.home ? (
          <Field id={id("name")} label={copy.branchName} error={problemText(copy, problems, id("name"))}>
            <select id={id("name")} className={s.select} value={b.name} onChange={set("name")}>
              <option value="">{copy.choose}</option>
              {[["Studio", "استوديو"], ["Apartment", "شقة"], ["Villa", "فيلا"]].map(([en, ar]) => <option key={en} value={en}>{lang === "ar" ? ar : en}</option>)}
            </select>
          </Field>
        ) : text("name", copy.branchName, { maxLength: 120 })}
        {!p.home && <Field id={id("type")} label={copy.branchType}>
          <select id={id("type")} className={s.select} value={b.type} onChange={set("type")}>
            <option value="">{copy.choose}</option>
            {catalog.branchTypes.map((t) => <option key={t.value} value={t.value}>{lang === "ar" ? t.ar : t.value}</option>)}
          </select>
        </Field>}
        <Field id={id("emirate")} label={copy.emirate} error={emirateErr}>
          <select id={id("emirate")} className={`${s.select} ${emirateErr ? s.invalid : ""}`} value={b.emirate} onChange={set("emirate")} aria-invalid={!!emirateErr}>
            <option value="">{copy.choose}</option>
            {catalog.emirates.map((e) => <option key={e.key} value={e.key}>{lang === "ar" ? e.nameAr : e.nameEn}</option>)}
          </select>
        </Field>
        {text("mapUrl", copy.mapUrl, { type: "url", maxLength: 500, placeholder: "https://maps.google.com/…" }, true)}
        {text("address", copy.address, { maxLength: 500, autoComplete: "street-address" }, false, true)}
        {!p.home && <>
        {text("contactName", copy.siteContact, { maxLength: 120 })}
        <Field id={id("contactPhone")} label={copy.sitePhone} error={problemText(copy, problems, id("contactPhone"))}>
          <PhoneInput id={id("contactPhone")} value={b.contactPhone} onChange={(v) => p.onChange({ ...b, contactPhone: v })} placeholder="4 123 4567" invalid={!!problemText(copy, problems, id("contactPhone"))} />
        </Field>
        </>}
        <Field id={id("inspectionDate")} label={copy.inspectionDate} error={dateErr}>
          <input id={id("inspectionDate")} type="date" className={`${s.input} ${dateErr ? s.invalid : ""} ${s.ltr}`} value={b.inspectionDate} onChange={set("inspectionDate")} min={new Date().toISOString().slice(0, 10)} />
        </Field>
      </div>

      <h3 className={s.sub} id={id("services")}>{copy.services}</h3>
      <p className={s.hint} style={{ marginBlock: "0 10px" }}>{copy.servicesHelp}</p>
      {servicesErr && <p className={s.err} role="alert">{servicesErr}</p>}
      {catalog.services.map((svc) => {
        const line = b.lines.find((l) => l.code === svc.code);
        const name = lang === "ar" ? svc.nameAr : svc.nameEn;
        const qLabel = (lang === "ar" ? svc.quantityLabelAr : svc.quantityLabelEn) || copy.quantity;
        const lid = `branch-${i}-line-${svc.code}`;
        const lineErr = problemText(copy, problems, lid);
        const checkId = `${b.key}-${svc.code}`;
        return (
          <div key={svc.code} id={lid} className={`${s.svc} ${line ? s.svcOn : ""}`}>
            <div className={s.svcHead}>
              <input id={checkId} type="checkbox" className={s.check} checked={!!line} onChange={(e) => toggle(svc, e.target.checked)} />
              <label htmlFor={checkId} className={s.svcName}>{name}</label>
              <button type="button" className={s.linkBtn} onClick={() => p.onShowIncluded(svc)}>{copy.whatsIncluded}</button>
            </div>
            {line && (
              <div className={s.svcBody}>
                {svc.manualQuote ? (
                  <>
                    <Field id={`${lid}-area`} label={copy.area}><input id={`${lid}-area`} className={s.input} value={line.area} maxLength={60} onChange={(e) => setLine(svc.code, { area: e.target.value })} /></Field>
                    <Field id={`${lid}-desc`} label={copy.describe} full><textarea id={`${lid}-desc`} className={s.textarea} value={line.description} maxLength={2000} onChange={(e) => setLine(svc.code, { description: e.target.value })} /></Field>
                    <p className={`${s.hint} ${s.full}`}>{copy.manualLine}</p>
                  </>
                ) : (
                  <>
                    {svc.needsQuantity && (
                      <Field id={`${lid}-qty`} label={qLabel}>
                        <input id={`${lid}-qty`} className={`${s.input} ${s.ltr}`} inputMode="numeric" maxLength={6} value={line.unknown ? "" : line.quantity} disabled={line.unknown} onChange={(e) => setLine(svc.code, { quantity: e.target.value.replace(/\D/g, "") })} />
                      </Field>
                    )}
                    {svc.frequencyRule === "VISITS" && (
                      <Field id={`${lid}-visits`} label={copy.visits}>
                        <select id={`${lid}-visits`} className={s.select} value={line.visits ?? ""} onChange={(e) => setLine(svc.code, { visits: Number(e.target.value) })}>
                          {svc.visitOptions.map((n) => <option key={n} value={n}>{n}</option>)}
                        </select>
                      </Field>
                    )}
                    {svc.frequencyRule === "ANNUAL_ONCE" && <p className={s.hint}>{copy.visitsFixed}</p>}
                    {svc.pricingUnit === "HOURLY_VISIT" && <p className={s.hint}>{fill(copy.handymanHours, { h: catalog.settings.handymanIncludedHours })}</p>}
                    {svc.needsQuantity && (
                      <label className={`${s.checkRow} ${s.full}`}>
                        <input type="checkbox" className={s.check} checked={line.unknown} onChange={(e) => setLine(svc.code, { unknown: e.target.checked })} />
                        <span>{copy.dontKnow}</span>
                      </label>
                    )}
                    <Field id={`${lid}-notes`} label={copy.lineNotes} full><input id={`${lid}-notes`} className={s.input} value={line.notes} maxLength={1000} onChange={(e) => setLine(svc.code, { notes: e.target.value })} /></Field>
                  </>
                )}
              </div>
            )}
            {lineErr && <div className={s.svcErr}><span className={s.err} role="alert">{lineErr}</span></div>}
          </div>
        );
      })}

      <div className={s.grid} style={{ marginTop: 14 }}>
        <Field id={id("notes")} label={copy.branchNotes} full><textarea id={id("notes")} className={s.textarea} value={b.notes} maxLength={2000} onChange={set("notes")} /></Field>
      </div>

      <h3 className={s.sub}>{copy.photos}</h3>
      <p className={s.hint} style={{ marginBlock: "0 8px" }}>{copy.photosHelp}</p>
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => { const files = Array.from(e.target.files ?? []); e.target.value = ""; if (files.length) p.onAddPhotos(files); }} />
      <button type="button" className={`${s.btn} ${s.ghost}`} onClick={() => fileRef.current?.click()} disabled={p.uploading}>{p.uploading ? copy.uploading : copy.addPhotos}</button>
      {p.photoError && <p className={s.err} role="alert">{p.photoError}</p>}
      {p.photos.length > 0 && (
        <div className={s.photoRow}>
          {p.photos.map((ph) => (
            <div key={ph.id} className={s.thumb} title={ph.name}>
              {ph.preview ? <img src={ph.preview} alt={ph.name} /> : <span>{ph.name}</span>}
              <button type="button" className={s.thumbX} onClick={() => p.onRemovePhoto(ph.id)} aria-label={`${copy.removePhoto}: ${ph.name}`}>×</button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
