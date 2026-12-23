import { HOME_HERO_SECOND, type StaticSeoPage } from "./static-seo";
import type { SeoPage, SeoPageSection, SeoPageCta } from "./seo-pages";
import type { BlogPost } from "./blog-posts";
import type { LandingPage } from "./landing-pages";
import type { BrandPage } from "./brand-pages";
import { formatINR } from "./canonical-services";
import { ADDRESS_CONFIRMED, STREET_ADDRESS, POSTAL_CODE, PHONE } from "./local-business";
import { PRODUCT_BRANDS, SERVICES_COLUMNS, resourcesGuideLinks } from "./nav-menu";
import { BLOG_POSTS, BLOG_INDEX_H1, BLOG_INDEX_INTRO, BLOG_INDEX_TOPICS_HEADING, BLOG_INDEX_TOPICS, BLOG_INDEX_CLOSING } from "./blog-posts";
import { HOME_PACKAGE_LINKS } from "./home-package-links";
import { SERVICE_GUIDE_LINKS, SERVICE_PRICE_LINKS, type HubLink } from "./service-hub-links";
import { SERVICES_CHOOSE } from "./services-choose";
import { hubOptionLinks } from "./hub-option-links";
import { STUDIO_PHOTOS, REEL_CAPTIONS } from "./gallery-photos";
import {
  FAQ_HUB_GROUPS, FAQ_SERVICE_CARDS, FAQ_HUB_LAST_UPDATED_LABEL,
} from "./faq-page";
import { HOME_FAQS, HOME_FAQ_HEADING, HOME_ABOUT_H2 } from "./home-faq";
import { relatedLinksFor, type RelatedLink } from "./service-related-links";
import { formatServiceTime } from "./service-time";
import { withCeramicTiming } from "./ceramic-timing";
import { withoutPublicPrices } from "./public-price-scrub";
import { buildPpfPackages, studioTimeLine, type PpfCatalogueRow } from "./ppf-packages";
import { displayableIncludes, displayableFaqs, generalPackageFaqs, isWithheldClaim } from "./withheld-claims";
import { WARRANTY_BATCH_LINE, WARRANTY_HANDOVER_LINE, neutraliseWarrantyIssuer } from "./warranty-wording";
import { HOW_IT_WORKS, VISIT_STUDIO, REVIEWS_SECTION } from "./studio-sections-data";
import { VERIFIED_REVIEWS, GOOGLE_REVIEWS_URL, HOME_REVIEW_COUNT } from "./reviews";
import { relevantPosts, PPF_STATEMENT, LANDING_PHOTOS_HEADING } from "./landing-pages";
import { getBrandPage } from "./brand-pages";
import { PRODUCTS_HERO, PRODUCT_KIND, PRODUCT_CHOOSE, PRODUCTS_CHOOSE_HEADING, PRODUCTS_HELP_BEFORE, PRODUCTS_HELP_LINK, PRODUCTS_HELP_AFTER, PRODUCTS_HELP_HREF } from "./products-page-data";

/**
 * The page's real content as plain HTML, baked into the initial response inside
 * <div id="root">.
 *
 * ─────────────────────────────────────────────────────────────────────────────────────
 * THE PROBLEM. This is a client-rendered app. Every page used to arrive as
 * `<div id="root"></div>` — zero words, no <h1> — and only became readable after the
 * JavaScript ran. Google executes JavaScript; most AI answer engines' crawlers (and many
 * other bots) do not, so to them every page on the site was blank apart from its <title>.
 *
 * WHY THIS IS SAFE FOR THE APP. apps/admin/src/main.tsx mounts with createRoot(), not
 * hydrateRoot(). createRoot() replaces whatever is inside #root, so this markup is simply
 * discarded when React starts: there is no hydration step that could mismatch, and no
 * component, route, price or booking flow reads it.
 *
 * WHAT IT MAY CONTAIN — the same content the page renders, from the same source:
 *   - static pages: the h1/lede constants in lib/static-seo.ts (tested against the pages);
 *   - guides, blog posts, campaign pages: their content modules, the ones the pages render;
 *   - /service/:slug and /services: the service record from the database, per request.
 * Nothing is written here that the page does not show. No invented ratings, prices,
 * offers or claims; campaign pages carry no prices, because those load live from the
 * catalogue and a baked figure could disagree with checkout.
 *
 * Every string is HTML-escaped: service records are edited in the admin panel.
 * ─────────────────────────────────────────────────────────────────────────────────────
 */

export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const e = escapeHtml;

/** Marks the snapshot so tests and the SEO hook can recognise it. */
export const PRERENDER_ATTR = 'data-prerender="content"';

/**
 * The snapshot is for crawlers and other readers of the raw HTML, not for people, so it is taken
 * OUT OF THE LAYOUT and off screen (the standard visually-hidden pattern: still in the document,
 * still readable by anything that reads HTML, never painted).
 *
 * It used to be painted: pale grey text (#e5e7eb) on the site's white background, i.e. nearly
 * unreadable for the second or so before the app started, and then replaced by the real page. That
 * swap moved every element on the page and scored 0.17-0.27 Cumulative Layout Shift on /ppf, the
 * page the ads land on (Google rates above 0.1 as needing improvement). Hidden this way nothing
 * moves when the app takes over. The text is the same content the page renders, so it is not a
 * different page for crawlers; it is the same page without the wait for JavaScript.
 */
const WRAP_STYLE =
  "position:absolute;left:0;top:0;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;" +
  "clip:rect(0,0,0,0);clip-path:inset(50%);white-space:nowrap;border:0";

const PHONE_DISPLAY = "+91 74066 19191";

