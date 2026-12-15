import type { ServiceSummary } from "@/lib/api";
import { officeLd } from "@/lib/businessLd";
import type { PublicBranch } from "@/lib/locations";
import { shareImage } from "@/lib/media";
import type { SiteData } from "@/lib/site";

const EMIRATES_SERVED = ["Dubai", "Abu Dhabi", "Sharjah", "Ajman", "Al Ain", "Ras Al Khaimah", "Umm Al Quwain", "Fujairah"];

// The homepage's structured data: the company, its head office as a local business, the website and the services it lists. Every
// value comes from the admin; whatever is missing there is left out, never made up. The FAQ is added by the page itself.
export function homeLd(o: { site: SiteData; office: PublicBranch | undefined; services: ServiceSummary[]; reviews: { value: number; count: number } | null; siteUrl: string }): Record<string, unknown>[] {
  const { site, office, services, reviews, siteUrl } = o;
  const s = site.settings;
  const orgId = `${siteUrl}/#organization`;
  const telephone = s.phone.replace(/[^\d+]/g, "");
  const logo = shareImage(s.logoUrl, siteUrl);
  const place = officeLd(office);
  const sameAs = site.social.length ? { sameAs: site.social.map((x) => x.url) } : {};
  const context = { "@context": "https://schema.org" };

  const organization = {
    ...context,
    "@type": "Organization",
    "@id": orgId,
    name: s.siteNameEn,
    ...(s.siteNameAr ? { alternateName: s.siteNameAr } : {}),
    url: siteUrl,
    ...(s.descriptionEn ? { description: s.descriptionEn } : {}),
    ...(logo ? { logo: { "@type": "ImageObject", url: logo } } : {}),
    ...(telephone ? { telephone, contactPoint: { "@type": "ContactPoint", contactType: "customer service", telephone, areaServed: "AE", availableLanguage: ["English", "Arabic"] } } : {}),
    ...(place.address ? { address: place.address } : {}),
    ...sameAs,
  };

  const business = {
    ...context,
    // Both names: some readers know only the general type, not its more exact kind.
    "@type": ["LocalBusiness", "HomeAndConstructionBusiness"],
    "@id": `${siteUrl}/#localbusiness`,
    name: s.siteNameEn,
    description: "AC repair, cleaning, installation, and home maintenance services across the UAE.",
    url: siteUrl,
    ...(logo ? { image: logo } : {}),
    ...(telephone ? { telephone } : {}),
    parentOrganization: { "@id": orgId },
    ...place,
    ...sameAs,
    areaServed: EMIRATES_SERVED,
    ...(reviews ? { aggregateRating: { "@type": "AggregateRating", ratingValue: reviews.value.toFixed(1), reviewCount: String(reviews.count) } } : {}),
  };

  const website = { ...context, "@type": "WebSite", "@id": `${siteUrl}/#website`, name: s.siteNameEn, url: siteUrl, inLanguage: ["en", "ar"], publisher: { "@id": orgId } };

  const list = {
    ...context,
    "@type": "ItemList",
    name: "Services",
    itemListElement: services.map((x, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Service",
        name: x.nameEn,
        ...(x.shortDescriptionEn ? { description: x.shortDescriptionEn } : {}),
        url: `${siteUrl}/services/${x.slug}`,
        provider: { "@id": orgId },
        areaServed: { "@type": "Country", name: "United Arab Emirates" },
        // "Starting from" prices: a minimum, not the final price.
        ...(x.priceFrom != null ? { offers: { "@type": "Offer", priceCurrency: "AED", priceSpecification: { "@type": "PriceSpecification", priceCurrency: "AED", minPrice: x.priceFrom } } } : {}),
      },
    })),
  };

  return [organization, business, website, ...(services.length ? [list] : [])];
}
