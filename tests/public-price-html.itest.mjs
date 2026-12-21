/**
 * Server-rendered public HTML carries no high-value amount, and keeps the small approved glass amounts.
 *
 *   npm run build:app && node --import tsx --experimental-test-module-mocks --test tests/public-price-html.itest.mjs
 *
 * Runs the real serveStatic handlers (apps/api/src/vite.ts) over the real build in dist/public, with the database
 * replaced by the live catalogue (tests/fixtures/live-catalogue-2026-12-21.json). Checks the whole response: visible
 * text, meta tags and JSON-LD. Hidden: annual package, every PPF package, every ceramic package, the full-car glass
 * upgrades (2,499 / 1,999), polishing 1,399 and car wash 599. The only amounts that stay are the two that equal a
 * catalogue price field: windshield glass coating 1,999 and windshield glass polishing 1,699.
 */
import { test, before, after, mock } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist", "public");
const catalogue = JSON.parse(fs.readFileSync(path.join(root, "tests/fixtures/live-catalogue-2026-12-21.json"), "utf8")).records;
const skip = !fs.existsSync(path.join(dist, "app.html")) && "run `npm run build:app` first";

const storage = {
  getServiceBySlug: async (slug) => catalogue.find((s) => s.slug === slug),
  getAllServices: async () => catalogue,
  getAllBusinessHours: async () => [],
};
mock.module("../apps/api/src/storage.ts", { namedExports: { storage } });

let server, base;
before(async () => {
  if (skip) return;
  const { serveStatic } = await import("../apps/api/src/vite.ts");
  const app = express();
  serveStatic(app, dist);
  server = await new Promise((r) => { const s = app.listen(0, "127.0.0.1", () => r(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server && new Promise((r) => server.close(r)));

const get = async (p) => {
  const res = await fetch(base + p);
  return { status: res.status, body: await res.text() };
};
const amounts = (html) => (html.match(/₹\s?\d[\d,]*/g) || []).map((a) => a.replace(/\s/g, ""));
const meta = (html, re) => (html.match(re) || [])[1];

const HIDDEN = ["2,499", "1,399", "599", "18,000", "9,999", "50,000", "60,000", "70,000", "80,000", "90,000", "85,000", "95,000", "7,500", "12,000", "3,999", "6,000", "5,999", "2,999"];
const SERVICE_SLUGS = catalogue.filter((s) => s.isActive).map((s) => s.slug);
const PAGES = [...SERVICE_SLUGS.map((s) => `/service/${s}`), "/services", "/ppf", "/ceramic-coating/car", "/ceramic-coating/bike"];

test("no high-value amount in any server-rendered public page (text, meta, JSON-LD)", { skip }, async () => {
  for (const p of PAGES) {
    const r = await get(p);
    assert.equal(r.status, 200, p);
    for (const a of HIDDEN) assert.ok(!r.body.includes(a), `${p} contains ${a}`);
    assert.doesNotMatch(r.body, /% off/i, `${p} carries a percentage-off claim in server HTML`);
  }
});

test("the annual package amount is in no text, meta or JSON-LD", { skip }, async () => {
  const r = await get("/service/annual-maintenance-package");
  assert.doesNotMatch(r.body, /18,000|18000|9,999|9999/);
  assert.equal(meta(r.body, /<title>([^<]*)<\/title>/), "Annual Maintenance Package | P91 Car Care");
});

test("only the two catalogue-backed prices remain: coating 1,999 and polishing 1,699", { skip }, async () => {
  const coating = amounts((await get("/service/windshield-glass-coating-new")).body);
  assert.ok(coating.length > 0 && coating.every((a) => a === "₹1,999"), `coating amounts: ${coating}`);
  const polishing = amounts((await get("/service/windshield-glass-polishing")).body);
  assert.ok(polishing.length > 0 && polishing.every((a) => a === "₹1,699"), `polishing amounts: ${polishing}`);
  const wash = amounts((await get("/service/premium-car-wash-special")).body);
  assert.deepEqual(wash, [], "599 contradicts the catalogue price (999)");
  const hub = amounts((await get("/services")).body);
  assert.ok(hub.length > 0 && hub.every((a) => ["₹1,999", "₹1,699"].includes(a)), `/services amounts: ${hub}`);
  for (const p of PAGES) {
    const all = amounts((await get(p)).body);
    assert.ok(all.every((a) => ["₹1,999", "₹1,699"].includes(a)), `${p} amounts: ${all}`);
  }
});

test("/services metadata has no price claim", { skip }, async () => {
  const r = await get("/services");
  assert.doesNotMatch(r.body, /live price/i);
  assert.match(meta(r.body, /<meta name="description" content="([^"]*)"/), /vehicle-specific quote/);
});

test("canonical and robots are unchanged for every service page", { skip }, async () => {
  const consolidated = { "ppf-hatchback": "/ppf", "ppf-sedan": "/ppf", "ppf-suv": "/ppf", "ppf-premium-hatchback": "/ppf", "ppf-premium-sedan": "/ppf", "ppf-premium-suv": "/ppf", "1-year-ceramic-coating": "/ceramic-coating/car", "1-year-bike-ceramic-coating": "/ceramic-coating/bike" };
  for (const slug of SERVICE_SLUGS) {
    const r = await get(`/service/${slug}`);
    assert.equal(meta(r.body, /<meta name="robots" content="([^"]*)"/), "index,follow", slug);
    assert.equal(meta(r.body, /<link rel="canonical" href="([^"]*)"/), `https://p91carcare.com${consolidated[slug] ?? `/service/${slug}`}`, slug);
  }
});
