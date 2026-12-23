/**
 * /products/p91-premium-ppf: limited content improvement (23 Dec 2026), and nothing else changes.
 *
 *   npm run build:app && node --import tsx --experimental-test-module-mocks --test tests/brand-page-p91-premium-ppf.itest.mjs
 *
 * Pins: the outdated "same figures apply when you book" sentence is gone and replaced by the approved quote wording;
 * the process text restates what /ppf already publishes; the film line / package names are explained without claiming
 * the films differ; the four photo descriptions state only what is visible; the guide links are real pages; no price,
 * warranty year, specification, origin, duration or offer is added; the STEK and Nasiol objects are byte-for-byte what
 * they were; metadata, canonical, robots and structured data are unchanged.
 */
import { test, before, after, mock } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import express from "express";
import { transformSync } from "esbuild";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist", "public");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const catalogue = JSON.parse(read("tests/fixtures/live-catalogue-2026-12-21.json")).records;
const skip = !fs.existsSync(path.join(dist, "app.html")) && "run `npm run build:app` first";

// brand-pages.ts has no imports, so it can be evaluated directly.
const BRAND_PAGES = (() => {
  const code = transformSync(read("packages/content/src/brand-pages.ts"), { loader: "ts", format: "cjs" }).code;
  const m = { exports: {} };
  new Function("module", "exports", code)(m, m.exports);
  return m.exports.BRAND_PAGES;
})();
const page = BRAND_PAGES.find((b) => b.slug === "p91-premium-ppf");
const sha = (o) => crypto.createHash("sha256").update(JSON.stringify(o)).digest("hex");

const storage = new Proxy(
  { getAllServices: async () => catalogue, getServiceBySlug: async (s) => catalogue.find((x) => x.slug === s), getAllBusinessHours: async () => [] },
  { get: (t, k) => (k in t ? t[k] : async () => undefined) },
);
class SlotFullError extends Error {}
mock.module("../apps/api/src/storage.ts", { exports: { storage, SlotFullError } });
mock.module("../apps/api/src/services/scheduler.ts", { exports: { schedulerService: { startReminderScheduler() {} } } });