/**
 * Site-wide link block for the snapshot's footer. The live header's mega-menus and footer are
 * client-rendered, so a crawler that reads only the raw HTML saw 4 links per page and found most
 * service, guide and legal pages only through the sitemap (Search Console: 31 of 42 URLs "unknown to
 * Google"). Built from the SAME data the menus and footer render from (nav-menu.ts, blog-posts.ts),
 * so it cannot list a page the site does not have. The two car price pages (/ppf, /ceramic-coating/car)
 * are added by hand (2026-10-16): Search Console showed them "crawled, not indexed" with no raw-HTML
 * link from the home page, and they are the main conversion pages. The live menus are unchanged.
 */
function siteLinkBlock(): string {
  const group = (title: string, links: { label: string; href: string }[]) => {
    const seen = new Set<string>();
    const items = links
      .filter((l) => (seen.has(l.href) ? false : (seen.add(l.href), true)))
      .map((l) => `<li><a href="${e(l.href)}" style="color:#e5e7eb">${e(l.label)}</a></li>`)
      .join("");
    return `<h2>${e(title)}</h2><ul>${items}</ul>`;
  };
  return (
    `<nav aria-label="Site links">` +
    group("Services", [
      ...SERVICES_COLUMNS.flatMap((c) => c.links),
      { label: "All services", href: "/services" },
      { label: "Car PPF price in Bangalore", href: "/ppf" },
      { label: "Car ceramic coating price in Bangalore", href: "/ceramic-coating/car" },
      { label: "Bike ceramic coating price in Bangalore", href: "/ceramic-coating/bike" },
      { label: "Interior detailing overview", href: "/services/interior-detailing-bangalore" },
    ]) +
    group("Products", [
      ...PRODUCT_BRANDS.map((b) => ({ label: b.name, href: b.href })),
      { label: "All products", href: "/products" },
    ]) +
    group("Guides", [
      { label: "All guides", href: "/blog" },
      ...resourcesGuideLinks(),
      ...BLOG_POSTS.map((post) => ({ label: post.title, href: `/blog/${post.slug}` })),
    ]) +
    group("Company", [
      { label: "Gallery", href: "/gallery" },
      { label: "Contact", href: "/contact" },
      { label: "Terms", href: "/terms-conditions" },
      { label: "Privacy", href: "/privacy-policy" },
      { label: "Refunds", href: "/refund-policy" },
    ]) +
    `</nav>`
  );
}

const SITE_LINK_BLOCK = siteLinkBlock();

function shell(main: string): string {
  const address = ADDRESS_CONFIRMED
    ? `${e(STREET_ADDRESS)}, Bengaluru ${e(POSTAL_CODE)}`
    : "Bengaluru";
  return (
    `<div ${PRERENDER_ATTR} style="${WRAP_STYLE}">` +
    `<header><a href="/" style="color:#4ade80">P91 Car Care</a>` +
    `<nav aria-label="Main"> · <a href="/services" style="color:#e5e7eb">Services</a>` +
    ` · <a href="/blog" style="color:#e5e7eb">Blog</a>` +
    ` · <a href="/contact" style="color:#e5e7eb">Contact</a>` +
    ` · <a href="/faq" style="color:#e5e7eb">FAQs</a></nav></header>` +
    `<main>${main}</main>` +
    `<footer>${SITE_LINK_BLOCK}<p>P91 Car Care, ${address}, <a href="tel:${e(PHONE)}" style="color:#4ade80">${e(PHONE_DISPLAY)}</a></p></footer>` +
    `</div>`
  );
}

const h1 = (t: string) => `<h1>${e(t)}</h1>`;
const h2 = (t: string) => `<h2>${e(t)}</h2>`;
const p = (t: string) => `<p>${e(t)}</p>`;
const ul = (items: string[]) => (items.length ? `<ul>${items.map((i) => `<li>${e(i)}</li>`).join("")}</ul>` : "");

/**
 * Renders the tiny inline vocabulary blog copy uses on the live page
 * (components/redesign/rich-text.tsx: `**bold**` and `[label](/path)`) into real HTML here
 * too. Without this, an inline link like "[STEK](/products/stek)" was a real, clickable
 * internal link on the live page but showed up as literal bracket text — "[STEK](/products/stek)"
 * — to a crawler that does not run JavaScript, in the exact snapshot meant to carry internal
 * links to crawlers that do not. Same token regex as RichText, kept in sync deliberately
 * rather than imported: this module has no React dependency and stays that way.
 */
const RICH_TOKEN = /(\*\*[^*]+\*\*|\[[^\]]+\]\(\/[^)]*\))/g;
function richText(text: string): string {
  return text
    .split(RICH_TOKEN)
    .filter((part) => part !== "")
    .map((part) => {
      const bold = part.match(/^\*\*([^*]+)\*\*$/);
      if (bold) return `<strong>${e(bold[1])}</strong>`;
      const link = part.match(/^\[([^\]]+)\]\((\/[^)]*)\)$/);
      if (link) return `<a href="${e(link[2])}" style="color:#4ade80">${e(link[1])}</a>`;
      return e(part);
    })
    .join("");
}
const pRich = (t: string) => `<p>${richText(t)}</p>`;
const ulRich = (items: string[]) =>
  items.length ? `<ul>${items.map((i) => `<li>${richText(i)}</li>`).join("")}</ul>` : "";

function faqList(faqs: { question?: string | null; answer?: string | null }[]): string {
  const real = faqs.filter((f) => f?.question?.trim() && f?.answer?.trim());
  if (!real.length) return "";
  return real.map((f) => `<h3>${e(String(f.question).trim())}</h3><p>${e(neutraliseWarrantyIssuer(String(f.answer).trim()))}</p>`).join("");
}

