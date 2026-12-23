import type { Request, Response, NextFunction } from "express";
import { isSpamProductPath } from "../lib/spam-paths";
import { sendGone } from "../lib/gone-response";
import { LEGACY_REDIRECTS } from "../../../../packages/content/src/legacy-redirects";

// Former URLs that now 301 to their replacement (packages/content/src/legacy-redirects.ts). Keyed by lower-case path.
const LEGACY_TARGETS = new Map(LEGACY_REDIRECTS.map(([from, to]) => [from.toLowerCase(), to]));

// Canonical URLs in this site have no trailing slash (sitemap, <link rel="canonical">). The app
// used to answer /services/ and /services identically at 200, so every page had two live URLs.
// This 301s the slash form to the canonical form.
//
// - GET/HEAD only: a 301 turns a POST into a GET, which would break API and webhook calls.
// - The root "/" is left alone.
// - Foreign spam product slugs (server/lib/spam-paths.ts) are answered 410 right here, slash or not.
//   Search Console reports them WITH the slash; redirecting first made Google follow a 301 to a
//   410 (reported as "Page with redirect") instead of seeing the permanent removal directly.
// - A path that BEGINS with extra slashes ("//services") is also redirected to the collapsed path.
//   It used to answer 200 as a second live URL for the same page (its canonical already named
//   "/services"). Same-host only: the Location is always a single-slash path, never "//host".
// - Leading slashes are collapsed to one. "//evil.com/" must not become the Location
//   "//evil.com", which a browser reads as a protocol-relative URL to another host.
// - Only the path is rewritten; the query string is preserved.
// - A slash variant of a former URL (e.g. "/service/glass-coating/") goes straight to that URL's replacement, so the
//   slash and the legacy redirect do not become two hops. The routes in routes.ts answer the no-slash form.
export function stripTrailingSlash(req: Request, res: Response, next: NextFunction) {
  if (req.method !== "GET" && req.method !== "HEAD") return next();

  const original = req.originalUrl;
  const queryAt = original.indexOf("?");
  const rawPath = queryAt === -1 ? original : original.slice(0, queryAt);
  const query = queryAt === -1 ? "" : original.slice(queryAt);

  const hasExtraLeadingSlash = rawPath.startsWith("//");
  if (rawPath.length <= 1 || (!rawPath.endsWith("/") && !hasExtraLeadingSlash)) return next();

  const cleanPath = rawPath.replace(/\/+$/, "").replace(/^\/+/, "/");
  // "//" and "///" collapse to the root: send them there rather than leaving a second homepage URL.
  if (cleanPath === "" || cleanPath === "/") return hasExtraLeadingSlash ? res.redirect(301, "/" + query) : next();

  if (isSpamProductPath(cleanPath)) return sendGone(res);

  const legacyTarget = LEGACY_TARGETS.get(cleanPath.toLowerCase());
  if (legacyTarget) return res.redirect(301, legacyTarget + query);

  return res.redirect(301, cleanPath + query);
}
