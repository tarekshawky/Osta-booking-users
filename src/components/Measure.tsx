"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useReportWebVitals } from "next/web-vitals";
import { useSite } from "@/lib/site-context";
import { measureEvent, measureView, measureVisibility, measureVital, setConsentRequired } from "@/lib/measure";
import { splitLocale } from "@/lib/localePath";
import { track } from "@/lib/analytics";

const reportVital = (m: { name: string; value: number }) => measureVital(m.name, m.value);

// Counts page views, time on screen, loading speed and clicks that lead to a booking or an email (see src/lib/measure.ts).
export function Measure() {
  const { integrations } = useSite();
  const pathname = usePathname();
  useReportWebVitals(reportVital);

  useEffect(() => {
    setConsentRequired(integrations?.requireConsent ?? true);
    measureView();
  }, [pathname, integrations]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const href = (e.target as Element | null)?.closest?.("a[href]")?.getAttribute("href") ?? "";
      // A button or link that opens an offer's booking page, written as a path or as a full address of this site.
      const own = href.replace(/^https:\/\/(?:www\.)?ostaservices\.com/, "");
      if (own.startsWith("/") && /^\/offers\/book\/[a-z0-9-]+/.test(splitLocale(own).path)) track("offer_click");
      else if (href.startsWith("mailto:")) measureEvent("email_click");
      else if (href.startsWith("/") && /^\/book(?:[/?#]|$)/.test(splitLocale(href).path)) measureEvent("booking_click");
    };
    document.addEventListener("click", onClick);
    document.addEventListener("visibilitychange", measureVisibility);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("visibilitychange", measureVisibility);
    };
  }, []);

  return null;
}
