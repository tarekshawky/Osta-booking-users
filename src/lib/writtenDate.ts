// A date as "day month year", put together from its parts. Safari writes an Arabic date with a comma ("5 يناير، 2026") and the
// server without one, and a page whose text differs from the server's breaks React's hydration (error #418).
export function writtenDate(date: Date, locale: string, options: Intl.DateTimeFormatOptions): string {
  const parts = new Intl.DateTimeFormat(locale, options).formatToParts(date);
  return ["day", "month", "year"].map((type) => parts.find((p) => p.type === type)?.value).filter(Boolean).join(" ");
}
