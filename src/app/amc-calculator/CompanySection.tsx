"use client";

import { toNational, type Catalog, type FormCompany, type Lang, type Problem } from "@/lib/amcCalc";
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

// "+971" is fixed in front; only digits can be typed after it (a pasted "+971 50 123 4567" or "050 123 4567" is cut down to the digits).
export function PhoneInput({ id, value, onChange, placeholder, invalid }: { id: string; value: string; onChange: (digits: string) => void; placeholder: string; invalid: boolean }) {
  return (
    <div className={`${s.phone} ${invalid ? s.invalid : ""}`}>
      <span className={s.prefix} aria-hidden="true">+971</span>
      <input id={id} className={s.phoneInput} type="tel" inputMode="numeric" autoComplete="tel-national" placeholder={placeholder} value={toNational(value)} onChange={(e) => onChange(toNational(e.target.value))} aria-invalid={invalid} aria-describedby={invalid ? `${id}-err` : undefined} />
    </div>
  );
}

export function problemText(copy: Copy, problems: Problem[], id: string): string | undefined {
  const p = problems.find((x) => x.id === id);
  return p ? (copy.p as Record<string, string>)[p.kind] : undefined;
}

export function CompanySection({ company, onChange, catalog, lang, copy, problems, home = false }: { home?: boolean; company: FormCompany; onChange: (c: FormCompany) => void; catalog: Catalog; lang: Lang; copy: Copy; problems: Problem[] }) {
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
  const mobile = (
    <Field id="company-mobile" label={copy.mobile} error={problemText(copy, problems, "company-mobile")}>
      <PhoneInput id="company-mobile" value={company.mobile} onChange={(v) => onChange({ ...company, mobile: v })} placeholder="50 123 4567" invalid={!!problemText(copy, problems, "company-mobile")} />
    </Field>
  );
  if (home) {
    return (
      <div className={s.grid}>
        {f("legalName", copy.legalName, { autoComplete: "name", maxLength: 120 })}
        {f("email", copy.email, { type: "email", autoComplete: "email", inputMode: "email", maxLength: 160 }, true)}
        {mobile}
      </div>
    );
  }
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
      {mobile}
      {f("website", copy.website, { type: "url", autoComplete: "url", maxLength: 200, placeholder: "https://" }, true)}
      {f("trn", copy.trn, { inputMode: "numeric", maxLength: 15 }, true)}
    </div>
  );
}