let server, base;
before(async () => {
  if (skip) return;
  process.env.DATABASE_URL = "postgresql://u:p@127.0.0.1:5432/none";
  process.env.SESSION_SECRET = "brand-page-test";
  process.env.NODE_ENV = "test";
  process.env.PUBLIC_SITE_ORIGIN = "https://p91carcare.com";
  const { registerRoutes } = await import("../apps/api/src/routes.ts");
  const { serveStatic } = await import("../apps/api/src/vite.ts");
  const app = express();
  app.use(express.json());
  server = await registerRoutes(app);
  serveStatic(app, dist);
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => { if (server) await new Promise((r) => server.close(r)); });
const get = async (p) => { const r = await fetch(base + p, { redirect: "manual" }); return { status: r.status, html: await r.text() }; };
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

test("the STEK and Nasiol objects are exactly what they were", () => {
  assert.equal(BRAND_PAGES.length, 3);
  assert.equal(sha(BRAND_PAGES.find((b) => b.slug === "stek")), "cb80a6749fe85c7b2a6b93db3fb36b0b24f3c261b375c9367693a3d85149cc79");
  assert.equal(sha(BRAND_PAGES.find((b) => b.slug === "nasiol")), "416d825e16022236764b3b199ea999869144c8f1ea5cc1756db4892435586511");
});

test("metadata, label, line and primary booking link are unchanged", () => {
  assert.equal(page.title, "P91 Premium PPF: Our Own Paint Protection Film | P91 Car Care");
  assert.equal(page.description, "P91 Premium PPF is P91 Car Care's own paint protection film line, fitted at the Adugodi studio in Basic, Premium and Partial packages for hatchbacks, sedans and SUVs.");
  assert.equal(page.line, "Our own paint protection film line, fitted in-studio.");
  assert.deepEqual(page.book, { label: "See P91 PPF packages", href: "/services/paint-protection-film-bangalore" });
  assert.equal(page.official, undefined);
  assert.equal(page.benefits.length, 3);
});

test("the outdated pricing sentence is gone and the approved quote wording is in", () => {
  const text = page.about.join(" ");
  assert.doesNotMatch(text, /priced|same figures|Current prices/i);
  assert.ok(page.about.includes("What each package includes is on the PPF page. Contact our team for a vehicle-specific quote."));
  assert.ok(text.includes("Contact our team for a vehicle-specific quote."));
});

test("the film line is distinguished from the package names without saying the films differ", () => {
  const text = page.about.join(" ");
  assert.match(text, /P91 Premium PPF is the name of the film line\. Basic, Premium and Partial are package names/);
  assert.doesNotMatch(text, /thicker|thinner|better film|higher grade|premium film|different film|same film|identical/i);
});

test("the process restates /ppf: paint inspection, decontamination, panel by panel, final inspection, written warranty terms", () => {
  const text = page.about.join(" ");
  for (const s of ["the paint is inspected", "fully decontaminated", "cut and fitted panel by panel", "final inspection", "written warranty terms"]) {
    assert.ok(text.includes(s), s);
  }
  const ppf = read("packages/content/src/landing-pages.ts");
  for (const s of ["Paint inspection and full decontamination before anything is fitted", "Film cut and fitted panel by panel", "Final inspection, then handover with your written warranty terms"]) {
    assert.ok(ppf.includes(s), `/ppf must still publish: ${s}`);
  }
});

test("nothing unverified is added: no price, number, warranty term, spec, origin, duration, offer or superlative", () => {
  // "P91" is the brand name, the only digits allowed.
  const added = JSON.stringify({ about: page.about, fits: page.fits, benefits: page.benefits }).replace(/P91/g, "P-");
  assert.doesNotMatch(
    added,
    /₹|\bRs\b|\d|%|years?\b|\bmicron|\bmil\b|thickness|matte|made in|manufactured|imported|\bhours?\b|\bdays?\b|\bfree\b|discount|voucher|\bbest\b|lifetime|self-?heal/i,
  );
});

test("the four photo descriptions state only what is visible and make no protection claim", () => {
  assert.equal(page.images.length, 4);
  const [evoque, mg, swift, fitting] = page.images;
  assert.match(evoque.alt, /white Range Rover Evoque/);
  assert.match(mg.alt, /teal MG Comet EV/);
  assert.match(swift.alt, /red Maruti Swift/);
  assert.match(fitting.alt, /clear film/);
  for (const img of page.images) {
    assert.ok(img.alt.length > 40 && img.alt.length < 200, img.alt);
    assert.ok(fs.existsSync(path.join(root, img.src.replace(/^\//, ""))), `${img.src} exists`);
  }
  for (const img of [evoque, mg, swift]) assert.doesNotMatch(img.alt, /PPF|protect|film|coated|after /i, img.alt);
  assert.deepEqual(page.images.map((i) => i.caption), [
    "Range Rover Evoque · P91 Premium PPF", "MG Comet EV · full-body PPF", "Maruti Swift · P91 PPF", "Film fitting",
  ]);
});

test("the guide links are the three existing educational posts, plus the two original rows", () => {
  assert.deepEqual(page.fits.map((f) => f.href), [
    "/ppf", "/services/paint-protection-film-bangalore",
    "/blog/how-much-ppf-does-your-car-need", "/blog/ppf-vs-ceramic-coating-bangalore", "/blog/is-your-ppf-really-made-in-usa",
  ]);
});

test("served: guide links resolve, are in the sitemap, and the new text is in the raw HTML", { skip }, async () => {
  const sm = (await get("/sitemap.xml")).html;
  for (const f of page.fits) {
    assert.ok(sm.includes(`<loc>https://p91carcare.com${f.href}</loc>`), `${f.href} not in sitemap`);
    assert.equal((await get(f.href)).status, 200, f.href);
  }
  const { status, html } = await get("/products/p91-premium-ppf");
  assert.equal(status, 200);
  for (const s of page.about) assert.ok(html.includes(esc(s)), `raw HTML missing: ${s.slice(0, 50)}`);
  for (const f of page.fits) assert.ok(html.includes(`href="${f.href}"`), f.href);
  assert.doesNotMatch(html, /same figures apply|each priced for/);
});

test("served: title, description, canonical, robots and structured data are unchanged", { skip }, async () => {
  const { html } = await get("/products/p91-premium-ppf");
  assert.equal((html.match(/<title>([^<]*)/) || [])[1], page.title);
  assert.equal((html.match(/<meta name="description" content="([^"]*)"/) || [])[1], esc(page.description).replace(/&#39;/g, "'"));
  assert.equal((html.match(/<link rel="canonical" href="([^"]*)"/) || [])[1], "https://p91carcare.com/products/p91-premium-ppf");
  assert.equal((html.match(/<meta name="robots" content="([^"]*)"/) || [])[1], "index,follow");
  const types = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])["@type"]);
  assert.deepEqual(types, ["BreadcrumbList"]);
});

test("served: the new wording appears on this page only, and the STEK and Nasiol pages do not carry it", { skip }, async () => {
  for (const p of ["/products/stek", "/products/nasiol", "/ppf", "/", "/products", "/faq"]) {
    const { html } = await get(p);
    assert.ok(!html.includes("name of the film line"), `${p} must not carry the new text`);
    assert.ok(!html.includes("How a job runs"), `${p} must not carry the new process text`);
  }
});

test("served: public pricing policy is intact on this page", { skip }, async () => {
  const { html } = await get("/products/p91-premium-ppf");
  assert.deepEqual([...new Set(html.match(/₹\s?\d[\d,]*/g) || [])], []);
  assert.doesNotMatch(html, /% off|voucher/i);
});
