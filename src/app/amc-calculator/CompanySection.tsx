"use client";

import { formatUaePhone, type Catalog, type FormCompany, type Lang, type Problem } from "@/lib/amcCalc";
import type { Copy } from "./copy";
import s from "./calculator.module.css";

export function Field({ id, label, error, children, full }: { id: string; label: string; error?: string; children: React.ReactNode; full?: boolean }) {
  return (
    <div className={`${s.field} ${full ? s.full : ""}`}>
      <label className={s.label} htmlFor={id}>{label}</label>
      {children}
      {error && <span className={s.err} id={`${id}-err`} role="alert">{error}</span>}
    </div>
  );
}

export function problemText(copy: Copy, problems: Problem[], id: string): string | undefined {
  const p = problems.find((x) => x.id === id);
  return p ? (copy.p as Record<string, string>)[p.kind] : undefined;
}

export function CompanySection({ company, onChange, catalog, lang, copy, problems }: { company: FormCompany; onChange: (c: FormCompany) => void; catalog: Catalog; lang: Lang; copy: Copy; problems: Problem[] }) {
  const set = (k: keyof FormCompany) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => onChange({ ...company, [k]: e.target.value });
  const f = (k: keyof FormCompany, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}, ltr = false) => {
    const id = `company-${k}`;
    const error = problemText(copy, problems, id);
    return (
      <Field id={id} label={label} error={error}>
        <input id={id} className={`${s.input} ${error ? s.invalid : ""} ${ltr ? s.ltr : ""}`} value={company[k]} onChange={set(k)} aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} {...extra} />
      </Field>
    );
  };
  const typeErr = problemText(copy, problems, "company-companyType");
  return (
    <div className={s.grid}>
      {f("legalName", copy.legalName, { autoComplete: "organization", maxLength: 160 })}
      <Field id="company-companyType" label={copy.companyType} error={typeErr}>
        <select id="company-companyType" className={`${s.select} ${typeErr ? s.invalid : ""}`} value={company.companyType} onChange={set("companyType")} aria-invalid={!!typeErr}>
          <option value="">{copy.choose}</option>
          {catalog.companyTypes.map((t) => <option key={t.value} value={t.value}>{lang === "ar" ? t.ar : t.value}</option>)}
        </select>
      </Field>
      {f("contactName", copy.contactName, { autoComplete: "name", maxLength: 120 })}
      {f("jobTitle", copy.jobTitle, { autoComplete: "organization-title", maxLength: 100 })}
      {f("email", copy.email, { type: "email", autoComplete: "email", inputMode: "email", maxLength: 160 }, true)}
      {f("mobile", copy.mobile, { type: "tel", autoComplete: "tel", inputMode: "tel", maxLength: 30, placeholder: "+971 50 123 4567", onBlur: () => onChange({ ...company, mobile: formatUaePhone(company.mobile, false) ?? company.mobile }) }, true)}
      {f("website", copy.website, { type: "url", autoComplete: "url", maxLength: 200, placeholder: "https://" }, true)}
      {f("trn", copy.trn, { inputMode: "numeric", maxLength: 15 }, true)}
    </div>
  );
}
