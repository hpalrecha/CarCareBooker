/**
 * Content for the four local-intent SEO landing pages.
 *
 * These target the searches a Bangalore customer actually types — "ceramic coating
 * bangalore", "ppf adugodi" — which the per-service pages at /service/:slug cannot
 * rank for on their own, because they are named after catalogue rows rather than intent.
 *
 * ADDITIVE. Nothing here replaces or redirects /service/:slug. Those 17 URLs are indexed
 * and stay exactly as they are; these live alongside at /services/:slug.
 *
 * THE PRICE RULE. No price appears in this file. Each page names the catalogue SLUGS it
 * covers, and the page component reads price, originalPrice and image from
 * GET /api/services at render time. The prototype's own version of these pages carried a
 * disclaimer — "figures shown are sample data, live pricing comes from the services
 * database" — and its sample figures were wrong (ceramic coating at ₹14,999 against a
 * real ₹5,999). Naming slugs rather than numbers makes that class of error impossible.
 *
 * The prose is the prototype's, carried over so the layouts are complete. It states no
 * price, no availability and no offer.
 */

export interface SeoPageSection {
  heading: string;
  /** Rendered as <p> elements in order. */
  paragraphs?: string[];
  /** Rendered as a <ul>. */
  bullets?: string[];
  /** Paragraphs shown after the bullets. */
  closing?: string[];
  /** Rendered as <h3> + paragraph pairs, after the paragraphs. */
  subsections?: { heading: string; body: string; bullets?: string[]; note?: string }[];
  /** Plain internal links shown at the foot of the section. */
  links?: { label: string; href: string }[];
}

/** The closing call to action: a heading, a line or two and a row of links. */
export interface SeoPageCta {
  heading: string;
  paragraphs: string[];
  buttons: { label: string; href: string }[];
}

export interface SeoPageFaq {
  question: string;
  answer: string;
}

export interface SeoPage {
  /** URL segment: /services/<slug> */
  slug: string;
  /** Single <h1>. */
  h1: string;
  lede: string;
  /** Further paragraphs under the lede in the hero. */
  ledeExtra?: string[];
  /** <title>, kept under 60 characters. */
  title: string;
  /** <meta name="description">, kept under 160 characters. */
  description: string;
  /** Breadcrumb leaf label. */
  crumb: string;
  /**
   * Catalogue slug whose photograph illustrates the page, and whose record backs the
   * Service schema. Must exist in /api/services.
   */
  primaryServiceSlug: string;
  /** Catalogue slugs shown in the Prices table, in display order. */
  priceServiceSlugs: string[];
  /** What the customer gets — the prototype's list. */
  includes: string[];
  /** The local-context section that gives the page its reason to rank. */
  context: SeoPageSection;
  /** Further sections, shown between the context block and the FAQ. */
  sections?: SeoPageSection[];
  faqs: SeoPageFaq[];
  /** Shown after the FAQ. */
  closingCta?: SeoPageCta;
  /**
   * Conversion page this guide should send a ready-to-book reader to.
   *
   * These pages serve the INFORMATIONAL intent ("what is ceramic coating"); the campaign
   * landing pages serve the transactional one ("what does it cost, book it"). Without
   * this the CTA dropped the reader on the generic catalogue, and the landing pages had
   * no inbound internal links at all.
   *
   * Set ONLY where the mapping is unambiguous. It is derived from primaryServiceSlug,
   * not guessed: the ceramic guide s primary service is the CAR record, so it points at
   * the car page. Pages without an obvious single destination leave this unset and keep
   * the existing /services CTA.
   */
  bookHref?: string;

  /** Anchor text for the link to bookHref. Both are needed for the link to render. */
  bookLabel?: string;

  /** Slugs of the other SEO pages linked at the foot. */
  related: string[];
}

