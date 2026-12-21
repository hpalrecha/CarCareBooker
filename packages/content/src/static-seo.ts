/**
 * SEO copy for the hand-written pages, in ONE place.
 *
 * ─────────────────────────────────────────────────────────────────────────────────────
 * WHY THIS EXISTS. scripts/prerender.mjs used to keep its own copy of each page's title
 * and description (STATIC_ROUTES), with a test that compared TITLES only. Descriptions
 * drifted unnoticed: on /services the HTML crawlers received said one thing and the page
 * set another, and /ppf-ceramic-coating still told crawlers "get a quote" after the page
 * had changed to "book an appointment". Both the components and the prerenderer now import
 * these constants, so there is nothing left to drift.
 *
 * `h1` and `lede` are the words the page actually renders — they feed the crawlable
 * content baked into the initial HTML (lib/crawlable-content.ts). tests/seo-foundation
 * asserts each still appears in its component, so an edit to the page that is not made
 * here fails the build rather than shipping crawlers a heading the page no longer has.
 *
 * Limits enforced by the tests: title ≤ 60 characters, description 70–160.
 * ─────────────────────────────────────────────────────────────────────────────────────
 */

import { festivalOfferHasEnded } from "./festival-offer-window";

export interface StaticSeoPage {
  path: string;
  title: string;
  description: string;
  /** The page's rendered <h1>, as plain text. */
  h1: string;
  /** The paragraph under the h1, when the page has one. */
  lede?: string;
  /** Share image (og:image) when the page has its own; otherwise the site default. Root-relative. */
  image?: string;
}

export const HOME_SEO: StaticSeoPage = {
  path: "/",
  // Supplied content (P91_Car_Care_Website_Content, Dec 2026). The supplied title ends "| P91 Car Care" (65 characters);
  // shortened to the brand mark to stay inside the 60-character limit the tests enforce.
  title: "Car Detailing in Bangalore | PPF & Ceramic Coating | P91",
  description:
    "Professional car detailing, PPF installation and ceramic coating in Bangalore. " +
    "Explore STEK, P91 PPF and Nasiol coating options at our Adugodi studio.",
  h1: "Professional Car Detailing, PPF & Ceramic Coating in Bangalore",
  lede:
    "Your car deserves protection that goes beyond appearance. At P91 Car Care, we provide professional " +
    "paint protection film installation, ceramic coating, interior rejuvenation and exterior detailing " +
    "to help protect, restore and maintain your vehicle.",
};

/** The second hero paragraph on the homepage, under HOME_SEO.lede. */
export const HOME_HERO_SECOND =
  "Based in Adugodi, Bengaluru, our studio offers automotive protection solutions for hatchbacks, sedans, SUVs and luxury vehicles.";

export const SERVICES_SEO: StaticSeoPage = {
  path: "/services",
  title: "All Car Detailing Services in Bangalore | P91 Car Care",
  // Was 228 characters on the page and a different 164-character text in the prerender.
  description:
    "Explore P91 Car Care's paint protection film, ceramic coating and detailing services in " +
    "Bengaluru. Contact our team for a vehicle-specific quote.",
  h1: "All Services",
  lede:
    "Pick your vehicle and what it needs. Quotations depend on the vehicle, the coverage, the material, the condition of the car and the work required, so contact our team for a vehicle-specific recommendation.",
};

export const PRODUCTS_SEO: StaticSeoPage = {
  path: "/products",
  title: "Products: STEK, Nasiol & P91 Premium PPF | P91 Car Care",
  description:
    "The film and coating brands P91 Car Care fits in Bangalore — STEK, Nasiol and " +
    "P91 Premium PPF — with written warranty terms provided at handover.",
  h1: "Products",
  lede: "The film and coating brands we fit, and what each one is for.",
};

export const CONTACT_SEO: StaticSeoPage = {
  path: "/contact",
  title: "Contact P91 Car Care | Adugodi, Bangalore",
  description:
    "Call, WhatsApp or visit the P91 Car Care detailing studio in Adugodi, Bangalore. " +
    "Opening hours, directions and enquiry form.",
  h1: "Contact us",
  lede:
    "Come to the studio, call, or send a photo of your car on WhatsApp and we'll tell you " +
    "what it needs.",
};

export const FAQ_SEO: StaticSeoPage = {
  path: "/faq",
  title: "Car Detailing, PPF & Ceramic Coating FAQs Bangalore | P91",
  description:
    "Find answers about PPF installation, ceramic coating, car detailing costs, warranties and " +
    "choosing a professional car care studio in Bangalore.",
  h1: "Car Detailing, PPF and Ceramic Coating FAQs – Bangalore",
};

