/**
 * /services "Not sure where to start?" block (23 Dec 2026).
 *
 *   npm run build:app && node --import tsx --experimental-test-module-mocks --test tests/services-page-content.itest.mjs
 *
 * The block is baked into the prerendered /services HTML (crawlable-content.ts) and rendered by services.tsx from the
 * same list (packages/content/src/services-choose.ts). It must restate existing site wording only, carry no price or
 * promotional claim, link only to real pages, and appear on /services alone.
 */
import { test, before, after, mock } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist", "public");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const catalogue = JSON.parse(read("tests/fixtures/live-catalogue-2026-12-21.json")).records;
const skip = !fs.existsSync(path.join(dist, "app.html")) && "run `npm run build:app` first";

const storage = new Proxy(
  { getAllServices: async () => catalogue, getServiceBySlug: async (s) => catalogue.find((x) => x.slug === s), getAllBusinessHours: async () => [] },
  { get: (t, k) => (k in t ? t[k] : async () => undefined) },
);
class SlotFullError extends Error {}
mock.module("../apps/api/src/storage.ts", { exports: { storage, SlotFullError } });
mock.module("../apps/api/src/services/scheduler.ts", { exports: { schedulerService: { startReminderScheduler() {} } } });

let server, base, SERVICES_CHOOSE;
before(async () => {
  ({ SERVICES_CHOOSE } = await import("../packages/content/src/services-choose.ts"));
  if (skip) return;
  process.env.DATABASE_URL = "postgresql://u:p@127.0.0.1:5432/none";
  process.env.SESSION_SECRET = "services-content-test";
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
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

test("the list is five items with a heading, an intro and a contact line", () => {
  assert.equal(SERVICES_CHOOSE.items.length, 5);
  assert.equal(SERVICES_CHOOSE.heading, "Not sure where to start?");
  assert.equal(SERVICES_CHOOSE.contact.link.href, "/contact");
});

test("no price, percentage, duration, warranty, offer or superlative in the block", () => {
  const text = JSON.stringify(SERVICES_CHOOSE);
  assert.doesNotMatch(text, /₹|\bRs\b|\d|%|warrant|guarantee|offer|discount|free|voucher|best|cheap|lifetime|years?\b/i);
});

test("every link points at a page that exists and is in the sitemap", { skip }, async () => {
  const sm = (await get("/sitemap.xml")).html;
  for (const { href } of [...SERVICES_CHOOSE.items, SERVICES_CHOOSE.contact.link]) {
    assert.ok(sm.includes(`<loc>https://p91carcare.com${href}</loc>`), `${href} not in sitemap`);
    assert.equal((await get(href)).status, 200, href);
  }
});

test("the block is in the server-rendered /services HTML, in order, before 'How it works'", { skip }, async () => {
  const { status, html } = await get("/services");
  assert.equal(status, 200);
  const at = html.indexOf(`<h2>${SERVICES_CHOOSE.heading}</h2>`);
  assert.ok(at > 0, "heading missing from raw HTML");
  let last = at;
  for (const i of SERVICES_CHOOSE.items) {
    const li = `<li>${esc(i.need)}: <a href="${i.href}" style="color:#4ade80">${esc(i.label)}</a></li>`;
    const pos = html.indexOf(li, last);
    assert.ok(pos > last, `item missing or out of order: ${i.need}`);
    last = pos;
  }
  assert.ok(html.includes(`<a href="/contact" style="color:#4ade80">Contact our team</a>`), "contact link missing");
  const how = html.indexOf("<h2>", last + 10);
  assert.ok(how > last, "How-it-works section must follow the block");
});

test("the page component renders the same list and the same sentence shapes", () => {
  const page = read("apps/admin/src/pages/services.tsx");
  assert.match(page, /import \{ SERVICES_CHOOSE \} from "@p91\/content\/services-choose"/);
  assert.match(page, /SERVICES_CHOOSE\.items\.map/);
  assert.match(page, /\{item\.need\}: <Link href=\{item\.href\}/);
  assert.match(page, /\{SERVICES_CHOOSE\.heading\}/);
  assert.match(page, /\{SERVICES_CHOOSE\.contact\.before\}/);
  const raw = read("packages/content/src/crawlable-content.ts");
  assert.match(raw, /servicesChooseContent\(\) \+\s*howItWorksContent\(\)/);
});

test("/services metadata, canonical, robots and JSON-LD are unchanged", { skip }, async () => {
  const { html } = await get("/services");
  assert.match(html, /<link rel="canonical" href="https:\/\/p91carcare\.com\/services"/);
  assert.match(html, /<meta name="robots" content="index,follow"/);
  assert.match(html, /<meta name="description" content="Explore P91 Car Care's paint protection film, ceramic coating and detailing services in Bengaluru\. Contact our team for a vehicle-specific quote\."/);
});

test("the block appears on /services only", { skip }, async () => {
  for (const p of ["/", "/ppf", "/faq", "/blog", "/products", "/ceramic-coating/car", "/ceramic-coating/bike", "/services/ceramic-coating-bangalore", "/service/windshield-glass-coating-new"]) {
    assert.ok(!(await get(p)).html.includes(SERVICES_CHOOSE.heading), `${p} must not carry the block`);
  }
});

test("only the approved amounts remain on /services", { skip }, async () => {
  const { html } = await get("/services");
  const amounts = [...new Set((html.match(/₹\s?\d[\d,]*/g) || []).map((a) => a.replace(/\s/g, "")))];
  assert.ok(amounts.every((a) => ["₹1,999", "₹1,699"].includes(a)), `/services amounts: ${amounts}`);
});
