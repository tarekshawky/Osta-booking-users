// The company email is kept out of the page's text: the page carries a scrambled copy, and the visitor's browser turns it back into the
// address only when they press "Show email". This stops address-collecting robots that read page source (a PageSpeed/SEO finding); it is
// not encryption and is not meant to be.
const flip = (s: string) => [...s].reverse().join("");

export function encodeEmail(email: string): string {
  return email ? btoa(flip(email)) : "";
}

export function decodeEmail(encoded: string): string {
  try {
    return flip(atob(encoded));
  } catch {
    return "";
  }
}