const GREEN_LINK = 'style="color:#4ade80"';

/** "How it works", four steps. Same data the page renders (lib/studio-sections-data.ts). */
export function howItWorksContent(): string {
  return (
    p(HOW_IT_WORKS.label) +
    h2(HOW_IT_WORKS.title) +
    `<ol>${HOW_IT_WORKS.steps.map((st) => `<li><span>${e(st.n)}</span> <h3>${e(st.title)}</h3>${p(st.body)}</li>`).join("")}</ol>`
  );
}

/** "Visit the studio in Adugodi.": address and the four actions. Same data the page renders. */
export function visitStudioContent(title?: string): string {
  const v = VISIT_STUDIO;
  return (
    p(v.label) +
    h2(title ?? v.title) +
    `<address>${v.addressLines.map((l) => e(l)).join("<br>")}</address>` +
    `<p><a href="${e(v.callHref)}" ${GREEN_LINK}>${e(v.callLabel)}</a> · <a href="${e(v.whatsappHref)}" ${GREEN_LINK}>${e(v.whatsappLabel)}</a> · <a href="${e(v.directionsHref)}" ${GREEN_LINK}>${e(v.directionsLabel)}</a> · <a href="${e(v.hoursHref)}" ${GREEN_LINK}>${e(v.hoursLabel)}</a></p>`
  );
}

/** The verified Google reviews, word for word (lib/reviews.ts). Nothing is drawn while the list is empty. */
export function reviewsContent(): string {
  if (VERIFIED_REVIEWS.length === 0) return "";
  const items = VERIFIED_REVIEWS.slice(0, HOME_REVIEW_COUNT)
    .map((r) => `<li><blockquote><p>${e("\u201C" + r.text + "\u201D")}</p><footer><strong>${e(r.name)}</strong></footer></blockquote></li>`)
    .join("");
  return (
    p(REVIEWS_SECTION.label) +
    h2(REVIEWS_SECTION.title) +
    `<ul>${items}</ul>` +
    `<p><a href="${e(GOOGLE_REVIEWS_URL)}" ${GREEN_LINK}>${e(REVIEWS_SECTION.moreLabel)}</a></p>`
  );
}

/** Hand-written pages: their h1 and lede, as the page renders them. */
export function staticPageContent(page: StaticSeoPage): string {
  return shell(h1(page.h1) + (page.lede ? p(page.lede) : ""));
}

/** /products: the brand rows, the "Which one do you need?" list and the help line, as pages/products.tsx renders them. */
export function productsPageContent(page: StaticSeoPage): string {
  const rows = PRODUCT_BRANDS.map((b) => {
    const slug = b.href.split("/").pop() ?? "";
    return (
      p(PRODUCT_KIND[slug] ?? b.tagline) +
      `<h2><a href="${e(b.href)}" ${GREEN_LINK}>${e(b.name)}</a></h2>` +
      p(b.line) +
      ul(b.points) +
      `<p><a href="${e(b.href)}" ${GREEN_LINK}>About ${e(b.name)} →</a></p>`
    );
  }).join("");
  const choose = PRODUCT_CHOOSE.map(
    (c) => `<li>${p(c.need)}${p(c.answer)}<a href="${e(c.href)}" ${GREEN_LINK}>${e(c.label)} →</a></li>`,
  ).join("");
  return shell(
    p(PRODUCTS_HERO.label) +
      h1(page.h1) +
      p(PRODUCTS_HERO.lede) +
      rows +
      h2(PRODUCTS_CHOOSE_HEADING) +
      `<ul>${choose}</ul>` +
      `<p>${e(PRODUCTS_HELP_BEFORE)}<a href="${e(PRODUCTS_HELP_HREF)}" ${GREEN_LINK}>${e(PRODUCTS_HELP_LINK)}</a>${e(PRODUCTS_HELP_AFTER)}</p>` +
      p(WARRANTY_HANDOVER_LINE) +
      visitStudioContent(),
  );
}

/**
 * /contact — what contact.tsx shows without a database read: studio address, phone, WhatsApp, email,
 * GSTIN and directions. Opening hours are read live on the page, so they are not baked here.
 */
export function contactPageContent(page: StaticSeoPage): string {
  const link = (href: string, label: string, extra = "") =>
    `<a href="${e(href)}" style="color:#4ade80"${extra}>${e(label)}</a>`;
  return shell(
    h1(page.h1) +
      (page.lede ? p(page.lede) : "") +
      h2("Studio") +
      `<address><p>P91 Car Care<br>49, 13th Cross, Ayappa Garden<br>Adugodi<br>Bengaluru, Karnataka 560030<br>India</p>` +
      `<p>${link("tel:+917406619191", "+91 74066 19191")}</p></address>` +
      p("Trading as Plus Nine One Inc · GSTIN 29AMIPP3288M1Z6") +
      h2("Get in touch") +
      `<ul><li>${link("https://wa.me/917406619191", "WhatsApp us")}</li>` +
      `<li>${link("tel:+917406619191", "Call 74066 19191")}</li>` +
      `<li><!--email_off-->${link("mailto:info@p91carcare.com", "info@p91carcare.com")}<!--/email_off--></li></ul>` +
      h2("Find us") +
      `<ul><li>${link("https://www.google.com/maps/dir/?api=1&destination=P91+Car+Care+Adugodi+Bengaluru", "Get directions", ' rel="noopener noreferrer"')}</li>` +
      `<li>${link("https://www.google.com/maps/search/?api=1&query=P91+Car+Care+Adugodi+Bengaluru", "Open in Google Maps", ' rel="noopener noreferrer"')}</li></ul>`,
  );
}

