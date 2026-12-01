/**
 * Cross-URL canonicals for consolidated near-duplicate pages.
 *
 * WHY THIS EXISTS (SEO audit, 2026-10): Search Console reported most of the site as
 * "Crawled - currently not indexed". The six PPF size-variant service pages share almost
 * all of their text with each other and with the /ppf campaign page (which embeds the
 * same service record's sections and FAQPage schema), and /service/1-year-ceramic-coating
 * and /service/1-year-bike-ceramic-coating are the records the two ceramic campaign pages
 * are built from. Google was being asked to choose between near-identical URLs and was
 * choosing none. Each group now names ONE canonical: the campaign page, which is already
 * the sitemap's declared destination for that transactional intent.
 *
 * While NEW_SITE_LIVE is false, the /service/ pages are NOT redirected and NOT noindexed — ads, the booking
 * flow and internal links keep working exactly as before. Only <link rel="canonical"> and
 * og:url change, and the consolidated URLs leave the sitemap (a sitemap lists canonical
 * URLs only).
 *
 * ONE module, imported by every emitter so they cannot disagree:
 *   - apps/api/src/vite.ts         /service/:slug HTML served per request
 *   - scripts/prerender.mjs  build-time HTML (via scripts/prerender-content-entry.ts)
 *   - service-landing.tsx    useSeoMeta after hydration
 *   - apps/api/src/routes.ts       /sitemap.xml exclusion
 *
 * Every slug not listed here keeps its self-canonical. Deliberately NOT listed:
 * premium-car-wash-special (kept as its own page on purpose).
 *
 * Plan 3 (cutover) changes the /service/<slug> robots and canonical, but only once the new site
 * is actually serving: see NEW_SITE_LIVE below.
 */
import { remapPath } from "./site/link-map.ts";

/** service slug -> root-relative campaign page it was consolidated onto (old site) */
export const CANONICAL_OVERRIDES: Readonly<Record<string, string>> = Object.freeze({
  "ppf-hatchback": "/ppf",
  "ppf-sedan": "/ppf",
  "ppf-suv": "/ppf",
  "ppf-premium-hatchback": "/ppf",
  "ppf-premium-sedan": "/ppf",
  "ppf-premium-suv": "/ppf",
  "1-year-ceramic-coating": "/ceramic-coating/car",
  "1-year-bike-ceramic-coating": "/ceramic-coating/bike",
});

/**
 * True when /service/<slug> is one of the eight records consolidated onto an old campaign page.
 * The old API sitemap leaves these out (it does not depend on NEW_SITE_LIVE; after cutover nginx
 * serves /sitemap.xml from the new site, so the API copy goes unused).
 */
export function isConsolidatedServiceSlug(slug: string): boolean {
  return Object.prototype.hasOwnProperty.call(CANONICAL_OVERRIDES, slug);
}

/**
 * The old campaign page a consolidated record stands for, else its own /service/<slug>. The old
 * site's hub option lists (hub-option-links.ts) link by this until those hubs are retired at cutover.
 */
export function consolidatedTargetPath(slug: string): string {
  return isConsolidatedServiceSlug(slug) ? CANONICAL_OVERRIDES[slug] : `/service/${slug}`;
}

/**
 * Whether nginx serves the new site (apps/web) on p91carcare.com. Deploying this code does not
 * switch the site: that is a separate manual step (docs/superpowers/plans/plan-3-cutover-runbook.md).
 * The 26 Nov 2026 cutover SEO change reached production without that step, so every
 * /service/<slug> was noindex with a canonical that answered 404.
 *
 * Set true only after the new URLs answer 200 in production. Set it back to false if nginx is
 * rolled back to the old site.
 */
export const NEW_SITE_LIVE: boolean = false;

/**
 * Plan 3 Task 3: after cutover the old booking pages /service/<slug> stay live (online booking and
 * payment, until Plan 2c) but stop competing in search. Until then they are indexable.
 */
export const OLD_BOOKING_PAGE_ROBOTS: string = NEW_SITE_LIVE ? "noindex,follow" : "index,follow";

/**
 * The NEW site page that /service/<slug> names as canonical after cutover, from the same table the
 * new site uses for links (site/link-map.ts; its /service/* rows are the Book-online map of
 * site/booking-links.ts inverted to the family page). A record with no page of its own on the new
 * site points at /services.
 */
export function newSiteCanonicalPath(slug: string): string {
  const to = remapPath(`/service/${slug}`);
  return to.startsWith("/service/") ? "/services" : to;
}

/** Root-relative canonical path for /service/<slug> on the site that is live now. */
export function serviceCanonicalPath(slug: string): string {
  return NEW_SITE_LIVE ? newSiteCanonicalPath(slug) : consolidatedTargetPath(slug);
}

/**
 * Root-relative canonical path for any route path. /service/<slug> goes through the
 * override map; every other path is its own canonical. Used by the prerenderer so a
 * service page, if it is ever prerendered, cannot ship a self-canonical by accident.
 */
export function canonicalPathFor(routePath: string): string {
  const m = /^\/service\/([^/?#]+)\/?$/.exec(routePath);
  return m ? serviceCanonicalPath(m[1]) : routePath;
}
