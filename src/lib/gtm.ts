// Google Tag Manager written into the page the server sends, so that tools which only read the page's source can see it.
// When the admin asks visitors for consent, it starts in Google's "Consent Mode": every Google permission is denied (no cookies) until the
// visitor allows it; a choice made earlier is applied from the start, and ConsentManager sends a new choice on.
// Note for the container: only Google's own tags obey Consent Mode by themselves. Any other tag added in Tag Manager must be set there
// to require consent. The container is fetched once the page has finished loading, so it does not hold back the first paint.
import { CONSENT_KEY, CONSENT_MAX_AGE_MS, CONSENT_VERSION } from "./consent";

// Pages reached through a private link. While consent is asked and not given, nothing is fetched there, so the link's code is not sent
// to Google (ConsentManager still loads GTM if the visitor accepts).
export const PRIVATE_PAGES = "/^\\/(ar\\/)?(quote|split-quote|duct-quote|agreement|reset-password|preview)(\\/|$)/";

// Reads the visitor's earlier choice (same rules as parseConsent) into `a` (analytics) and `m` (marketing). Shared with the Meta Pixel snippet.
export const STORED_CONSENT = `var c=null;try{c=JSON.parse(w.localStorage.getItem("${CONSENT_KEY}"))}catch(e){}var t=Date.now();if(!(c&&c.v===${CONSENT_VERSION}&&t-c.at<=${CONSENT_MAX_AGE_MS}&&c.at<=t+60000))c=null;var a=!!c&&c.analytics===true,m=!!c&&c.marketing===true`;

export function gtmSnippet(integrations: { gtmId?: string; requireConsent?: boolean } | null | undefined): string | null {
  const id = integrations?.gtmId ?? "";
  if (!/^GTM-[A-Z0-9]+$/.test(id)) return null;
  const load = `w.__ostaGtm=1;w.dataLayer.push({"gtm.start":new Date().getTime(),event:"gtm.js"});function go(){var s=d.createElement("script");s.async=true;s.src="https://www.googletagmanager.com/gtm.js?id=${id}";d.head.appendChild(s)}if(d.readyState==="complete")go();else w.addEventListener("load",go)`;
  if (integrations?.requireConsent === false) return `(function(w,d){w.dataLayer=w.dataLayer||[];${load}})(window,document)`;
  const stored = STORED_CONSENT;
  const defaults = `function gtag(){w.dataLayer.push(arguments)}function g(x){return x?"granted":"denied"}gtag("consent","default",{analytics_storage:g(a),ad_storage:g(m),ad_user_data:g(m),ad_personalization:g(m)})`;
  return `(function(w,d){${stored};if(!a&&${PRIVATE_PAGES}.test(w.location.pathname))return;w.dataLayer=w.dataLayer||[];${defaults};${load}})(window,document)`;
}
