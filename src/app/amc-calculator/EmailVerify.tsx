"use client";

import { useEffect, useState } from "react";
import { amcApi, AmcApiError } from "@/lib/amcApi";
import type { Lang } from "@/lib/amcCalc";
import { fill, type Copy } from "./copy";
import s from "./calculator.module.css";

export function apiMessage(copy: Copy, e: unknown): string {
  if (e instanceof AmcApiError) {
    const map: Record<string, string> = { wrong_code: copy.errors.invalid_code, code_expired: copy.errors.invalid_code, too_many_attempts: copy.errors.locked, too_soon: copy.errors.too_soon, rate_limited: copy.errors.rate_limited, network: copy.errors.network };
    return map[e.code] ?? (copy.errors as Record<string, string>)[e.code] ?? copy.errors.generic;
  }
  return copy.errors.generic;
}

// Sends a 6-digit code to the e-mail and trades the right code for a token that the submit call needs.
export function EmailVerify({ email, validEmail, lang, copy, ttl, verified, onVerified }: { email: string; validEmail: boolean; lang: Lang; copy: Copy; ttl: number; verified: boolean; onVerified: (token: string) => void }) {
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [wait, setWait] = useState(0);
  useEffect(() => { if (wait <= 0) return; const t = setTimeout(() => setWait((w) => w - 1), 1000); return () => clearTimeout(t); }, [wait]);

  if (verified) return <div className={s.okBox}>✓ {copy.verified}: {email}</div>;
  const send = async () => {
    setBusy(true); setMsg("");
    try { const r = await amcApi.sendOtp(email.trim().toLowerCase(), lang); setSent(true); setWait(r.resendAfterSeconds || 60); setMsg(fill(copy.codeSent, { m: r.expiresInMinutes || ttl })); }
    catch (e) { if (e instanceof AmcApiError && e.retryAfter) setWait(e.retryAfter); setMsg(apiMessage(copy, e)); }
    setBusy(false);
  };
  const verify = async () => {
    setBusy(true); setMsg("");
    try { const r = await amcApi.verifyOtp(email.trim().toLowerCase(), code); onVerified(r.verificationToken); }
    catch (e) { setMsg(apiMessage(copy, e)); }
    setBusy(false);
  };
  return (
    <div className={s.otp}>
      <strong>{copy.verifyEmail}</strong>
      <p className={s.hint} style={{ marginBlock: "4px 10px" }}>{fill(copy.verifyText, { email: email || "…" })}</p>
      <div className={s.row}>
        <button type="button" className={`${s.btn} ${s.navy}`} disabled={busy || !validEmail || wait > 0} onClick={send}>{wait > 0 ? fill(copy.resendIn, { s: wait }) : sent ? copy.resend : copy.sendCode}</button>
        {sent && (
          <>
            <input id="amc-otp" aria-label={copy.codeLabel} className={`${s.input} ${s.otpInput}`} inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
            <button type="button" className={`${s.btn} ${s.primary}`} disabled={busy || code.length !== 6} onClick={verify}>{copy.verify}</button>
          </>
        )}
      </div>
      {msg && <p className={s.hint} role="status" style={{ marginBlock: "8px 0" }}>{msg}</p>}
    </div>
  );
}
