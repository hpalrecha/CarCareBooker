import { Link } from "wouter";
import type { SeoPageSection, SeoPageCta } from "@p91/content/seo-pages";

/**
 * Prose sections (heading, paragraphs, bullets, sub-headings, links) and the closing call to action, shared by the
 * /services/:slug guides and /ppf. The same data feeds the server HTML (crawlable-content.ts), so what a visitor reads
 * and what a crawler receives cannot drift apart.
 */
export function GuideSections({ sections }: { sections: SeoPageSection[] }) {
  return (
    <>
      {sections.map((sec) => (
        <section className="section lp-tight" key={sec.heading} data-testid="section-guide-extra">
          <div className="wrap narrow">
            <div className="prose">
              <h2>{sec.heading}</h2>
              {(sec.paragraphs || []).map((t) => (
                <p key={t}>{t}</p>
              ))}
              {(sec.bullets || []).length > 0 && (
                <ul>
                  {sec.bullets!.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              )}
              {(sec.closing || []).map((t) => (
                <p key={t}>{t}</p>
              ))}
              {(sec.subsections || []).map((sub) => (
                <div key={sub.heading}>
                  <h3>{sub.heading}</h3>
                  <p>{sub.body}</p>
                  {(sub.bullets || []).length > 0 && (
                    <ul>
                      {sub.bullets!.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  )}
                  {sub.note && <p>{sub.note}</p>}
                </div>
              ))}
              {(sec.links || []).length > 0 && (
                <p>
                  {sec.links!.map((l, i) => (
                    <span key={l.href}>
                      {i > 0 && " · "}
                      <Link href={l.href} style={{ color: "var(--accent-ink)" }}>{l.label}</Link>
                    </span>
                  ))}
                </p>
              )}
            </div>
          </div>
        </section>
      ))}
    </>
  );
}

export function GuideCta({ cta }: { cta: SeoPageCta }) {
  return (
    <section className="section lp-tight" data-testid="section-guide-cta">
      <div className="wrap narrow">
        <div className="prose">
          <h2>{cta.heading}</h2>
          {cta.paragraphs.map((t) => (
            <p key={t}>{t}</p>
          ))}
          <p>
            Call or WhatsApp: <a href="tel:+917406619191" style={{ color: "var(--accent-ink)" }}>+91 74066 19191</a>
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            {cta.buttons.map((b, i) =>
              b.href.startsWith("/") ? (
                <Link key={b.label} href={b.href} className={i === 0 ? "cta-lg" : "cta-ghost"}>{b.label}</Link>
              ) : b.href.startsWith("#") ? (
                <a key={b.label} href={b.href} className={i === 0 ? "cta-lg" : "cta-ghost"}>{b.label}</a>
              ) : (
                <a key={b.label} href={b.href} className={i === 0 ? "cta-lg" : "cta-ghost"} target="_blank" rel="noopener noreferrer">{b.label}</a>
              ),
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