/** /faq — heading, service links and every question, as faq.tsx renders them. */
export function faqPageContent(page: StaticSeoPage): string {
  const link = (href: string, label: string) => `<a href="${e(href)}" style="color:#4ade80">${e(label)}</a>`;
  return shell(
    h1(page.h1) +
      p(`Last updated ${FAQ_HUB_LAST_UPDATED_LABEL}`) +
      h2("Automotive protection solutions at P91 Car Care") +
      `<ul>${FAQ_SERVICE_CARDS.map((c) => `<li>${link(c.href, c.title)}: ${e(c.body)}</li>`).join("")}</ul>` +
      FAQ_HUB_GROUPS.map((g) => h2(g.heading) + faqList(g.items)).join(""),
  );
}

/**
 * "/" — the real homepage, not the generic h1+lede treatment every other simple page gets.
 *
 * SEO audit finding: the homepage's non-JS snapshot was the generic staticPageContent()
 * (h1 + one paragraph, ~47 words, 3 nav links) even though home.tsx is a long landing page
 * with several real sections and dozens of internal links — all invisible to a crawler
 * that does not execute JavaScript. Every sentence and link below is copied verbatim from
 * home.tsx (the "About", "What we do", "Why P91" and brand-grid sections) — nothing here
 * is new copy, a new claim, or a link the page does not already have.
 */
export function homePageContent(page: StaticSeoPage): string {
  // Exact hrefs and labels from the "02 / What we do" section of home.tsx.
  const whatWeDo = [
    { href: "/services/paint-protection-film-bangalore", name: "Paint Protection Film (PPF)", body: "Protect your vehicle against minor scratches, stone chips and everyday surface abrasion with STEK and P91 Paint Protection Film. Explore full-body and partial protection options based on your vehicle and driving requirements." },
    { href: "/services/ceramic-coating-bangalore", name: "Ceramic Coating", body: "Enhance your vehicle's gloss, water repellency and ease of maintenance with professional Nasiol ceramic coating solutions." },
    { href: "/services/interior-detailing-bangalore", name: "Interior Detailing", body: "Refresh your vehicle's cabin with professional interior cleaning and rejuvenation treatments." },
    { href: "/service/exterior-detailing-hard-water-new", name: "Exterior Detailing", body: "Restore your vehicle's appearance with paint care, polishing and surface restoration treatments based on its condition." },
    { href: "/services/glass-sun-control-film-bangalore", name: "Glass and Windshield Care", body: "Explore windshield polishing, glass coatings and automotive sun-control solutions, subject to applicable vehicle regulations." },
  ];
  // Exact captions and hrefs from the "03 / Real work" gallery grid — every card links to
  // /gallery, same as the page.
  const realWork = [
    "Range Rover Evoque · P91 Premium PPF",
    "PPF fitting",
    "Toyota Vellfire · STEK PPF",
    "Nissan GT-R · STEK PPF",
    "Innova Hycross · STEK PPF",
  ];
  // Same PRODUCT_BRANDS data home.tsx's brand grid renders from, so the two can never
  // disagree (nav-menu.ts is also what the header's Products menu and the /products page use).
  const brands = PRODUCT_BRANDS.map(
    (b) =>
      `<h3>${e(b.name)}</h3>${p(b.line)}${ul(b.points)}` +
      `<p><a href="${e(b.href)}" style="color:#4ade80">Explore ${e(b.name)} →</a></p>`,
  ).join("");

  return shell(
    h1(page.h1) +
      (page.lede ? p(page.lede) : "") +
      p(HOME_HERO_SECOND) +
      ul(["Same-day slots", "Warranty on coatings", "Adugodi, Bangalore"]) +
      p("Films and coatings we fit") +
      ul(PRODUCT_BRANDS.map((b) => b.name)) +
      p("01 / About P91") +
      h2(HOME_ABOUT_H2) +
      p(
        "Bangalore's traffic, road debris, dust, hard water and changing weather can gradually affect your vehicle's paint and appearance. " +
          "Choosing the right protection and maintenance solutions can help preserve its finish.",
      ) +
      p(
        "P91 Car Care brings together professional workmanship, established automotive protection products and transparent warranty information to help customers make informed decisions.",
      ) +
      `<p><a href="/contact" ${GREEN_LINK}>Find the studio →</a></p>` +
      p("02 / What we do") +
      h2("Our Car Protection and Detailing Services") +
      `<ul>${whatWeDo.map((s) => `<li><a href="${e(s.href)}" ${GREEN_LINK}>${e(s.name)}</a>: ${e(s.body)}</li>`).join("")}</ul>` +
      p("Popular packages") +
      `<ul>${HOME_PACKAGE_LINKS.map((l) => `<li><a href="${e(l.href)}" ${GREEN_LINK}>${e(l.label)}</a></li>`).join("")}</ul>` +
      `<p><a href="/services" ${GREEN_LINK}>Explore services →</a></p>` +
      p("03 / Real work") +
      h2("Real work, from our studio.") +
      `<ul>${realWork.map((caption) => `<li><a href="/gallery" ${GREEN_LINK}>${e(caption)}</a></li>`).join("")}</ul>` +
      `<p><a href="/gallery" ${GREEN_LINK}>See all our work →</a></p>` +
      howItWorksContent() +
      reviewsContent() +
      p("04 / Why P91") +
      h2("Why Choose P91 Car Care?") +
      ul([
        "Established automotive protection brands, including STEK, Nasiol and P91 Premium PPF.",
        "Professional surface preparation and installation procedures.",
        "Transparent, vehicle-specific package options.",
        "Written warranty terms for PPF and ceramic coating installations.",
        "Previous installation projects available for customers to explore.",
        "Convenient studio location in Adugodi, Bangalore.",
      ]) +
      h2("Trusted Products. Professional Application.") +
      p("The quality of automotive protection depends on both the product and its installation. Our approach focuses on selecting suitable products, preparing the vehicle correctly and inspecting the finish before handover.") +
      p("Explore our previous work featuring vehicles such as the Toyota Vellfire, Nissan GT-R, Range Rover Evoque and Toyota Innova Hycross.") +
      p("The brands behind our work") +
      brands +
      p(`${WARRANTY_HANDOVER_LINE} ${WARRANTY_BATCH_LINE}`) +
      h2("Car Detailing Near Koramangala, HSR Layout and Shanti Nagar") +
      p("Located in Adugodi, P91 Car Care serves vehicle owners from Koramangala, HSR Layout, Shanti Nagar, BTM Layout, Jayanagar and other areas of Bengaluru.") +
      p("Whether you have recently purchased a new car or want to restore the appearance of your existing vehicle, our team can help you select a suitable protection package.") +
      p("Questions") +
      h2(HOME_FAQ_HEADING) +
      faqList(HOME_FAQS.map((f) => ({ question: f.question, answer: f.answer }))) +
      `<p>More answers on PPF, ceramic coating, detailing and warranties are in our full <a href="/faq" ${GREEN_LINK}>FAQ</a>.</p>` +
      h2("Guides from the studio") +
      `<ul>${BLOG_POSTS.slice(0, 3).map((post) => `<li><a href="/blog/${e(post.slug)}" ${GREEN_LINK}>${e(post.title)}</a> ${e(post.excerpt ?? "")}</li>`).join("")}</ul>` +
      visitStudioContent("Visit P91 Car Care") +
      h2("Protect Your Car. Preserve Its Finish.") +
      p("Book your car care appointment today."),
  );
}

