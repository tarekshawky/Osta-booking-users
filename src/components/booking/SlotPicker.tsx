"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Clock, Loader2 } from "lucide-react";
import { api, ApiError, type SlotAvailability, type SlotHold, type SlotLine } from "@/lib/api";
import { useLanguage } from "@/lib/language-context";
import { applyTypeRules, minutesFromNow, type TypeRules } from "@/lib/slots";

// The customer's calendar: a strip of days, then the start times of the chosen day. Booked or unavailable times are shown but cannot be picked.
// Choosing a time keeps it for the customer for a few minutes (a hold) so nobody else can take it while they finish booking. The team that will
// do the visit is never shown. When no team of the calendar covers the choice (or the times cannot be loaded) `fallback` shows instead:
// the plain date and time fields the website always had.

export type SlotChoice = { dateStr: string; timeStr: string; hold: SlotHold };
const PAGE = 14;

const dayText = (day: string, lang: string, opts: Intl.DateTimeFormatOptions) => new Date(`${day}T12:00:00Z`).toLocaleDateString(lang === "ar" ? "ar-AE" : "en-GB", { ...opts, timeZone: "UTC" });
const mmss = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

export function SlotPicker({
  token, regionId, lines, type, value, onChange, onManaged, onNotice, fallback,
}: {
  token: string | null; regionId: string; lines: SlotLine[]; type: TypeRules; value: SlotChoice | null;
  onChange: (v: SlotChoice | null) => void; onManaged: (managed: boolean) => void; onNotice: (text: string | null) => void; fallback: React.ReactNode;
}) {
  const { t, lang } = useLanguage();
  const [data, setData] = useState<SlotAvailability | null>(null);
  const [failed, setFailed] = useState(false);
  const [from, setFrom] = useState<string | undefined>(undefined);
  const [earlier, setEarlier] = useState<(string | undefined)[]>([]); // the starts of the pages already left behind
  const [day, setDay] = useState<string>(value?.dateStr ?? "");
  const [holding, setHolding] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const linesKey = JSON.stringify(lines);

  const [reload, setReload] = useState(0); // bumped to look at the calendar again (for example after a time was just taken)

  useEffect(() => {
    let live = true;
    api
      .slotAvailability({ regionId, lines: JSON.parse(linesKey) as SlotLine[], from, days: PAGE }, token)
      .then((a) => {
        if (!live) return;
        setData(a);
        setFailed(false);
        onManaged(a.managed);
      })
      .catch(() => {
        if (!live) return;
        setFailed(true);
        onManaged(false); // never block a booking because the times could not be loaded
      });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [regionId, linesKey, from, reload, token]);

  // Ticks every second so the countdown of a held time is always current.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  async function choose(time: string) {
    if (!token || !data || !data.managed || holding) return;
    onNotice(null);
    setHolding(time);
    try {
      const hold = await api.createSlotHold(token, { regionId, lines: JSON.parse(linesKey) as SlotLine[], scheduledAt: `${shownDay}T${time}` });
      // The countdown runs on this device's clock, from now. The server's own expiry time would look already over (or far away)
      // on a phone whose clock is wrong; the server still has the last word when the booking is sent.
      onChange({ dateStr: shownDay, timeStr: time, hold: { ...hold, expiresAt: minutesFromNow(data.holdMinutes) } });
    } catch (err) {
      // A refused time changes nothing: the server keeps the time already held, so it stays chosen here too.
      onNotice(err instanceof ApiError && err.code === "slot_taken" ? t("booking.slotTaken") : err instanceof ApiError ? err.message : t("newOrder.genericError"));
      setReload((n) => n + 1); // show what is really free now
    } finally {
      setHolding(null);
    }
  }

  if (failed) return <><p className="mb-3 text-xs text-amber-200">{t("booking.slotsError")}</p>{fallback}</>;
  if (!data) return <p className="flex items-center gap-2 text-sm text-text-muted"><Loader2 size={16} className="animate-spin" />{t("booking.slotsLoading")}</p>;
  if (!data.managed) return <>{fallback}</>;

  const days = applyTypeRules(data.days, type, new Date(now));
  const hasFree = (d: { slots: { ok: boolean }[] }) => d.slots.some((s) => s.ok);
  // The day the customer tapped while it still has a free time, otherwise the first day that has one.
  const current = days.find((d) => d.day === day && hasFree(d)) ?? days.find(hasFree) ?? days[0];
  const shownDay = current?.day ?? "";
  const anyOk = days.some(hasFree);
  const firstDay = days.find(hasFree);
  const first = firstDay ? { day: firstDay.day, time: firstDay.slots.find((s) => s.ok)!.time } : null;
  const left = value ? new Date(value.hold.expiresAt).getTime() - now : 0;
  const mins = Math.floor(data.durationMin / 60), rest = data.durationMin % 60;
  const dur = `${mins ? `${mins}${lang === "ar" ? " س" : "h"}` : ""}${rest ? ` ${rest}${lang === "ar" ? " د" : "m"}` : ""}`.trim();

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2 text-xs text-text-muted">
        <span className="flex items-center gap-1.5"><Clock size={14} />{t("booking.slotsDuration")} {dur}</span>
        {first && <span>{t("booking.slotsEarliest")}: {dayText(first.day, lang, { day: "numeric", month: "short" })} <span dir="ltr">{first.time}</span></span>}
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-xs font-medium text-text-muted">{t("booking.slotsDay")}</span>
          <span className="flex items-center gap-1">
            <button type="button" aria-label={t("booking.slotsPrevDays")} disabled={!earlier.length} onClick={() => { setFrom(earlier[earlier.length - 1]); setEarlier(earlier.slice(0, -1)); }} className="rounded-lg border border-card-border p-1.5 disabled:opacity-30">{lang === "ar" ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}</button>
            <button type="button" aria-label={t("booking.slotsNextDays")} disabled={data.days.length < PAGE} onClick={() => { setEarlier([...earlier, from]); setFrom(addDay(data.days[data.days.length - 1].day, 1)); }} className="rounded-lg border border-card-border p-1.5 disabled:opacity-30">{lang === "ar" ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}</button>
          </span>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1" role="listbox" aria-label={t("booking.slotsDay")}>
          {days.map((d) => {
            const free = d.slots.filter((s) => s.ok).length;
            const sel = d.day === shownDay;
            return (
              <button
                key={d.day} type="button" role="option" aria-selected={sel} disabled={free === 0} onClick={() => setDay(d.day)}
                title={d.closed ?? undefined}
                className={`osta-card osta-pick flex min-w-[64px] flex-col items-center gap-0.5 px-2 py-2 text-center ${sel ? "osta-glow-border" : ""} ${free === 0 ? "opacity-40" : ""}`}
              >
                <span className="text-[11px] text-text-muted">{dayText(d.day, lang, { weekday: "short" })}</span>
                <span className="text-base font-semibold text-text">{dayText(d.day, lang, { day: "numeric" })}</span>
                <span className="text-[10px] text-text-muted">{dayText(d.day, lang, { month: "short" })}</span>
              </button>
            );
          })}
        </div>
      </div>

      {!anyOk && <p className="text-xs text-amber-200">{t("booking.slotsNoneAtAll")}</p>}

      {current && (
        <div>
          <span className="mb-1.5 block text-xs font-medium text-text-muted">{t("booking.slotsTimes")}{current.closed ? ` · ${current.closed}` : ""}</span>
          {current.slots.length === 0 || current.slots.every((s) => !s.ok) ? (
            <p className="text-xs text-amber-200">{t("booking.slotsNoneDay")}</p>
          ) : null}
          <div className="grid grid-cols-4 gap-2">
            {current.slots.map((s) => {
              const sel = value?.dateStr === shownDay && value.timeStr === s.time;
              return (
                <button
                  key={s.time} type="button" aria-pressed={sel} disabled={!s.ok || !!holding} onClick={() => choose(s.time)}
                  title={s.ok ? undefined : t("booking.slotBooked")}
                  className={`rounded-xl border px-2 py-2.5 text-sm ${sel ? "osta-glow-border border-transparent font-semibold text-text" : s.ok ? "border-card-border text-text hover:border-text-muted" : "cursor-not-allowed border-card-border text-text-muted line-through opacity-40"}`}
                >
                  {holding === s.time ? <Loader2 size={14} className="mx-auto animate-spin" /> : s.time}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {type?.hoursStart && type.hoursEnd && <p className="text-xs text-text-muted">{t("booking.hours")}: <span dir="ltr">{type.hoursStart}–{type.hoursEnd}</span></p>}

      {value && left > 0 && (
        <p role="status" className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-3 text-xs text-emerald-200">
          {t("booking.slotHeld")} <span dir="ltr" className="font-semibold">{mmss(left)}</span>. {t("booking.slotHeldNote")}
        </p>
      )}
    </div>
  );
}

function addDay(day: string, n: number) {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
