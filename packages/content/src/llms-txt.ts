import type { BusinessHour } from "@p91/db/schema";
import { ADDRESS_CONFIRMED, STREET_ADDRESS, POSTAL_CODE, PHONE } from "./local-business";

/**
 * /llms.txt — a plain-text map of the site for AI answer engines (the llmstxt.org
 * convention: an H1, a one-paragraph summary, then sections of links).
 *
 * ─────────────────────────────────────────────────────────────────────────────────────
 * Production answered /llms.txt with 404. It is served at request time by
 * apps/api/src/routes.ts so services and hours are live, the same as sitemap.xml.
 *
 * CONTENT RULE: only facts the site already publishes. The address and phone come from
 * lib/local-business.ts (the confirmed Google Business Profile values), services and
 * prices from the services table, opening hours from the business_hours table, and the
 * guide pages from their content modules. Nothing is written here that a visitor could
 * not read on the site — no ratings, counts, awards or offers. The booking fee is NOT
 * stated: it depends on the live free-booking offer and would go stale.
 * ─────────────────────────────────────────────────────────────────────────────────────
 */

export interface LlmsService {
  title?: string | null;
  slug: string;
  price?: string | number | null;
}

export interface LlmsLink {
  title: string;
  path: string;
  note?: string;
}

const DAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** "10:30" -> "10:30"; tolerant of "10:30:00". */
const hhmm = (t: string | null | undefined) => String(t || "").slice(0, 5);

/**
 * The business_hours table stores an opening time and a CUTOFF — the last bookable slot,
 * per packages/db/src/schema.ts — not a closing time. Stating "open 10:30–16:30" would assert a
 * closing time nobody has confirmed, so the line says what the data actually is.
 */
function hoursLines(hours: BusinessHour[] | undefined): string[] {
  if (!hours?.length) return [];
  const rows = [...hours].sort((a, b) => a.dayOfWeek - b.dayOfWeek);
  return rows.map((h) =>
    h.isOpen
      ? `- ${DAY[h.dayOfWeek]}: opens ${hhmm(h.openTime)}, last booking ${hhmm(h.cutoffTime)}`
      : `- ${DAY[h.dayOfWeek]}: closed`,
  );
}

