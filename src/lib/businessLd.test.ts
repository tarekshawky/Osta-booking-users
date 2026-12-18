import { describe, expect, it } from "vitest";
import { hoursLd, officeLd } from "./businessLd";
import type { PublicBranch } from "@/lib/locations";

const office = { streetEn: "Paradise Lake Tower B9", localityEn: "Emirates City", areaNameEn: "Ajman", addressEn: "Paradise Lake Tower B9, Emirates City, Ajman, UAE", postalCode: "", latitude: 25.4, longitude: 55.5, mapsUrl: "https://maps.example/x" } as unknown as PublicBranch;

describe("officeLd", () => {
  it("gives the head office as a postal address with its map point", () => {
    expect(officeLd(office)).toMatchObject({
      address: { "@type": "PostalAddress", streetAddress: "Paradise Lake Tower B9", addressLocality: "Emirates City", addressRegion: "Ajman", addressCountry: "AE" },
      geo: { latitude: 25.4, longitude: 55.5 }, hasMap: "https://maps.example/x",
    });
    expect(JSON.stringify(officeLd(office))).not.toContain("postalCode");
  });
  it("falls back to the written address, and claims nothing without an office", () => {
    expect(officeLd({ ...office, streetEn: "" })).toMatchObject({ address: { streetAddress: "Paradise Lake Tower B9, Emirates City, Ajman, UAE" } });
    expect(officeLd(undefined)).toEqual({});
    expect(officeLd({ ...office, streetEn: "", addressEn: "" })).toEqual({});
  });
});

describe("opening hours of the head office", () => {
  it("writes the hours the admin entered, one row per schedule, midnight as 23:59", () => {
    expect(hoursLd([{ days: [6, 0, 1, 2, 3, 4], opens: "08:00", closes: "22:00" }, { days: [5], opens: "10:00", closes: "24:00" }])).toEqual([
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Saturday"], opens: "08:00", closes: "22:00" },
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Friday"], opens: "10:00", closes: "23:59" },
    ]);
  });
  it("splits hours that close after midnight into the evening and the early morning", () => {
    expect(hoursLd([{ days: [0, 1, 2, 3, 4], opens: "11:00", closes: "01:00" }, { days: [5], opens: "14:00", closes: "03:00" }, { days: [6], opens: "10:00", closes: "01:00" }])).toEqual([
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"], opens: "11:00", closes: "23:59" },
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: "00:00", closes: "01:00" },
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Friday"], opens: "14:00", closes: "23:59" },
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Saturday"], opens: "00:00", closes: "03:00" },
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Saturday"], opens: "10:00", closes: "23:59" },
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Sunday"], opens: "00:00", closes: "01:00" },
    ]);
  });
  it("claims nothing when there are no hours or a row is malformed", () => {
    expect(hoursLd(undefined)).toEqual([]);
    expect(hoursLd([])).toEqual([]);
    expect(hoursLd([{ days: [], opens: "08:00", closes: "22:00" }, { days: [1], opens: "8am", closes: "22:00" }, { days: [9], opens: "08:00", closes: "22:00" }])).toEqual([]);
    expect(officeLd({ ...office, hours: [] })).not.toHaveProperty("openingHoursSpecification");
  });
  it("adds the hours to the office data when present", () => {
    expect(officeLd({ ...office, hours: [{ days: [1], opens: "08:00", closes: "22:00" }] })).toMatchObject({ openingHoursSpecification: [{ dayOfWeek: ["Monday"], opens: "08:00", closes: "22:00" }] });
  });
});