/**
 * Titles of the catalogue rows the guide pages list, for the "all options" links below. The
 * guide pages are baked at build time with no database, so the names are listed here; a slug
 * missing from this map is simply not linked in the snapshot (the live page links every row
 * that exists). Keep in step with the service titles in the admin panel.
 */
const GUIDE_OPTION_TITLES: Record<string, string> = {
  "1-year-ceramic-coating": "1 Year Ceramic Coating",
  "1-year-bike-ceramic-coating": "1 Year Bike Ceramic Coating",
  "windshield-glass-coating-new": "Windshield Glass Coating",
  "windshield-glass-polishing": "Windshield Glass Polishing",
  "ppf-hatchback": "P91 PPF Basic - Hatchback",
  "ppf-sedan": "P91 PPF Basic - Sedan",
  "ppf-suv": "P91 PPF Basic - SUV",
  "ppf-premium-hatchback": "P91 PPF Premium - Hatchback",
  "ppf-premium-sedan": "P91 PPF Premium - Sedan",
  "ppf-premium-suv": "P91 PPF Premium - SUV",
  "interior-detailing-service": "Interior Rejuvenation Service",
};

/** One written section (heading, paragraphs, bullets, sub-headings, links) as plain HTML. */
function guideSectionHtml(sec: SeoPageSection): string {
  return (
    h2(sec.heading) +
    (sec.paragraphs || []).map(p).join("") +
    ul(sec.bullets || []) +
    (sec.closing || []).map(p).join("") +
    (sec.subsections || []).map((sub) => `<h3>${e(sub.heading)}</h3>${p(sub.body)}${ul(sub.bullets || [])}${sub.note ? p(sub.note) : ""}`).join("") +
    ((sec.links || []).length
      ? `<p>${sec.links!.map((l) => `<a href="${e(l.href)}" style="color:#4ade80">${e(l.label)}</a>`).join(" · ")}</p>`
      : "")
  );
}

/** The closing call to action as plain HTML. In-page "#" links are left out: they point at nothing a crawler can open. */
function guideCtaHtml(cta: SeoPageCta): string {
  const links = cta.buttons.filter((b) => !b.href.startsWith("#"));
  return (
    h2(cta.heading) +
    cta.paragraphs.map(p).join("") +
    p("Call or WhatsApp: +91 74066 19191") +
    (links.length ? `<ul>${links.map((b) => `<li><a href="${e(b.href)}" style="color:#4ade80">${e(b.label)}</a></li>`).join("")}</ul>` : "")
  );
}

/** /services/:slug — the local guide pages (lib/seo-pages.ts). */
export function seoGuideContent(page: SeoPage): string {
  const ctx = page.context;
  // Canonical targets (six PPF rows -> one /ppf link; ceramic rows -> their landing pages): lib/hub-option-links.ts.
  const options = hubOptionLinks(
    (page.priceServiceSlugs || []).filter((slug) => GUIDE_OPTION_TITLES[slug]).map((slug) => ({ slug, title: GUIDE_OPTION_TITLES[slug] })),
    page.bookHref ? page.bookLabel : undefined,
  )
    .map((o) => `<li><a href="${e(o.href)}" style="color:#4ade80">${e(o.label)}</a></li>`)
    .join("");
  const sectionHtml = guideSectionHtml;
  const cta = page.closingCta;
  return shell(
    h1(page.h1) +
      p(page.lede) +
      (page.ledeExtra || []).map(p).join("") +
      // A page with its own sections lists its "why choose" bullets there, so the short list is not repeated.
      (page.sections ? "" : h2("What the service includes") + ul(page.includes || [])) +
      sectionHtml(ctx) +
      (page.sections || []).map(sectionHtml).join("") +
      (options ? h2(`All ${page.crumb} options`) + `<ul>${options}</ul>` : "") +
      (page.faqs?.length ? h2("Frequently Asked Questions") + faqList(page.faqs) : "") +
      (cta ? guideCtaHtml(cta) : "") +
      howItWorksContent() +
      visitStudioContent(),
  );
}