export function buildLlmsTxt(input: {
  origin: string;
  services: LlmsService[];
  businessHours?: BusinessHour[];
  guides?: LlmsLink[];
  campaignPages?: LlmsLink[];
  articles?: LlmsLink[];
}): string {
  const { origin } = input;
  const link = (title: string, path: string, note?: string) =>
    `- [${title}](${origin}${path})${note ? `: ${note}` : ""}`;

  const address = ADDRESS_CONFIRMED
    ? `${STREET_ADDRESS}, Bengaluru, Karnataka ${POSTAL_CODE}, India`
    : "Bengaluru, Karnataka, India";
  const phone = PHONE.replace(/^\+91(\d{5})(\d{5})$/, "+91 $1 $2");

  const out: string[] = [
    "# P91 Car Care",
    "",
    "> Car and bike detailing studio in Adugodi, Bangalore: ceramic coating, paint " +
      "protection film (PPF), interior and exterior detailing, glass coating and sun-control " +
      "film, and headlight restoration. Services are booked online and carried out at the studio.",
    "",
    "## Business overview",
    "",
    "P91 Car Care provides paint protection, vehicle appearance restoration and detailing " +
      "for new and pre-owned cars and motorcycles, depending on the service. It fits STEK " +
      "paint protection film, P91 Premium PPF and Nasiol ceramic coatings. Warranty on PPF and " +
      "ceramic coating jobs is the film or coating manufacturer's, issued in writing at handover. " +
      "Pickup and drop is available across Bangalore at cost.",
    "",
    "## Studio",
    "",
    `- Address: ${address}`,
    `- Phone and WhatsApp: ${phone}`,
    `- Website: ${origin}`,
  ];

  const hours = hoursLines(input.businessHours);
  if (hours.length) out.push("", "## Opening hours", "", ...hours);

  const services = input.services.filter((s) => s.slug && String(s.title || "").trim());
  if (services.length) {
    out.push("", "## Services", "");
    for (const s of services) {
      // Owner rule (26 Nov 2026): no price on any public surface, llms.txt included.
      out.push(link(String(s.title).trim(), `/service/${s.slug}`));
    }
  }

  const section = (heading: string, links?: LlmsLink[]) => {
    if (!links?.length) return;
    out.push("", `## ${heading}`, "");
    for (const l of links) out.push(link(l.title, l.path, l.note));
  };
  out.push(
    "",
    "## Product brands",
    "",
    link("STEK", "/products/stek", "paint protection film and sun-control film, gloss and matte finishes"),
    link("P91 Premium PPF", "/products/p91-premium-ppf", "P91's own paint protection film line"),
    link("Nasiol", "/products/nasiol", "nano-ceramic coating for cars and motorcycles"),
    "",
    "## Service area",
    "",
    "The studio is in Adugodi, Bengaluru. It serves owners from areas including Koramangala, " +
      "HSR Layout and Shanti Nagar, and from across Bengaluru. These are areas served, not " +
      "separate studio locations. Bangalore and Bengaluru are the same city.",
  );

  out.push(
    "",
    "## Paint protection film packages",
    "",
    "P91 Car Care offers Basic and Premium full-body PPF packages for hatchbacks, sedans and SUVs. " +
      "Both give full-body paint protection with hydrophobic and UV-protective properties. The " +
      "Premium package uses a higher-grade film and carries a longer warranty than Basic. " +
      "STEK film is also available, in gloss and matte finishes, with partial and full-body coverage.",
    "",
    "Warranty terms and studio time for each package are on " +
      `${origin}/ppf` +
      ". For a quote, message the studio on WhatsApp.",
    "",
    "## Installation and warranty",
    "",
    "PPF installation covers paint assessment, surface preparation, film application and a " +
      "final inspection before handover. Ceramic coating covers paint preparation, correction " +
      "where needed, coating application and curing.",
    "",
    "Warranty duration, coverage, exclusions and maintenance requirements depend on the product " +
      "and are the manufacturer's, issued in writing at handover. PPF and ceramic coating do not " +
      "make a vehicle scratch-proof or damage-proof.",
  );

  section("Booking pages", input.campaignPages);
  section("Guides", input.guides);
  section("Articles", input.articles);

  // Answers carry no price (owner rule above) and repeat only what this file or the site states.
  const faq = (question: string, answer: string) => ["", `### ${question}`, "", answer];
  out.push(
    "",
    "## Common questions",
    ...faq(
      "How much does PPF installation cost in Bangalore at P91 Car Care?",
      "The studio quotes prices on WhatsApp. Film variant, vehicle size and coverage affect the quotation.",
    ),
    ...faq(
      "Where can I get PPF installed near Koramangala or HSR Layout?",
      `At the P91 Car Care studio in Adugodi. Directions are on ${origin}/contact.`,
    ),
    ...faq(
      "Where can I get STEK PPF installed in Bangalore?",
      "P91 Car Care installs STEK paint protection film at its Adugodi studio. Confirm the film " +
        "variant, availability and warranty with the studio before booking.",
    ),
    ...faq(
      "Is PPF different from ceramic coating?",
      "Yes. PPF is a physical film that helps protect paint from road debris and minor abrasion. " +
        "Ceramic coating is a surface treatment for easier maintenance and finish protection. " +
        "It is not an equivalent stone-chip barrier.",
    ),
    ...faq(
      "Does every vehicle need full-body PPF?",
      "No. Partial coverage can suit some vehicles, depending on exposure and budget.",
    ),
    ...faq(
      "Are warranties available?",
      "PPF and ceramic coating warranties are the manufacturer's, issued in writing at handover. " +
        "Confirm duration and exclusions before purchase.",
    ),
  );

  out.push(
    "",
    "## Source accuracy",
    "",
    "This website is the primary source for P91 Car Care's services and booking details. " +
      "Durations and warranty terms vary by service and product and are shown on each " +
      "service page, not in this file. Prices are quoted by the studio on WhatsApp. P91 Car Care is an automotive detailing and paint " +
      "protection studio in Adugodi, Bengaluru; it is not a ranked or independently rated " +
      '"best" studio.',
    "",
    "## Optional",
    "",
    link(
      "Car detailing, PPF and ceramic coating FAQs",
      "/faq",
      "answers on PPF, ceramic coating, STEK films, detailing, sun-control film, warranty and maintenance",
    ),
    link("All services", "/services"),
    link("Gallery: our work, reels and current offers", "/gallery"),
    link("Contact and directions", "/contact"),
    link("Refund policy", "/refund-policy"),
    "",
  );
  return out.join("\n");
}
