/**
 * Former P91 URLs that now return 404, mapped one-to-one to the page that replaced them (23 Dec 2026).
 *
 * Search Console crawl stats show these old paths still being requested. Each gets a single-hop 301 to its
 * current page, registered in apps/api/src/routes.ts next to the other legacy redirects.
 *
 * Rules for this list:
 *  - every destination is a live, indexable page that is its own canonical;
 *  - no destination is also a source here, so a redirect can never chain or loop;
 *  - only paths whose replacement is certain. Spam URLs are never listed (they return 410 elsewhere).
 */
export const LEGACY_REDIRECTS: ReadonlyArray<readonly [from: string, to: string]> = [
  ["/service", "/services"],
  ["/product", "/products"],
  ["/contactus", "/contact"],
  ["/service/glass-coating", "/service/windshield-glass-coating-new"],
  ["/service/annual-maintenance-package-copy", "/service/annual-maintenance-package"],
  ["/service/1-year-car-ceramic-coating", "/ceramic-coating/car"],
  ["/services/1-year-bike-ceramic-coating", "/ceramic-coating/bike"],
  ["/service/stek-suncontrol-films", "/services/glass-sun-control-film-bangalore"],
  ["/service/stek-windsheild-suncontrol-films", "/services/glass-sun-control-film-bangalore"],
];
