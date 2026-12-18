"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useReportWebVitals } from "next/web-vitals";
import { useSite } from "@/lib/site-context";
import { measureEvent, measureView, measureVisibility, measureVital, setConsentRequired } from "@/lib/measure";
import { splitLocale } from "@/lib/localePath";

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
      if (href.startsWith("mailto:")) measureEvent("email_click");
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
