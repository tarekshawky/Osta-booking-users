"use client";

import { useState, type ReactNode } from "react";
import { useLanguage } from "@/lib/language-context";
import { useSite } from "@/lib/site-context";
import { decodeEmail } from "@/lib/emailMask";

// The company email as a button. The address is not in the page until it is pressed: then it appears and the visitor's mail app opens.
// `children` draws the inside of the button and receives the address once it is known (null before).
export function RevealEmail({ className, children }: { className?: string; children: (email: string | null, hint: string) => ReactNode }) {
  const { settings } = useSite();
  const { lang } = useLanguage();
  const [email, setEmail] = useState<string | null>(null);
  if (!settings.emailEnc) return null;
  const hint = lang === "ar" ? "اضغط لإظهار البريد" : "Press to show the email";
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        const e = email ?? decodeEmail(settings.emailEnc ?? "");
        if (!e) return;
        setEmail(e);
        window.location.href = `mailto:${e}`;
      }}
    >
      {children(email, hint)}
    </button>
  );
}
