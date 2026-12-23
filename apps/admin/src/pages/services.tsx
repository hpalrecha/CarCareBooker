import { useQuery } from "@tanstack/react-query";
import SiteHeader from "@/components/redesign/site-header";
import SiteFooter from "@/components/redesign/site-footer";
import ServiceCard from "@/components/service-card";
import ServiceFilter from "@/components/service-filter";
import { useSeoMeta } from "@/hooks/use-seo-meta";
import { type ServiceRecord } from "@p91/content/canonical-services";
import { SERVICES_SEO } from "@p91/content/static-seo";
import { groupPpf } from "@/lib/ppf-groups";
import { SERVICE_GUIDE_LINKS, SERVICE_PRICE_LINKS } from "@p91/content/service-hub-links";
import { SERVICES_CHOOSE } from "@p91/content/services-choose";
import { Link } from "wouter";
import { HowItWorks, VisitStudio } from "@/components/redesign/studio-sections";

/**
 * The service catalogue as its own page.
 *
 * Audit finding UX-1, second half: the nav's "Services" link was only an anchor to a grid
 * on the homepage (`#services`), so there was no real page to bookmark, share, or rank in
 * Google for "car detailing services bangalore" — the homepage had to compete for every
 * service query at once.
 *
 * This is ADDITIVE and deliberately so. `/service/:slug` — the 17 indexed per-service
 * pages — is untouched, and this route does not replace or redirect any of them. The
 * redesign prototype used `/services/<marketing-slug>` for four hand-written pages;
 * adopting that scheme would have orphaned the existing indexed URLs, so it was not
 * adopted. This page links to the real `/service/:slug` records.
 *
 * Everything on it comes from GET /api/services — the same query the homepage uses, so
 * react-query serves it from cache when arriving from the homepage.
 */
/**
 * Records left out of the /services LIST (their pages, prices and booking are untouched).
 * premium-wash-detail carries the same title as Exterior Detailing with Hard Water Spot Removal
 * (₹5,999), so the catalogue showed two cards with one name and different prices. The list keeps
 * the ₹5,999 one; the other stays reachable at /service/premium-wash-detail.
 */
const HIDDEN_FROM_LIST = new Set(["premium-wash-detail"]);
/**
 * Where a catalogue entry opens. The ceramic services open the ceramic guide page (the same one the
 * homepage and menus link to) instead of the older /service/:slug template; every other
 * service opens its own /service/:slug page. The records themselves are untouched.
 */
const OPENS_AT: Record<string, string> = {
  "1-year-ceramic-coating": "/services/ceramic-coating-bangalore",
  "1-year-bike-ceramic-coating": "/services/ceramic-coating-bangalore",
};
const listable = (services: unknown): any[] =>
  Array.isArray(services)
    ? (services as any[])
        .filter((s) => !HIDDEN_FROM_LIST.has(s?.slug))
        .map((s) => (OPENS_AT[s?.slug] ? { ...s, href: OPENS_AT[s.slug] } : s))
    : [];

export default function Services() {
  const { data: services, isLoading } = useQuery<ServiceRecord[]>({
    queryKey: ["/api/services"],
  });

  useSeoMeta({
    // Shared with scripts/prerender.mjs. The description here was 228 characters and
    // different from the one crawlers received.
    title: SERVICES_SEO.title,
    description: SERVICES_SEO.description,
    image: "/og/og-default.jpg",
  });

  return (
    <div className="p91x min-h-screen">
      <SiteHeader />
      <main id="main">

      <section className="sv-page">
        <div className="wrap">
          <header className="sv-head">
            <p className="ed-label">Services</p>
            <h1 className="sv-title">All Services</h1>
            <p className="sv-lede">
              Pick your vehicle and what it needs. Quotations depend on the vehicle, the coverage, the material, the condition of the car and the work required, so contact our team for a vehicle-specific recommendation.
            </p>
          </header>

          {/* Start here: the four service guides as large tiles, so the first screen answers "what do you
              do" before the full filterable list. Same links as the hub at the foot of the page
              (lib/service-hub-links.ts), so the two cannot disagree. */}
          <nav className="sv-start" aria-label="Start with a service" data-testid="section-service-start">
            <ul>
              {SERVICE_GUIDE_LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="sv-start-tile">
                    <span className="sv-start-name">{l.label}</span>
                    <span className="sv-start-note">{l.note}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* The cards below use h3 titles; this gives them an h2 parent so the heading levels never skip
              (axe heading-order), and keeps the hub's own titles below at h3 so the footer's h4 follows h3. */}
          <h2 className="sr-only">Our services</h2>

          {isLoading ? (
            <div className="sv-grid">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="card-skel" data-testid="skeleton-service">
                  <div className="img" />
                  <div style={{ padding: 20 }}>
                    <div className="bar" style={{ height: 16, width: "70%", marginBottom: 12 }} />
                    <div className="bar" style={{ height: 12, width: "50%", marginBottom: 22 }} />
                    <div className="bar" style={{ height: 22, width: "40%" }} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <ServiceFilter services={groupPpf(listable(services))}>
              {(filtered) => (
                <div className="sv-grid">
                  {filtered.map((service: any) => (
                    <ServiceCard key={service.id} service={service} />
                  ))}
                </div>
              )}
            </ServiceFilter>
          )}

          {/* Direct HTML links to every service guide and price page, so this hub links to all of them. */}
          <div className="sv-hub" data-testid="section-service-guides">
            {[
              { title: "Service guides", links: SERVICE_GUIDE_LINKS },
              { title: "Quotes and booking", links: SERVICE_PRICE_LINKS },
            ].map((group) => (
              <div key={group.title} className="sv-hub-col">
                <h3 className="sv-hub-title">{group.title}</h3>
                <ul className="sv-hub-list">
                  {group.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="ed-link">{l.label}</Link>
                      <span className="sv-hub-note">: {l.note}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Plain-language pointer to the right guide. Same list as the prerendered HTML (content/services-choose.ts). */}
          <section
            aria-labelledby="services-choose-title"
            data-testid="section-service-choose"
            style={{ marginTop: 40, paddingTop: 32, borderTop: "1px solid var(--medium-gray)" }}
          >
            <h2 id="services-choose-title" className="sv-hub-title">{SERVICES_CHOOSE.heading}</h2>
            <p className="sv-hub-note" style={{ marginBottom: 12 }}>{SERVICES_CHOOSE.intro}</p>
            <ul className="sv-hub-list">
              {SERVICES_CHOOSE.items.map((item) => (
                <li key={item.href}>
                  {item.need}: <Link href={item.href} className="ed-link">{item.label}</Link>
                </li>
              ))}
            </ul>
            <p className="sv-hub-note" style={{ marginTop: 12 }}>
              {SERVICES_CHOOSE.contact.before}
              <Link href={SERVICES_CHOOSE.contact.link.href} className="ed-link">{SERVICES_CHOOSE.contact.link.label}</Link>
              {SERVICES_CHOOSE.contact.after}
            </p>
          </section>
        </div>
      </section>
      <HowItWorks id={"how-it-works"} />
      <VisitStudio id={"visit"} />


      </main>

      <SiteFooter />
    </div>
  );
}