export const SEO_PAGES: SeoPage[] = [
  {
    slug: "ceramic-coating-bangalore",
    h1: "Professional Ceramic Coating in Bangalore",
    title: "Ceramic Coating in Bangalore | Nasiol Ceramic Coating | P91",
    description:
      "Professional ceramic coating in Bangalore for cars and motorcycles. Enhance gloss, water repellency and paint maintenance at P91 Car Care, Adugodi.",
    crumb: "Ceramic coating",
    lede:
      "Enhance your vehicle's appearance and make everyday maintenance easier with professional ceramic coating at P91 Car Care, Adugodi, Bengaluru.",
    ledeExtra: [
      "We offer Nasiol ceramic coating solutions for car and motorcycle owners looking for enhanced gloss, hydrophobic surface properties and long-term paint maintenance.",
    ],
    primaryServiceSlug: "1-year-ceramic-coating",
    bookHref: "/ceramic-coating/car",
    bookLabel: "Explore car ceramic coating pricing and booking",
    priceServiceSlugs: [
      "1-year-ceramic-coating",
      "1-year-bike-ceramic-coating",
      "windshield-glass-coating-new",
    ],
    includes: [
      "Professional vehicle assessment and preparation.",
      "Nasiol ceramic coating products.",
      "Paint correction options based on vehicle condition.",
    ],
    context: {
      heading: "What Is Ceramic Coating?",
      paragraphs: [
        "Ceramic coating is a protective surface treatment applied to properly prepared automotive paint. It creates a protective layer designed to improve surface properties, enhance appearance and simplify routine cleaning. Unlike conventional waxing, ceramic coating is designed to provide more durable surface protection when correctly applied and maintained.",
      ],
    },
    sections: [
      {
        heading: "Benefits of Ceramic Coating",
        bullets: [
          "Enhanced paint gloss and depth.",
          "Improved water repellency.",
          "Easier routine washing and maintenance.",
          "Resistance to certain environmental contaminants.",
          "Reduced adhesion of dirt and grime.",
          "Improved surface appearance.",
        ],
        closing: ["Ceramic coating does not make a vehicle scratch-proof or immune to stone chips and water spots."],
      },
      {
        heading: "Why Ceramic Coating Is Useful in Bangalore",
        paragraphs: [
          "Bangalore's changing weather, road dust, outdoor parking and hard water can gradually affect your vehicle's appearance. Hard water deposits may leave mineral marks, particularly when water is allowed to dry on the vehicle. Ceramic coating helps improve water repellency and makes routine cleaning easier. Regular maintenance and proper drying remain important.",
        ],
      },
      {
        heading: "Nasiol Ceramic Coating at P91 Car Care",
        paragraphs: [
          "Our team assesses your vehicle's condition and discusses suitable Nasiol coating options, preparation requirements and applicable warranty terms before application.",
        ],
      },
      {
        heading: "Our Ceramic Coating Process",
        subsections: [
          { heading: "Vehicle Inspection", body: "We inspect the paint condition to identify surface contamination, swirl marks and areas requiring preparation." },
          { heading: "Cleaning and Decontamination", body: "The vehicle is thoroughly cleaned to remove surface dirt and bonded contaminants." },
          { heading: "Paint Correction", body: "Where required and included in the selected package, machine polishing helps reduce suitable surface imperfections and improve paint clarity." },
          { heading: "Surface Preparation", body: "The paint is prepared to support proper coating application." },
          { heading: "Ceramic Coating Application", body: "The selected coating is applied panel by panel according to the product's application requirements." },
          { heading: "Curing and Final Inspection", body: "The coating is allowed to cure under suitable conditions before final inspection and vehicle handover." },
        ],
      },
      {
        heading: "Ceramic Coating Packages for Cars and Bikes",
        paragraphs: [
          "P91 Car Care offers ceramic coating services for hatchbacks, sedans, SUVs, luxury vehicles and motorcycles. Explore our available one-year ceramic coating packages for cars and motorcycles. Current prices and package inclusions are available through our online booking system.",
        ],
        links: [
          { label: "Ceramic coating for cars", href: "/ceramic-coating/car" },
          { label: "Ceramic coating for bikes", href: "/ceramic-coating/bike" },
        ],
      },
      {
        heading: "Ceramic Coating vs Paint Protection Film",
        paragraphs: [
          "Ceramic coating is primarily suitable for enhanced gloss, water repellency and easier maintenance. Paint Protection Film provides a physical protective layer designed to help reduce certain stone-chip and scratch damage. Our team can help you select appropriate protection.",
        ],
        links: [{ label: "Paint Protection Film in Bangalore", href: "/services/paint-protection-film-bangalore" }],
      },
      {
        heading: "Why Choose P91 Car Care for Ceramic Coating?",
        bullets: [
          "Professional vehicle assessment and preparation.",
          "Nasiol ceramic coating products.",
          "Paint correction options based on vehicle condition.",
          "Controlled application and curing procedures.",
          "Written warranty terms and transparent package information.",
          "Previous customer projects available for reference.",
        ],
      },
      {
        heading: "Ceramic Coating Near Koramangala and HSR Layout",
        paragraphs: [
          "Our Adugodi studio serves customers from Koramangala, HSR Layout, Shanti Nagar, BTM Layout, Jayanagar and other areas of Bengaluru.",
        ],
      },
    ],
    faqs: [
      {
        question: "Where can I get professional ceramic coating in Bangalore?",
        answer: "P91 Car Care in Adugodi offers professional Nasiol ceramic coating services for cars and motorcycles.",
      },
      {
        question: "How much does ceramic coating cost in Bangalore?",
        answer:
          "Prices depend on the vehicle, coating package and paint preparation requirements. Explore current packages or request a vehicle-specific estimate.",
      },
      {
        question: "Is ceramic coating worth it for a new car?",
        answer: "Ceramic coating can help maintain a new vehicle's gloss and improve water repellency and ease of cleaning.",
      },
      {
        question: "Does ceramic coating prevent scratches?",
        answer:
          "Ceramic coating does not make paint scratch-proof. Customers seeking physical protection against minor scratches and stone chips should also consider PPF.",
      },
      {
        question: "How long does ceramic coating installation take?",
        answer:
          "The process generally requires a full day at our studio. Additional preparation or curing requirements may affect the timeline.",
      },
      {
        question: "Can ceramic coating prevent hard water spots?",
        answer:
          "Ceramic coating improves water repellency but cannot completely prevent mineral deposits or water spots. Proper washing and drying are still necessary.",
      },
    ],
    closingCta: {
      heading: "Book Your Ceramic Coating Appointment",
      paragraphs: ["Visit P91 Car Care, 49, 13th Cross, Ayappa Garden, Adugodi, Bengaluru – 560030."],
      buttons: [
        { label: "Explore Ceramic Coating Packages", href: "/ceramic-coating/car" },
        { label: "Get a Quote", href: "https://wa.me/917406619191" },
      ],
    },
    related: ["paint-protection-film-bangalore", "interior-detailing-bangalore", "glass-sun-control-film-bangalore"],
  },

  {
    slug: "paint-protection-film-bangalore",
    h1: "Professional Paint Protection Film (PPF) Installation in Bangalore",
    title: "PPF Installation in Bangalore | STEK & P91 PPF | P91",
    description:
      "Looking for professional PPF installation in Bangalore? Explore STEK and P91 full-body and partial paint protection film packages at our Adugodi studio.",
    crumb: "Paint protection film",
    lede:
      "Protect your car's original paint with professionally installed Paint Protection Film at P91 Car Care, Adugodi, Bangalore.",
    ledeExtra: [
      "We offer STEK and P91 PPF solutions for vehicle owners looking to reduce everyday paint damage caused by minor scratches, stone chips, road debris and surface abrasion.",
      "From selective panel protection to full-body PPF installation, our team helps you choose a suitable protection package based on your vehicle, driving habits and budget.",
    ],
    primaryServiceSlug: "ppf-sedan",
    bookHref: "/ppf",
    bookLabel: "Explore car PPF pricing and booking",
    priceServiceSlugs: [
      "ppf-hatchback",
      "ppf-sedan",
      "ppf-suv",
      "ppf-premium-hatchback",
      "ppf-premium-sedan",
      "ppf-premium-suv",
      "partial-ppf-hatchback",
      "partial-ppf-sedan",
      "partial-ppf-suv",
    ],
    includes: [
      "STEK and P91 PPF options.",
      "Full-body and partial protection.",
      "Vehicle-specific package options.",
    ],
    context: {
      heading: "Why Your Car Needs Paint Protection in Bangalore",
      paragraphs: [
        "Daily commuting, congested roads, highway travel, construction dust and frequent washing can expose your vehicle to conditions that gradually affect its paintwork.",
        "Paint Protection Film acts as a physical protective layer between your vehicle's painted surfaces and everyday external hazards.",
      ],
      bullets: [
        "Resistance to minor stone-chip damage and surface scratches.",
        "Preservation of the vehicle's paint finish.",
        "Self-healing and hydrophobic properties in selected film variants.",
        "Reduced exposure of protected paint to everyday abrasion.",
      ],
      closing: ["The level of protection depends on the selected film, installation quality and severity of the impact."],
    },
    sections: [
      {
        heading: "PPF Brands Available at P91 Car Care",
        subsections: [
          {
            heading: "STEK Paint Protection Film",
            body: "STEK PPF offers automotive paint protection options for customers looking for premium film technology and finish. Customers can explore suitable film variants, surface properties and applicable warranty coverage before installation.",
          },
          {
            heading: "P91 Paint Protection Film",
            body: "P91 PPF is available in Basic and Premium protection packages for hatchbacks, sedans and SUVs. Our packages include product-dependent 5-year and 7-year warranty options, subject to applicable warranty terms.",
          },
        ],
        links: [
          { label: "STEK paint protection film", href: "/products/stek" },
          { label: "P91 Premium PPF", href: "/products/p91-premium-ppf" },
        ],
      },
      {
        heading: "Full-Body PPF vs Partial PPF",
        subsections: [
          {
            heading: "Full-Body PPF Installation",
            body: "Full-body PPF provides broader coverage across the vehicle's painted exterior panels. It is suitable for owners looking for comprehensive protection for their new or existing car.",
          },
          {
            heading: "Partial PPF Installation",
            body: "Partial PPF focuses on selected areas frequently exposed to road debris and minor impacts, including front bumper, bonnet, front fenders, side mirrors and door edges. Our team can help you determine appropriate coverage.",
          },
        ],
      },
      {
        heading: "Our Professional PPF Installation Process",
        subsections: [
          { heading: "1. Vehicle Inspection", body: "We assess the vehicle's paint condition and discuss your protection requirements." },
          { heading: "2. Surface Preparation", body: "The vehicle is cleaned and decontaminated before film application. Additional paint preparation requirements are assessed based on its condition." },
          { heading: "3. Film Preparation", body: "The selected film is measured and prepared for individual vehicle panels." },
          { heading: "4. Professional Installation", body: "The film is applied with attention to alignment, surface finish and edge detailing." },
          { heading: "5. Final Inspection", body: "The installed film is inspected before the vehicle is prepared for handover." },
          { heading: "6. Warranty and Maintenance Guidance", body: "Customers receive applicable written warranty terms and guidance on maintaining their installed film." },
        ],
      },
      {
        heading: "Why Choose P91 Car Care for PPF Installation?",
        paragraphs: [
          "Choosing the right PPF installer is as important as choosing the film itself. Customers can discuss product specifications, film options, installation procedures, previous work and warranty terms before selecting a package.",
        ],
        bullets: [
          "STEK and P91 PPF options.",
          "Full-body and partial protection.",
          "Vehicle-specific package options.",
          "Professional installation procedures.",
          "Written warranty documentation.",
          "Photographs of previous installation projects.",
        ],
      },
      {
        heading: "PPF Installation Cost in Bangalore",
        paragraphs: [
          "The cost of paint protection film installation depends on vehicle size, selected film, coverage requirements and paint preparation. Explore our PPF pricing page for available hatchback, sedan and SUV packages.",
        ],
        links: [{ label: "PPF installation cost in Bangalore", href: "/ppf" }],
      },
      {
        heading: "PPF Installation Near Koramangala and HSR Layout",
        paragraphs: [
          "Our studio is located in Adugodi, Bangalore, and serves customers from Koramangala, HSR Layout, Shanti Nagar, BTM Layout, Jayanagar and surrounding areas.",
        ],
      },
    ],
    faqs: [
      {
        question: "Where can I get professional PPF installation in Bangalore?",
        answer:
          "P91 Car Care in Adugodi offers professional STEK and P91 Paint Protection Film installation for hatchbacks, sedans, SUVs and luxury vehicles.",
      },
      {
        question: "How do I choose the best PPF installer in Bangalore?",
        answer:
          "Compare product authenticity, previous installation work, surface preparation procedures, finishing quality, pricing transparency and warranty support.",
      },
      {
        question: "Is PPF worth installing on a new car?",
        answer:
          "PPF can help preserve a new vehicle's paint by reducing exposure to certain stone chips, minor scratches and everyday abrasion. Appropriate coverage depends on usage and budget.",
      },
      {
        question: "Does PPF protect against all scratches?",
        answer: "No. PPF cannot guarantee protection against deep scratches, severe impacts or accidents.",
      },
      {
        question: "Can PPF be removed later?",
        answer:
          "Yes. Professional removal is possible, but the outcome depends on the film, adhesive, paint condition, installation quality and removal technique.",
      },
      {
        question: "How long does full-body PPF installation take?",
        answer:
          "Listed Basic and Premium full-body packages generally require approximately two to three days. Actual timelines depend on the vehicle and installation requirements.",
      },
      {
        question: "Does P91 Car Care provide a PPF warranty?",
        answer: "Yes. Written warranty terms are provided for eligible installations. Duration and coverage depend on the selected product.",
      },
    ],
    closingCta: {
      heading: "Book Your PPF Installation in Bangalore",
      paragraphs: ["Visit P91 Car Care in Adugodi to explore paint protection film options for your vehicle."],
      buttons: [
        { label: "Explore PPF Packages", href: "/ppf" },
        { label: "Request a Quote", href: "https://wa.me/917406619191" },
        { label: "Visit Our Studio", href: "/contact" },
      ],
    },
    related: ["ceramic-coating-bangalore", "glass-sun-control-film-bangalore", "interior-detailing-bangalore"],
  },

  {
    slug: "interior-detailing-bangalore",
    h1: "Car Interior Detailing in Adugodi, Bangalore",
    title: "Car Interior Detailing in Bangalore | P91 Car Care",
    description:
      "Deep interior cleaning in Adugodi, Bangalore: seat shampoo, dashboard and vents, leather conditioning and odour removal.",
    crumb: "Interior detailing",
    lede:
      "Seats shampooed, vents cleared, leather conditioned and the cabin deodorised. A full reset of the space you sit in.",
    primaryServiceSlug: "interior-detailing-service",
    priceServiceSlugs: ["interior-detailing-service"],
    includes: [
      "Complete vacuum of seats, carpets and crevices",
      "Fabric and upholstery deep cleaning with extraction",
      "Leather cleaning and conditioning where fitted",
      "Dashboard, console, door panels and trim detailing",
      "Air-vent cleaning and cabin odour treatment",
    ],
    context: {
      heading: "Why Bangalore interiors need more than a vacuum",
      paragraphs: [
        "Humidity and dust both work against a cabin here. In the monsoon the upholstery stays damp enough for mould to settle into the foam under the seat cover, which is why a car can smell musty even when it looks clean.",
        "The dust is finer than a home vacuum can lift, and it settles in the vents and comes back every time the fan runs. Extraction cleaning and vent work deal with both. Surface vacuuming deals with neither.",
      ],
    },
    faqs: [
      {
        question: "How long does interior detailing take?",
        answer:
          "Most cars take a few hours. The upholstery has to dry properly before the car goes back out, and that part cannot be rushed.",
      },
      {
        question: "Will it remove smoke or pet odour?",
        answer:
          "Usually, because the smell sits in the fabric, not the air. Odour that has soaked into the foam over years can need a second treatment.",
      },
      {
        question: "Are the products safe for leather?",
        answer:
          "Yes. Leather is cleaned with a pH-suitable product and conditioned afterwards. We do not scrub it with an all-purpose cleaner.",
      },
    ],
    related: ["ceramic-coating-bangalore", "paint-protection-film-bangalore", "glass-sun-control-film-bangalore"],
  },

  {
    slug: "glass-sun-control-film-bangalore",
    h1: "Windshield Glass Coating & Sun Control Film in Bangalore",
    title: "Sun Control Film & Glass Coating Bangalore | P91",
    description:
      "Heat-rejection sun control film and rain-repellent windshield glass coating fitted in Adugodi, Bangalore.",
    crumb: "Glass & sun film",
    lede:
      "Heat-rejection film for the cabin and a rain-repellent coating for the windshield. They are two different jobs, but people usually ask about both.",
    primaryServiceSlug: "stek-suncontrol-films",
    priceServiceSlugs: [
      "stek-suncontrol-films",
      "stek-windsheild-suncontrol-films",
      "windshield-glass-coating-new",
      "windshield-glass-polishing",
    ],
    includes: [
      "Glass decontamination and edge preparation",
      "Plotter-cut film fitted in a controlled, dust-managed bay",
      "Heat-shrink to the curvature of the screen where required",
      "Rain-repellent coating applied and buffed to a streak-free finish",
      "Manufacturer spec sheet provided for the film fitted",
    ],
    context: {
      heading: "What the numbers on sun film mean",
      paragraphs: [
        "Film is sold on three figures, and only one of them tells you how cool the car will be. VLT is how dark the film looks, and it is what the law regulates. IR rejection is measured at a single wavelength, so a film can advertise a high number and still let plenty of heat through.",
        "TSER (total solar energy rejected) is the one that matters, because it counts visible light, infrared and ultraviolet together. Ask for the manufacturer's TSER figure for the exact film being fitted, and check your state's VLT limits before you commit.",
      ],
    },
    faqs: [
      {
        question: "Is sun film legal in Karnataka?",
        answer:
          "Visible light transmission limits are set by law and they are enforced. Ask for the VLT figure of the exact film before it is fitted, and keep the spec sheet in the car.",
      },
      {
        question: "Does darker film mean a cooler cabin?",
        answer:
          "No. Darkness and heat rejection are separate things. A nearly clear film with a high TSER can beat a much darker cheap one.",
      },
      {
        question: "What does windshield glass coating do?",
        answer:
          "It makes rain bead up and clear off at speed, which helps most with night driving in the monsoon. It is a different product from sun film, and we often do both at the same visit.",
      },
    ],
    related: ["ceramic-coating-bangalore", "paint-protection-film-bangalore", "interior-detailing-bangalore"],
  },
];

export function getSeoPage(slug: string): SeoPage | undefined {
  return SEO_PAGES.find((p) => p.slug === slug);
}

/** The in-page link from a guide to the campaign landing page that sells what it describes, or null. */
export function guideLandingLink(page: SeoPage): { href: string; label: string } | null {
  if (!page.bookHref || !page.bookLabel) return null;
  return { href: page.bookHref, label: page.bookLabel };
}