/** /blog/:slug — the article text. Carousels are images; their prose is in the body. */
export function blogPostContent(post: BlogPost): string {
  const body = post.body
    .map((b) => {
      switch (b.type) {
        case "h2": return h2(b.text);
        case "h3": return `<h3>${e(b.text)}</h3>`;
        case "p": return pRich(b.text);
        case "ul": return ulRich(b.items);
        case "faq": return b.items.map((f) => `<h3>${e(f.q)}</h3>${p(f.a)}`).join("");
        case "ol": return `<ol>${b.items.map((i) => `<li>${richText(i)}</li>`).join("")}</ol>`;
        case "table":
          return (
            `<table><caption>${e(b.caption)}</caption><thead><tr>${b.head.map((h) => `<th scope="col">${e(h)}</th>`).join("")}</tr></thead><tbody>` +
            b.rows
              .map((r) => `<tr>${r.map((c, j) => (j === 0 ? `<th scope="row">${richText(c)}</th>` : `<td>${richText(c)}</td>`)).join("")}</tr>`)
              .join("") +
            "</tbody></table>"
          );
        case "contact":
          return `<address><p>${e(b.address)}</p><p><a href="${e(b.phoneHref)}" style="color:#4ade80">${e(b.phone)}</a></p><p><a href="${e(b.bookHref)}" style="color:#4ade80">${e(b.bookLabel)}</a></p></address>`;
        case "cta": return p(b.text);
        default: return "";
      }
    })
    .join("");
  return shell(
    `<article>${h1(post.title)}<p><time datetime="${e(post.date)}">${e(post.date)}</time></p>${p(post.lede)}${body}</article>`,
  );
}

/** /blog and /blog/category/:slug — the listing, as the page words it. */
export function blogListContent(posts: BlogPost[], category?: string): string {
  const heading = category ? `${category} guides` : BLOG_INDEX_H1;
  const intro = category
    ? p(`Everything we have written on ${category.toLowerCase()}, for Bangalore conditions.`)
    : BLOG_INDEX_INTRO.map(p).join("");
  const items = posts
    .map((post) => `<li><a href="/blog/${e(post.slug)}" style="color:#4ade80">${e(post.title)}</a>: ${e(post.excerpt)}</li>`)
    .join("");
  const topics = category
    ? ""
    : h2(BLOG_INDEX_TOPICS_HEADING) +
      BLOG_INDEX_TOPICS.map((t) => `<h3>${e(t.heading)}</h3>${p(t.body)}`).join("") +
      p(BLOG_INDEX_CLOSING);
  return shell(h1(heading) + intro + `<ul>${items}</ul>` + topics);
}

/** /ppf, /ceramic-coating/car, /ceramic-coating/bike — no prices (they load live). */
export function landingPageContent(page: LandingPage): string {
  const benefits = (page.benefits || []).map((b) => `<h3>${e(b.title)}</h3>${p(b.body)}`).join("");
  // Steps that depend on the live booking offer ("free during the current offer") are left
  // out: the offer switches on and off without a deploy, and HTML baked at build time is
  // cached by search engines — it must not keep advertising an offer that has ended.
  const stableSteps = (page.howItWorks || []).filter((s) => !/\boffer\b/i.test(s));
  const steps = stableSteps.length
    ? h2("How it works") + `<ol>${stableSteps.map((s) => `<li>${e(s)}</li>`).join("")}</ol>`
    : "";
  const related = page.related?.length
    ? `<ul>${page.related.map((r) => `<li><a href="${e(r.href)}" style="color:#4ade80">${e(r.label)}</a></li>`).join("")}</ul>`
    : "";
  const posts = relevantPosts(page, 3);
  const learn = posts.length
    ? h2("Learn more about vehicle protection") +
      `<ul>${posts.map((post) => `<li><a href="/blog/${e(post.slug)}" style="color:#4ade80">${e(post.title)}</a> ${e(post.excerpt ?? "")}</li>`).join("")}</ul>`
    : "";
  const own = page.contentSections || [];
  const ownCta = page.closingCta;
  return shell(
    h1(page.h1) +
      p(page.lede) +
      (benefits ? h2(page.benefitsHeading) + benefits : "") +
      own.map(guideSectionHtml).join("") +
      (page.contentFaqs?.length ? h2("Frequently Asked Questions") + faqList(page.contentFaqs) : "") +
      (ownCta ? guideCtaHtml(ownCta) : "") +
      (page.packageComparison ? h2(PPF_STATEMENT.heading) + p(PPF_STATEMENT.body) : "") +
      steps +
      h2(LANDING_PHOTOS_HEADING) +
      p(`${WARRANTY_HANDOVER_LINE} ${WARRANTY_BATCH_LINE}`) +
      learn +
      related,
  );
}

/**
 * /products/:brand — the three brand pages. Same fields brand-page.tsx renders, from the same module.
 * These routes have no database record, so the content is baked at build time like the guides.
 */
export function brandPageContent(page: BrandPage): string {
  const fits = page.fits.length
    ? h2("What we fit") +
      `<ul>${page.fits.map((f) => `<li><a href="${e(f.href)}" style="color:#4ade80">${e(f.name)}</a>: ${e(f.note)}</li>`).join("")}</ul>`
    : "";
  const benefits = (page.benefits || []).map((b) => `<h3>${e(b.title)}</h3>${p(b.body)}`).join("");
  const official = page.official
    ? `<p><a href="${e(page.official.href)}" style="color:#4ade80" rel="noopener noreferrer">${e(page.official.label)}</a></p>`
    : "";
  return shell(
    h1(page.name) +
      p(page.line) +
      (page.about || []).map(p).join("") +
      fits +
      (benefits ? h2("Why it matters") + benefits : "") +
      `<p><a href="${e(page.book.href)}" style="color:#4ade80">${e(page.book.label)}</a></p>` +
      official,
  );
}

