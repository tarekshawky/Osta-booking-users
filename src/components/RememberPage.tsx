"use client";

import { useEffect } from "react";
import { useBarePathname } from "@/lib/language-context";
import { LAST_PAGE_KEY } from "@/lib/quickBooking";

// Remembers, for this browser tab only, the page a visitor was on before the booking form, so the request says where it came
// from and the form can suggest that page's emirate.
export function RememberPage() {
  const pathname = useBarePathname();
  useEffect(() => {
    if (pathname === "/book" || pathname.startsWith("/book/")) return;
    try {
      window.sessionStorage.setItem(LAST_PAGE_KEY, pathname);
    } catch {
      // Private browsing may refuse; the form works without it.
    }
  }, [pathname]);
  return null;
}