export const GALLERY_SEO: StaticSeoPage = {
  path: "/gallery",
  title: "Our Work on Instagram | P91 Car Care Gallery",
  description:
    "Reels of PPF, ceramic coating and detailing work from the P91 Car Care studio in " +
    "Adugodi, Bangalore, straight from our Instagram.",
  h1: "Our work, up close.",
};

/**
 * /offer/de-dhana-dhan once the offer has ended (8 November 2026). Same path, so the canonical, the robots tag, the
 * sitemap and every redirect are unchanged; only the words stop presenting the promotion as available.
 */
export const OFFER_ENDED_SEO: StaticSeoPage = {
  path: "/offer/de-dhana-dhan",
  title: "De Dhana Dhan Offer (Ended) | P91 Car Care",
  description:
    "The De Dhana Dhan Dussehra and Diwali offer ended on 8 November 2026. See P91 Car Care's " +
    "current services and prices in Adugodi, Bangalore.",
  h1: "De Dhana Dhan offer",
  image: "/og/og-offer-de-dhana-dhan.jpg",
  lede: "This offer ended on 8 November 2026. Current prices and packages are on the services page.",
};

/** The offer page's SEO copy for `now`: the live offer until it ends, the ended notice after. */
export function currentOfferSeo(now: Date = new Date()): StaticSeoPage {
  return festivalOfferHasEnded(now) ? OFFER_ENDED_SEO : OFFER_SEO;
}

export const OFFER_SEO: StaticSeoPage = {
  path: "/offer/de-dhana-dhan",
  title: "De Dhana Dhan Offer: Free Dash Cam & More | P91",
  description:
    "Diwali offer: free dash cam, sun film, sound damping and ceramic coating " +
    "with premium brand PPF at P91 Car Care, Bangalore. Book your slot online.",
  h1: "De Dhana Dhan offer",
  // The poster on a 1200x630 canvas (scripts/make-og-images.mjs): what WhatsApp/Facebook show when the link is shared.
  image: "/og/og-offer-de-dhana-dhan.jpg",
  lede:
    "Free dash cam, sun film, sound damping and ceramic coating with any premium brand paint " +
    "protection film installation. Valid till 8 November 2026.",
};

export const PPF_CERAMIC_SEO: StaticSeoPage = {
  path: "/ppf-ceramic-coating",
  // Was 67 characters.
  title: "PPF & Ceramic Coating in Bangalore | P91 Car Care",
  description:
    "PPF and 9H ceramic coating for cars and bikes in Bangalore. See real before-and-after " +
    "work, compare packages, and book an appointment with P91 Car Care.",
  h1: "PPF & Ceramic Coating for Cars & Bikes",
};

export const PRIVACY_SEO: StaticSeoPage = {
  path: "/privacy-policy",
  title: "Privacy Policy — P91 Car Care",
  description:
    "How P91 Car Care collects, uses and stores customer information for bookings, " +
    "payments and service reminders, and the cookies used on this site.",
  h1: "Privacy Policy",
};

export const TERMS_SEO: StaticSeoPage = {
  path: "/terms-conditions",
  title: "Terms & Conditions — P91 Car Care",
  description:
    "The terms that apply to booking and paying for detailing, ceramic coating and " +
    "paint protection film services at P91 Car Care in Adugodi, Bangalore.",
  h1: "Terms and Conditions",
};

export const REFUND_SEO: StaticSeoPage = {
  path: "/refund-policy",
  title: "Refund Policy — P91 Car Care",
  description:
    "When booking fees are refundable, how cancellations and reschedules are handled, " +
    "and how to request a refund from P91 Car Care.",
  h1: "Refund & Cancellation Policy",
};

/**
 * Every hand-written page the prerenderer emits, in sitemap order.
 *
 * PPF_CERAMIC_SEO (below) is deliberately NOT listed here: /ppf-ceramic-coating now 301s
 * to /services (apps/api/src/routes.ts) rather than being its own page, so it no longer needs a
 * prerendered file or a sitemap entry. The constant itself stays exported — the (now
 * unreachable, route removed from App.tsx) ppf-ceramic-landing.tsx component still reads
 * its title/description from it, and tests/prerender.test.mjs still pins that wiring.
 */
export const STATIC_SEO_PAGES: StaticSeoPage[] = [
  HOME_SEO,
  SERVICES_SEO,
  PRODUCTS_SEO,
  PRIVACY_SEO,
  TERMS_SEO,
  REFUND_SEO,
  CONTACT_SEO,
  FAQ_SEO,
  GALLERY_SEO,
  // The /offer/de-dhana-dhan page was removed (410 Gone, apps/api/src/middleware/gone-paths.ts); it is no longer built.
];
