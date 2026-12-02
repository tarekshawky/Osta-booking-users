import { describe, expect, it } from "vitest";
import { officeLd } from "./businessLd";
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
