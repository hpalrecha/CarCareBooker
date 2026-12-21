import type { BusinessHour } from "@p91/db/schema";
import { localBusinessSchema } from "./local-business";
import { neutraliseWarrantyIssuer } from "./warranty-wording";

/**
 * Metadata and structured data for a /service/:slug page.
 *
 * ─────────────────────────────────────────────────────────────────────────────────────
 * ONE BUILDER, TWO CALLERS. The server writes this into the HTML that crawlers fetch
 * (apps/api/src/vite.ts), and the page sets it again after hydrating (ServiceSeo in
 * service-landing.tsx). They used to be two hand-kept copies, and they had drifted: the
 * server omitted FAQPage entirely — so a crawler that does not run JavaScript never saw
 * the FAQ markup — and both described the business with no street address or hours.
 *
 * The business itself comes from localBusinessSchema, the same confirmed address, phone
 * and live opening hours the homepage publishes. The Service points at it by @id, so
 * Google sees one business offering many services rather than seventeen near-identical
 * businesses.
 * ─────────────────────────────────────────────────────────────────────────────────────
 *
 * Relative imports only: apps/api/src/vite.ts is bundled by esbuild and imports this directly.
 */

import { withCeramicTiming } from "./ceramic-timing";
import { withoutPublicPrices, stripDiscountClaims } from "./public-price-scrub";
import { NEW_SITE_LIVE, serviceCanonicalPath } from "./canonical-overrides";

export interface ServiceSeoInput {
  title?: string | null;
  slug: string;
  description?: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  price?: string | number | null;
  images?: unknown;
  faq?: Array<{ question?: string | null; answer?: string | null }> | null;
}

export const TITLE_MAX = 60;

/**
 * Search results cut titles at about 60 characters. The admin-set metaTitle is used when it
 * fits; when it does not, the generated form is used instead. On production seven records'
 * metaTitles ran 62–82 characters ("1 Year Bike Ceramic Coating - Motorcycle Paint
 * Protection | P91 Car Care Bangalore") and were being truncated mid-phrase. The database
 * rows are not modified.
 */
export function serviceSeoTitle(rawService: ServiceSeoInput): string {
  // No rupee amount in a public title (owner rule): the row still carries one in some metaTitles.
  const service = withoutPublicPrices(rawService);
  const name = String(service.title || "").trim();
  const custom = stripDiscountClaims(String(service.metaTitle || "").trim());
  if (custom && custom.length <= TITLE_MAX) return custom;
  const generated = `${name} in Bangalore | P91 Car Care`;
  return generated.length <= TITLE_MAX ? generated : `${name} | P91 Car Care`;
}

/**
 * ItemList for /services: every active service, in catalogue order, each pointing at its
 * own page. Names and URLs only — prices live on each page's own Offer schema.
 */
export function servicesItemListSchema(
  services: Array<Pick<ServiceSeoInput, "title" | "slug">>,
  origin: string,
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "P91 Car Care services",
    itemListElement: services
      .filter((s) => s.slug && String(s.title || "").trim())
      .map((s, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: String(s.title).trim(),
        url: `${origin}/service/${s.slug}`,
      })),
  };
}

const SNIPPET_MAX = 160;
const PLACE = " Studio in Adugodi, Bangalore.";

const DANGLING_END = /\s+(and|or|the|a|an|of|to|with|your|such as|that)$/i;

/**
 * Remove trailing connectives until the text ends on a content word. A single pass left "... resistance and"
 * after cutting "... resistance and a" (the "a" went, the "and" stayed), which then read
 * "... resistance and. Studio in Adugodi, Bangalore.".
 */
export function dropDanglingWords(text: string): string {
  let out = text;
  for (;;) {
    const next = out.replace(DANGLING_END, "");
    if (next === out) return out;
    out = next;
  }
}

/**
 * A meta description that fits the ~160 characters a search snippet shows and names the
 * studio's neighbourhood — "Adugodi" is the local term this page should match.
 *
 * Built only from the record's own wording: the whole meta description when it fits, else
 * its first sentence, else it is cut at a word boundary. The stored records run 200–234
 * characters, so without this Google truncated every one mid-sentence and the location
 * never appeared.
 */
export function serviceSeoDescription(rawService: ServiceSeoInput): string {
  const service = withoutPublicPrices(rawService);
  // An old campaign percentage ("(50% off)") is not an approved public claim, so metadata does not repeat it.
  const base = stripDiscountClaims(String(service.metaDescription || service.description || "").trim());
  if (!base) return base;
  const named = /adugodi/i.test(base);
  const room = named ? SNIPPET_MAX : SNIPPET_MAX - PLACE.length;

  let text = base;
  if (text.length > room) {
    const first = text.match(/^[\s\S]*?[.!?](?=\s|$)/)?.[0]?.trim();
    if (first && first.length <= room) text = first;
    else {
      // Prefer ending at a clause break ("…removes stubborn hard water spots, restores
      // paint shine") over a dangling word ("…and provides").
      const cut = text.slice(0, room);
      const comma = cut.lastIndexOf(",");
      text = comma > room * 0.5 ? cut.slice(0, comma) : dropDanglingWords(cut.replace(/\s+\S*$/, ""));
    }
  }
  if (named) return text;
  return `${text.replace(/[\s.!…]+$/, "")}.${PLACE}`;
}

export function serviceStructuredData(
  rawService: ServiceSeoInput,
  { origin, businessHours }: { origin: string; businessHours?: BusinessHour[] },
): Record<string, unknown>[] {
  // Confirmed ceramic studio time (lib/ceramic-timing.ts), so the FAQPage agrees with the page.
  const service = withoutPublicPrices(withCeramicTiming(rawService));
  const business = localBusinessSchema({ origin, businessHours });
  const images = Array.isArray(service.images) ? service.images : [];
  const raw = typeof images[0] === "string" && images[0].trim() ? (images[0] as string) : null;
  const image = raw ? (raw.startsWith("http") ? raw : origin + raw) : undefined;

  const schemas: Record<string, unknown>[] = [
    business,
    {
      "@context": "https://schema.org",
      "@type": "Service",
      name: String(service.title || "").trim(),
      description: serviceSeoDescription(service),
      ...(image ? { image } : {}),
      areaServed: { "@type": "City", name: "Bengaluru" },
      provider: { "@id": business["@id"] },
      // The booking page's own URL. After cutover it is noindex, so the schema names the new service page.
      url: `${origin}${NEW_SITE_LIVE ? serviceCanonicalPath(String(service.slug)) : `/service/${service.slug}`}`,
      // No offers/price (owner rule, 26 Nov 2026): the page shows no price, and schema must not
      // state one the page does not show.
    },
  ];

  // FAQPage only when the record really has questions: an empty FAQPage is a
  // structured-data error, and inventing questions to fill it would be worse.
  const faqs = (service.faq || []).filter((f) => f?.question?.trim() && f?.answer?.trim());
  if (faqs.length > 0) {
    schemas.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: String(f.question).trim(),
        acceptedAnswer: { "@type": "Answer", text: neutraliseWarrantyIssuer(String(f.answer).trim()) },
      })),
    });
  }
  return schemas;
}
