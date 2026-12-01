"use client";

import { Moon, Sun } from "lucide-react";
import { useLanguage } from "@/lib/language-context";
import { toggleTheme } from "@/lib/theme";

// Switches the whole site between dark and light colours. It shows the set you would switch TO: the sun while the page is dark,
// the moon while it is light. Which one is drawn is decided in the stylesheet, so it is right before any script runs.
export function ThemeToggle() {
  const { lang } = useLanguage();
  const label = lang === "ar" ? "تغيير الألوان: فاتح أو غامق" : "Switch between light and dark colours";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-card-border text-text-muted transition-colors hover:border-accent-2 hover:text-accent-2"
    >
      <Sun size={17} aria-hidden className="osta-show-in-dark" />
      <Moon size={17} aria-hidden className="osta-show-in-light" />
    </button>
  );
}
