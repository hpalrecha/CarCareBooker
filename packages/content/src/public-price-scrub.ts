/**
 * Which rupee amounts public pages may show in service text (owner decisions, 21 Dec 2026).
 *
 * The catalogue rows (database) carry amounts inside their TEXT fields: "available for windshield only (₹1,999)",
 * "Annual Maintenance Package - ₹18,000". The owner's rule: high-value amounts stay off public marketing pages
 * (the annual package, every PPF package, every full-car or bike ceramic package), and the only low-ticket amounts
 * that may stay are the two that match a current catalogue price field. This module removes every amount from the
 * text a public visitor or search engine reads EXCEPT the ones listed in APPROVED_PUBLIC_AMOUNTS for that record's
 * slug, and those only in the record's description and meta description (where the "windshield only" price is
 * stated). The same number in an includes list, FAQ or why-choose text is removed, because there it names a
 * full-car upgrade that no catalogue field backs.
 *
 * It does not touch the `price`, `originalPrice` or `discountText` fields, the booking flow, the admin panel or the
 * database: callers apply it only where public copy is rendered. It never adds words; it only removes an amount and
 * the connective that introduced it.
 *
 * Relative imports only: apps/api/src/vite.ts is bundled by esbuild and imports this directly.
 */

/**
 * Amounts that may appear in a record's public description, by slug. Anything else is removed. Each one equals that
 * record's current catalogue price field (GET /api/services, 21 Dec 2026):
 *  - windshield-glass-coating-new: price 1999 (windshield only).
 *  - windshield-glass-polishing: price 1699 (windshield only).
 * Not approved, because no catalogue field backs them: 2499 (full-car coating upgrade), 1999 on the polishing record
 * (full-car polishing upgrade), 1399 (the polishing FAQ figure, below the 1,699 windshield price) and 599 (the premium
 * car wash record's price is 999).
 */
export const APPROVED_PUBLIC_AMOUNTS: Readonly<Record<string, readonly number[]>> = Object.freeze({
  "windshield-glass-coating-new": [1999],
  "windshield-glass-polishing": [1699],
});

const AMOUNT = String.raw`(?:₹|Rs\.?|INR)\s?\d[\d,]*(?:\.\d+)?`;

const BRACKETED = new RegExp(String.raw`\s*\([^()]*${AMOUNT}[^()]*\)`, "g");
const SUFFIX = new RegExp(String.raw`\s*[-–—:|]\s*${AMOUNT}(?![\d,])`, "g");
const INTRODUCED = new RegExp(
  String.raw`\s+(?:(?:starting\s+)?(?:from|at|for)\s+(?:just\s+|only\s+)?|just\s+|only\s+|priced\s+at\s+)${AMOUNT}(?![\d,])`,
  "gi",
);
const LEFTOVER = new RegExp(String.raw`\s*${AMOUNT}(?![\d,])`, "g");
const AMOUNT_G = new RegExp(AMOUNT, "g");

const toNumber = (amount: string): number => Number(amount.replace(/[^\d.]/g, ""));

/** True when the text holds a rupee amount. */
export function hasPublicPrice(text: unknown): boolean {
  return typeof text === "string" && new RegExp(AMOUNT).test(text);
}

/**
 * The text with every rupee amount removed except those in `keep`, and the punctuation left behind tidied.
 * A match holding several amounts is kept only when all of them are kept.
 */
export function scrubPublicPrices(text: string, keep?: readonly number[]): string;
export function scrubPublicPrices<T>(text: T, keep?: readonly number[]): T;
export function scrubPublicPrices(text: unknown, keep: readonly number[] = []): unknown {
  if (typeof text !== "string" || !hasPublicPrice(text)) return text;
  const allowed = new Set(keep);
  const drop = (match: string) => ((match.match(AMOUNT_G) || []).every((a) => allowed.has(toNumber(a))) ? match : "");
  return text
    .replace(BRACKETED, drop)
    .replace(SUFFIX, drop)
    .replace(INTRODUCED, drop)
    .replace(LEFTOVER, drop)
    .replace(/\s+([.,;:!?])/g, "$1")
    .replace(/([,;:])\s*([.!?])/g, "$2")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/**
 * "(50% off)" / "at 50% off" in a title or meta description. The percentage came from an old campaign and is not an
 * approved public claim; metadata must not repeat it. (The "% off" badge a page computes from the real prices is
 * separate and not touched.)
 */
export function stripDiscountClaims(text: string): string;
export function stripDiscountClaims<T>(text: T): T;
export function stripDiscountClaims(text: unknown): unknown {
  if (typeof text !== "string" || !/\d\s*%\s*off/i.test(text)) return text;
  return text
    .replace(/\s*\([^()]*\d\s*%\s*off[^()]*\)/gi, "")
    .replace(/\s+(?:at|with|for|get)\s+(?:up\s+to\s+)?\d+\s*%\s*off\b/gi, "")
    .replace(/\s*[-–—:|]?\s*\d+\s*%\s*off\b[!.]?/gi, "")
    .replace(/\s+([.,;:!?])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
}

const TEXT_FIELDS = [
  "description",
  "heroTitle",
  "heroSubtitle",
  "whyChoose",
  "metaTitle",
  "metaDescription",
  "ctaText",
  "urgencyText",
  "guaranteeText",
] as const;

/**
 * The record with amounts removed from its public text fields: description, hero and meta text, why-choose,
 * the includes list, process steps and FAQ. Amounts approved for the record's slug stay in `description` and
 * `metaDescription` only. `price`, `originalPrice` and `discountText` are left as they are (the booking flow reads
 * them). Returns the same object when nothing needed removing.
 */
export function withoutPublicPrices<T>(service: T): T {
  if (!service || typeof service !== "object") return service;
  const rec = service as Record<string, unknown>;
  const keep = typeof rec.slug === "string" ? APPROVED_PUBLIC_AMOUNTS[rec.slug] ?? [] : [];
  const scrub = (t: unknown) => scrubPublicPrices(t as string);
  const out: Record<string, unknown> = { ...rec };
  let changed = false;
  const set = (key: string, value: unknown) => {
    if (value !== rec[key]) {
      out[key] = value;
      changed = true;
    }
  };

  for (const key of TEXT_FIELDS) {
    if (typeof rec[key] !== "string") continue;
    // The approved windshield-only price is stated in the description; nowhere else may the number stay.
    const approvedHere = key === "description" || key === "metaDescription";
    set(key, approvedHere ? scrubPublicPrices(rec[key] as string, keep) : scrub(rec[key]));
  }
  if (Array.isArray(rec.whatIncluded)) {
    const next = (rec.whatIncluded as unknown[]).map((x) => (typeof x === "string" ? scrub(x) : x));
    if (next.some((x, i) => x !== (rec.whatIncluded as unknown[])[i])) set("whatIncluded", next);
  }
  if (Array.isArray(rec.process)) {
    const next = (rec.process as Array<Record<string, unknown>>).map((s) =>
      s && typeof s === "object" ? { ...s, title: scrub(s.title), description: scrub(s.description) } : s,
    );
    if (JSON.stringify(next) !== JSON.stringify(rec.process)) set("process", next);
  }
  if (Array.isArray(rec.faq)) {
    const next = (rec.faq as Array<Record<string, unknown>>).map((f) =>
      f && typeof f === "object" ? { ...f, question: scrub(f.question), answer: scrub(f.answer) } : f,
    );
    if (JSON.stringify(next) !== JSON.stringify(rec.faq)) set("faq", next);
  }
  return changed ? (out as T) : service;
}