/** The subset of a service record the crawlable content needs. */
export interface CrawlableService {
  title?: string | null;
  slug: string;
  /** Minutes, as stored; formatted by formatServiceTime() exactly as the page does. */
  duration?: number | string | null;
  durationText?: string | null;
  description?: string | null;
  price?: string | number | null;
  originalPrice?: string | number | null;
  whatIncluded?: string[] | null;
  whyChoose?: string | null;
  process?: { title?: string | null; description?: string | null }[] | null;
  faq?: { question?: string | null; answer?: string | null }[] | null;
}

/** A sub-heading and a list of descriptive links, or "" when there are no links. */
const linkList = (heading: string, links: RelatedLink[]) =>
  links.length
    ? `<h3>${e(heading)}</h3><ul>${links.map((l) => `<li><a href="${e(l.href)}" style="color:#4ade80">${e(l.label)}</a></li>`).join("")}</ul>`
    : "";

const cleanItem = (item: string) => String(item).replace(/^\s*[✓✔]\s*/, "").trim();

/**
 * /service/:slug — from the live record. The price is the record's own price, which is
 * what the page's offer card shows; the booking fee is NOT stated because it depends on
 * the live offer state and could disagree with checkout.
 */
export function servicePageContent(rawService: CrawlableService): string {
  const service = withoutPublicPrices(withCeramicTiming(rawService));
  const title = String(service.title || "").trim();
  // Owner rule (26 Nov 2026): no price on any public page, so the record's price is not printed.
  const included = Array.from(new Set((service.whatIncluded || []).map(cleanItem).filter(Boolean)));
  const faqs = faqList(service.faq || []);
  const why = String(service.whyChoose || "").trim();
  const steps = (service.process || []).filter((s) => s?.title?.trim());
  // Same figure the page's offer card prints ("About 4 hrs"), from the same function. Omitted when
  // the record has no plausible duration, exactly as the page omits it.
  const time = formatServiceTime({
    slug: service.slug,
    duration: service.duration ?? undefined,
    durationText: service.durationText,
  });
  const timeLine = time ? p(`Time at the studio: about ${time}.`) : "";
  // Related guides, brands and articles (lib/service-related-links.ts): the links the page shows.
  const related = relatedLinksFor(service.slug);
  const relatedHtml = related
    ? h2("Related guides, products and reading") +
      linkList("Related services", related.guides) +
      linkList("Products and brands", related.products) +
      linkList("Guides from the studio", related.posts)
    : "";
  return shell(
    h1(title) +
      (service.description ? p(String(service.description).trim()) : "") +
      timeLine +
      (included.length ? h2("What's Included") + ul(included) : "") +
      (why ? h2(`Why ${title}`) + p(why) + h2("Why choose P91 in Adugodi?") + p((why.match(/^[sS]*?[.!?](?=s|$)/) || [why])[0].trim()) : "") +
      (steps.length
        ? h2("How we do it") +
          ul(steps.map((s) => (s.description?.trim() ? `${s.title!.trim()}: ${s.description.trim()}` : s.title!.trim())))
        : "") +
      (faqs ? h2(`${title} in Adugodi, Bangalore: FAQs`) + faqs : "") +
      relatedHtml +
      visitStudioContent(),
  );
}

/**
 * Extra sections for the campaign pages (/ppf, /ceramic-coating/*), from the live catalogue row the
 * page itself shows by default. The build has no database, so landingPageContent() cannot carry these;
 * the server adds them per request. Same record, same text as the rendered page — nothing invented,
 * and no price (it loads live). Returns "" when the record has nothing to add.
 */
export function landingServiceExtras(rawService: CrawlableService, opts: { general?: boolean } = {}): string {
  const service = withoutPublicPrices(withCeramicTiming(rawService));
  const title = String(service.title || "").trim();
  // general: the page sells several packages (/ppf). Its default row is one package (the hatchback), so that row's
  // "Why <package>", includes list and process are left out, and only the FAQs true of every package are kept.
  // The page itself never rendered those three sections, so this also brings the server HTML back in line with it.
  const general = opts.general === true;
  // Landing pages withhold unconfirmed claims (lib/withheld-claims.ts): the includes list, the FAQ and the text below
  // are filtered by the same rule the visible page uses, so the server HTML cannot say more than the page does.
  const included = general ? [] : Array.from(new Set(displayableIncludes(service.whatIncluded || []).map(cleanItem).filter(Boolean)));
  const whyRaw = general ? "" : String(service.whyChoose || "").trim();
  const why = isWithheldClaim(whyRaw) ? "" : whyRaw;
  const steps = general ? [] : (service.process || []).filter((s) => s?.title?.trim());
  const faqs = faqList(displayableFaqs(general ? generalPackageFaqs(service.faq || []) : service.faq || []));
  return (
    (why ? h2(`Why ${title}`) + p(why) : "") +
    (included.length ? h2("What's included") + ul(included) : "") +
    (steps.length
      ? h2("How the job works") +
        ul(steps.map((s) => (s.description?.trim() ? `${s.title!.trim()}: ${s.description.trim()}` : s.title!.trim())))
      : "") +
    (faqs ? h2("Frequently asked questions") + faqs : "")
  );
}

