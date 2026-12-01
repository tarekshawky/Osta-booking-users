// The visitor's choice of light or dark colours. It is kept in a cookie (like the language), so the server draws the page in the
// chosen colours from the first moment. Dark is the site's own look and stays the default.
export type Theme = "dark" | "light";

export const THEME_COOKIE = "osta_theme";

// The colour of the phone's browser bar in each set.
export const BAR_COLOR: Record<Theme, string> = { dark: "#050b1a", light: "#f3f6fe" };

export const themeFrom = (value: string | undefined): Theme => (value === "light" ? "light" : "dark");

export function toggleTheme(): void {
  const next: Theme = themeFrom(document.documentElement.dataset.theme) === "light" ? "dark" : "light";
  document.documentElement.dataset.theme = next;
  document.cookie = `${THEME_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", BAR_COLOR[next]);
}

// A box with a dark picture or colour chosen in the admin keeps light writing in both colour sets: this is the class that does
// it. A light colour, or no colour, needs nothing.
export function onDark(colour: unknown): "osta-on-dark" | "" {
  if (typeof colour !== "string" || !/^#[0-9a-fA-F]{6}$/.test(colour)) return "";
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b < 140 ? "osta-on-dark" : "";
}
