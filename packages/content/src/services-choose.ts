/**
 * "Not sure where to start?" block on /services (23 Dec 2026).
 *
 * One list, two consumers: apps/admin/src/pages/services.tsx renders it and servicesListContent() in
 * crawlable-content.ts bakes the same text into the prerendered HTML, so the visible page and the raw HTML cannot
 * disagree. Used on /services only.
 *
 * SOURCING RULE. Every line restates wording this site already publishes, and links to the page that carries it:
 *   - paint protection film: "minor scratches, stone chips and road debris" (FAQ service card, /ppf);
 *   - ceramic coating: gloss, water repellency and easier washing (FAQ service card, /ceramic-coating/car);
 *   - bike ceramic coating: "the tank, fairings and painted panels" (/ceramic-coating/bike);
 *   - sun control film: "Heat and glare control, and windshield glass care" (service-hub-links.ts);
 *   - interior detailing: "Deep interior cleaning" (service-hub-links.ts).
 * No price, duration, warranty term or offer appears here, and none may be added without owner approval.
 */
export interface ServicesChooseItem {
  /** What the visitor wants to fix. */
  need: string;
  /** Anchor text: the page's subject. */
  label: string;
  href: string;
}

export const SERVICES_CHOOSE = {
  heading: "Not sure where to start?",
  intro: "Match what you want to fix to the guide that explains it.",
  items: [
    { need: "Stone chips, scratches and road debris on the paint", label: "Paint protection film in Bangalore", href: "/services/paint-protection-film-bangalore" },
    { need: "Water spots, dull gloss and paint that is hard to keep clean", label: "Ceramic coating in Bangalore", href: "/services/ceramic-coating-bangalore" },
    { need: "A motorcycle tank, fairings and painted panels", label: "Bike ceramic coating", href: "/ceramic-coating/bike" },
    { need: "Cabin heat and glare, or a windshield that needs care", label: "Sun control film and glass coating", href: "/services/glass-sun-control-film-bangalore" },
    { need: "A cabin that needs a deep clean", label: "Car interior detailing in Bangalore", href: "/services/interior-detailing-bangalore" },
  ] as ServicesChooseItem[],
  contact: {
    before: "Still not sure? ",
    link: { label: "Contact our team", href: "/contact" },
    after: " with your vehicle and what it needs.",
  },
};
