// The layout adds " | <site name>" to every page title. A title that already names the brand ("... | OSTA Services") must not get
// it a second time, so it is used as it is.
export function pageTitle(title: string): string | { absolute: string } {
  return /osta|آسطا|أسطا/i.test(title) ? { absolute: title } : title;
}
