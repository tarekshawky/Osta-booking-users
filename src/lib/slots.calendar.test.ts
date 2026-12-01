import { afterEach, describe, expect, it, vi } from "vitest";
import { applyTypeRules, minutesFromNow, msUntil, typeAllows, uaeDay } from "./slots";

const NOW = new Date("2026-12-01T21:30:00Z"); // already 01:30 on 2 December in the UAE
const standard = { sameDayAllowed: false, hoursStart: "10:00", hoursEnd: "01:00" };
const priority = { sameDayAllowed: true, hoursStart: "10:00", hoursEnd: "01:00" };

afterEach(() => vi.useRealTimers());

describe("the booking type's own rules on calendar times", () => {
  it("works out today in UAE time, not the customer's", () => {
    expect(uaeDay(NOW)).toBe("2026-12-02");
    expect(uaeDay(new Date("2026-12-01T19:59:00Z"))).toBe("2026-12-01");
  });
  it("refuses a same-day time for a booking type that does not allow it", () => {
    expect(typeAllows("2026-12-02", "11:00", standard, NOW)).toBe(false);
    expect(typeAllows("2026-12-02", "11:00", priority, NOW)).toBe(true);
    expect(typeAllows("2026-12-03", "11:00", standard, NOW)).toBe(true);
  });
  it("keeps to the service hours, also when they run past midnight", () => {
    expect(typeAllows("2026-12-03", "09:30", priority, NOW)).toBe(false);
    expect(typeAllows("2026-12-03", "00:30", priority, NOW)).toBe(true);
    expect(typeAllows("2026-12-03", "01:30", priority, NOW)).toBe(false);
    expect(typeAllows("2026-12-03", "03:00", undefined, NOW)).toBe(true);
  });
  it("greys times out without ever freeing a booked one", () => {
    const days = [{ day: "2026-12-03", closed: null, slots: [{ time: "09:00", ok: true }, { time: "10:00", ok: false }, { time: "11:00", ok: true }] }];
    expect(applyTypeRules(days, priority, NOW)[0].slots.map((s) => s.ok)).toEqual([false, false, true]);
    expect(days[0].slots[0].ok).toBe(true); // the calendar's answer itself is left as it was
  });
});

describe("the countdown of a held time", () => {
  it("is measured from this device's clock, whatever it says", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2031-01-01T00:00:00Z")); // a phone set years ahead
    const expires = minutesFromNow(10);
    expect(msUntil(expires)).toBe(600_000);
    vi.advanceTimersByTime(601_000);
    expect(msUntil(expires)).toBe(0);
  });
});
