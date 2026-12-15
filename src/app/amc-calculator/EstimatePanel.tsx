"use client";

import { formatAed, formatWholeAed, type Catalog, type Lang } from "@/lib/amcCalc";
import type { Estimate } from "@/lib/amcApi";
import type { Copy } from "./copy";
import s from "./calculator.module.css";

// The estimate exactly as the server calculated it. Nothing here adds, multiplies or rounds a price.
export function EstimatePanel({ estimate, busy, failed, catalog, lang, copy }: { estimate: Estimate | null; busy: boolean; failed: boolean; catalog: Catalog; lang: Lang; copy: Copy }) {
  const names = new Map(catalog.services.map((x) => [x.code, lang === "ar" ? x.nameAr : x.nameEn]));
  const emirates = new Map(catalog.emirates.map((e) => [e.key, lang === "ar" ? e.nameAr : e.nameEn]));
  const range = estimate?.displayMode === "range" && estimate.range;
  const reason = (r: string | null) => (r === "UNKNOWN_QUANTITY" ? copy.unknownLine : r === "NO_PRICE" ? copy.noPriceLine : copy.manualLine);
  return (
    <aside className={s.est} aria-live="polite" aria-label={copy.yourEstimate}>
      <div className={s.estHead}><span>{copy.yourEstimate}</span>{busy && <span style={{ fontSize: 12, fontWeight: 600 }}>{copy.updating}</span>}</div>
      <div className={s.estBody}>
        {failed && <p className={s.err}>{copy.estimateFailed}</p>}
        {!estimate && !failed && <p className={s.empty}>{copy.estimateEmpty}</p>}
        {estimate?.branches.map((b) => (
          <div key={b.key} className={s.estBranch}>
            <div className={s.estBranchName}><span>{b.name} <small className={s.hint}>· {emirates.get(b.emirate) ?? b.emirate}</small></span>{!range && <span>{formatAed(b.total, lang)}</span>}</div>
            {b.lines.map((l) => (
              <div key={l.serviceCode} className={s.estLine}>
                <span>
                  {names.get(l.serviceCode) ?? l.serviceName}
                  {!l.manualQuote && !range && (
                    <small>{l.quantity !== null ? `${l.quantity} × ` : ""}{l.visitsPerYear !== null ? `${l.visitsPerYear} ${copy.visitsShort} × ` : ""}{formatAed(l.unitPrice, lang)}</small>
                  )}
                </span>
                {l.manualQuote ? <span className={s.manual}>{reason(l.manualReason)}</span> : !range && <span className={s.estAmt}>{formatAed(l.lineTotal, lang)}</span>}
              </div>
            ))}
          </div>
        ))}
        {estimate?.inspectionRequired && <p className={s.note}>{copy.inspectionNote}</p>}
        <p className={s.fine}>{copy.disclaimer}</p>
      </div>
      {estimate && (
        <div className={s.totals}>
          {range ? (
            <>
              <div className={s.hint}>{copy.rangeLabel}</div>
              <div className={s.range}>{formatWholeAed(estimate.range!.from, lang)} {copy.rangeTo} {formatWholeAed(estimate.range!.to, lang)}</div>
            </>
          ) : (
            <>
              <div className={s.tRow}><span>{copy.subtotal}</span><strong>{formatAed(estimate.subtotal, lang)}</strong></div>
              <div className={s.tRow}><span>{copy.vat} ({estimate.vatRatePercent}%)</span><span>{formatAed(estimate.vat, lang)}</span></div>
              <div className={`${s.tRow} ${s.tBig}`}><span>{copy.total}</span><span>{formatAed(estimate.total, lang)}</span></div>
            </>
          )}
        </div>
      )}
    </aside>
  );
}
