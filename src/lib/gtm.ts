// Google Tag Manager written into the page the server sends, so that tools which only read the page's source can see it. Only when the
// admin does not ask visitors for consent; otherwise nothing is written and ConsentManager loads GTM after the visitor agrees.
// The container itself is fetched once the page has finished loading, so it does not hold back the first paint.
export function gtmSnippet(integrations: { gtmId?: string; requireConsent?: boolean } | null | undefined): string | null {
  const id = integrations?.gtmId ?? "";
  if (integrations?.requireConsent !== false || !/^GTM-[A-Z0-9]+$/.test(id)) return null;
  return `(function(w,d){w.__ostaGtm=1;w.dataLayer=w.dataLayer||[];w.dataLayer.push({"gtm.start":new Date().getTime(),event:"gtm.js"});function go(){var s=d.createElement("script");s.async=true;s.src="https://www.googletagmanager.com/gtm.js?id=${id}";d.head.appendChild(s)}if(d.readyState==="complete")go();else w.addEventListener("load",go)})(window,document)`;
}
