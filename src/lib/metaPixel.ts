// Meta (Facebook) Pixel written into the page the server sends, so that tools which only read the page's source can see it.
// It is Meta's own standard code. Two differences: the file from Meta is fetched once the page has finished loading (so it does not hold back
// the first paint), and, when the admin asks visitors for consent, the pixel starts in Meta's "revoked" state: it sets no cookie and sends
// nothing until the visitor allows marketing (ConsentManager then sends `grant`). A choice made earlier is applied from the start.
// The <noscript> picture of Meta's code is left out on purpose: it would report visits of people who were never asked.
import { PRIVATE_PAGES, STORED_CONSENT } from "./gtm";

export function pixelSnippet(integrations: { metaPixelId?: string; requireConsent?: boolean } | null | undefined): string | null {
  const id = integrations?.metaPixelId ?? "";
  if (!/^\d{6,20}$/.test(id)) return null;
  const stub = `var n=w.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)},fbq=n;if(!w._fbq)w._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];w.__ostaPixel=1`;
  const load = `function go(){var t=d.createElement('script');t.async=!0;t.src='https://connect.facebook.net/en_US/fbevents.js';d.head.appendChild(t)}if(d.readyState==='complete')go();else w.addEventListener('load',go)`;
  const start = `fbq('init', '${id}');fbq('track', 'PageView')`;
  if (integrations?.requireConsent === false) return `(function(w,d){${stub};${start};${load}})(window,document)`;
  // On a page reached through a private link nothing is fetched until marketing is allowed (ConsentManager still starts the pixel if the visitor accepts).
  return `(function(w,d){${STORED_CONSENT};if(!m&&${PRIVATE_PAGES}.test(w.location.pathname))return;${stub};if(!m)fbq('consent','revoke');${start};${load}})(window,document)`;
}