/**
 * The Basic and Premium PPF packages for /ppf as plain HTML, so every price and the two warranty terms
 * are in the first response and not only after a click. Built by the same function the page renders
 * (ppf-packages.ts) from the live catalogue rows; empty when no row exists.
 */
export function ppfPackagesContent(rows: ReadonlyArray<PpfCatalogueRow> | null | undefined): string {
  const tiers = buildPpfPackages(rows);
  if (!tiers) return "";
  const h3 = (t: string) => `<h3>${e(t)}</h3>`;
  const sections = tiers
    .map((tier) => {
      const heading = tier.warrantyYears ? `${tier.label}: ${tier.warrantyYears}-year warranty` : tier.label;
      const cards = tier.cards
        .map((c) => {
          const time = tier.sharedStudioTime ? null : studioTimeLine(c.studioTime);
          return `<li>${e(c.bodyLabel)} (${e(c.examples)}): ${e(c.title)}${time ? `. ${e(time)}` : ""}</li>`;
        })
        .join("");
      const shared = studioTimeLine(tier.sharedStudioTime);
      return (
        h3(heading) +
        (tier.includes.length ? `<p>Includes:</p>` + ul(tier.includes) : "") +
        `<ul>${cards}</ul>` +
        (shared ? p(shared) : "")
      );
    })
    .join("");
  return h2("Choose your PPF package") + sections + p(WARRANTY_HANDOVER_LINE);
}

/** FAQPage JSON-LD for a catalogue row, or null when it has no complete question and answer. */
export function faqPageSchema(faq: CrawlableService["faq"]): Record<string, unknown> | null {
  const real = (faq || []).filter((f) => f?.question?.trim() && f?.answer?.trim());
  if (!real.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: real.map((f) => ({
      "@type": "Question",
      name: String(f.question).trim(),
      acceptedAnswer: { "@type": "Answer", text: neutraliseWarrantyIssuer(String(f.answer).trim()) },
    })),
  };
}

/** /services — the heading and intro the page renders, then every active service. */
export function servicesListContent(page: StaticSeoPage, services: CrawlableService[]): string {
  const items = services
    .filter((s) => s.slug && String(s.title || "").trim())
    .map((s) => {
      const blurb = String(withoutPublicPrices({ slug: s.slug, description: String(s.description || "").trim() }).description || "");
      return `<li><a href="/service/${e(s.slug)}" style="color:#4ade80">${e(String(s.title).trim())}</a>${blurb ? `<p>${e(blurb)}</p>` : ""}</li>`;
    })
    .join("");
  return shell(
    h1(page.h1) +
      (page.lede ? p(page.lede) : "") +
      (items ? `<ul>${items}</ul>` : "") +
      hubLinkSection("Service guides", SERVICE_GUIDE_LINKS) +
      hubLinkSection("Quotes and booking", SERVICE_PRICE_LINKS) +
      servicesChooseContent() +
      howItWorksContent() +
      visitStudioContent(),
  );
}

/** "Not sure where to start?" on /services: the same list services.tsx renders (services-choose.ts). */
function servicesChooseContent(): string {
  const c = SERVICES_CHOOSE;
  return (
    h2(c.heading) +
    p(c.intro) +
    `<ul>${c.items.map((i) => `<li>${e(i.need)}: <a href="${e(i.href)}" style="color:#4ade80">${e(i.label)}</a></li>`).join("")}</ul>` +
    `<p>${e(c.contact.before)}<a href="${e(c.contact.link.href)}" style="color:#4ade80">${e(c.contact.link.label)}</a>${e(c.contact.after)}</p>`
  );
}

/** A titled list of descriptive links (anchor = the page's subject, then a one-line note). */
export function hubLinkSection(title: string, links: HubLink[]): string {
  return (
    h2(title) +
    `<ul>${links.map((l) => `<li><a href="${e(l.href)}" style="color:#4ade80">${e(l.label)}</a>: ${e(l.note)}</li>`).join("")}</ul>`
  );
}

/** /gallery — the page's heading, the real studio photographs with their alt text, and links to the services. */
export function galleryPageContent(page: StaticSeoPage): string {
  const figures = STUDIO_PHOTOS.map(
    (p) => `<figure><img src="${e(p.src)}" alt="${e(p.alt)}" width="720" height="900" loading="lazy"><figcaption>${e(p.tag)}</figcaption></figure>`,
  ).join("");
  return shell(
    h1(page.h1) +
      (page.lede ? p(page.lede) : "") +
      p("Real cars and footage from the studio floor in Adugodi. Follow @p91carcare for the next one.") +
      h2("Inside the studio") +
      p("Cars we have finished, and the work behind them.") +
      figures +
      h2("Watch the work") +
      p("From our reels. Plays as you scroll, no sound.") +
      `<ul>${REEL_CAPTIONS.map((r) => `<li>${e(r.label)}: ${e(r.note)}</li>`).join("")}</ul>` +
      h2("What we post") +
      p("The guides we publish on Instagram. Tap one to flip through every slide.") +
      hubLinkSection("The services behind this work", [...SERVICE_GUIDE_LINKS, ...SERVICE_PRICE_LINKS]) +
      h2("Want your car in here next?") +
      `<p><a href="/services" ${GREEN_LINK}>See services and book</a> · <a href="https://wa.me/917406619191" ${GREEN_LINK}>WhatsApp us</a></p>`,
  );
}

/**
 * Put content into the empty root of an HTML shell. Returns the HTML unchanged when the
 * shell has no empty root (so a changed index.html fails loudly in the prerender's own
 * output checks instead of being silently mangled here).
 */
export function injectRootContent(html: string, content: string): string {
  return html.replace(/<div id="root"><\/div>/, `<div id="root">${content}</div>`);
}
