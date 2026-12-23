/**
 * Nine former URLs that returned 404 now 301 to the page that replaced them (23 Dec 2026).
 *
 *   npm run build:app && node --import tsx --experimental-test-module-mocks --test tests/legacy-redirects.itest.mjs
 *
 * Runs the real trailing-slash middleware, the real route registration (apps/api/src/routes.ts) and the real static
 * handlers over dist/public, in the order apps/api/src/index.ts mounts them, with the database replaced by the live
 * catalogue. Redirects are read with redirect:"manual" so a chain cannot hide.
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

const EXPECTED = [
  ["/service", "/services"],
  ["/product", "/products"],
  ["/contactus", "/contact"],
  ["/service/glass-coating", "/service/windshield-glass-coating-new"],
  ["/service/annual-maintenance-package-copy", "/service/annual-maintenance-package"],
  ["/service/1-year-car-ceramic-coating", "/ceramic-coating/car"],
  ["/services/1-year-bike-ceramic-coating", "/ceramic-coating/bike"],
  ["/service/stek-suncontrol-films", "/services/glass-sun-control-film-bangalore"],
  ["/service/stek-windsheild-suncontrol-films", "/services/glass-sun-control-film-bangalore"],
];

// Any storage method the routes call at registration or request time resolves to "nothing"; services come from the catalogue.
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
  process.env.SESSION_SECRET = "legacy-redirect-test-secret";
  process.env.NODE_ENV = "test";
  process.env.PUBLIC_SITE_ORIGIN = "https://p91carcare.com";
  const { registerRoutes } = await import("../apps/api/src/routes.ts");
  const { serveStatic } = await import("../apps/api/src/vite.ts");
  const { stripTrailingSlash } = await import("../apps/api/src/middleware/trailing-slash.ts");
  const app = express();
  app.use(stripTrailingSlash);
  app.use(express.json());
  server = await registerRoutes(app);
  serveStatic(app, dist);
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => { if (server) await new Promise((r) => server.close(r)); });

const hop = (p, init = {}) => fetch(base + p, { redirect: "manual", ...init });

test("the redirect list is exactly the nine approved mappings", async () => {
  const { LEGACY_REDIRECTS } = await import("../packages/content/src/legacy-redirects.ts");
  assert.deepEqual(LEGACY_REDIRECTS.map((r) => [...r]), EXPECTED);
});

test("no destination is also a source, and no source repeats (no chain, no loop)", async () => {
  const { LEGACY_REDIRECTS } = await import("../packages/content/src/legacy-redirects.ts");
  const from = LEGACY_REDIRECTS.map((r) => r[0]);
  assert.equal(new Set(from).size, from.length, "duplicate source");
  for (const [f, t] of LEGACY_REDIRECTS) {
    assert.notEqual(f, t, `${f} redirects to itself`);
    assert.ok(!from.includes(t), `${f} -> ${t} would chain`);
  }
});

test("each old URL answers 301 with the exact destination", { skip }, async () => {
  for (const [from, to] of EXPECTED) {
    const r = await hop(from);
    assert.equal(r.status, 301, from);
    assert.equal(r.headers.get("location"), to, from);
  }
});

test("HEAD requests get the same 301", { skip }, async () => {
  for (const [from, to] of EXPECTED) {
    const r = await hop(from, { method: "HEAD" });
    assert.equal(r.status, 301, from);
    assert.equal(r.headers.get("location"), to, from);
  }
});

test("each destination is one hop away: 200, indexable and its own canonical", { skip }, async () => {
  for (const [, to] of EXPECTED) {
    const r = await hop(to);
    assert.equal(r.status, 200, `${to} must not redirect again`);
    const html = await r.text();
    assert.equal((html.match(/<link rel="canonical" href="([^"]*)"/) || [])[1], `https://p91carcare.com${to}`, to);
    assert.equal((html.match(/<meta name="robots" content="([^"]*)"/) || [])[1], "index,follow", to);
  }
});

test("the query string is kept", { skip }, async () => {
  for (const [from, to] of EXPECTED) {
    const r = await hop(`${from}?utm_source=meta&gclid=abc%20d`);
    assert.equal(r.status, 301, from);
    assert.equal(r.headers.get("location"), `${to}?utm_source=meta&gclid=abc%20d`, from);
  }
});

test("the trailing-slash form of each old URL goes straight to the destination, in one hop", { skip }, async () => {
  for (const [from, to] of EXPECTED) {
    for (const variant of [`${from}/`, `${from}//`]) {
      const r = await hop(variant);
      assert.equal(r.status, 301, variant);
      assert.equal(r.headers.get("location"), to, `${variant} must not stop at ${from}`);
    }
    const head = await hop(`${from}/`, { method: "HEAD" });
    assert.equal(head.status, 301, `HEAD ${from}/`);
    assert.equal(head.headers.get("location"), to, `HEAD ${from}/`);
  }
});

test("slash variants keep the query string", { skip }, async () => {
  for (const [from, to] of EXPECTED) {
    const r = await hop(`${from}/?utm_source=meta&gclid=abc%20d`);
    assert.equal(r.status, 301, from);
    assert.equal(r.headers.get("location"), `${to}?utm_source=meta&gclid=abc%20d`, from);
  }
});

test("no variant of an old URL ever lands on a second redirect", { skip }, async () => {
  for (const [from, to] of EXPECTED) {
    for (const variant of [from, `${from}/`, from.toUpperCase(), `${from}/?a=1`]) {
      const first = await hop(variant);
      assert.equal(first.status, 301, variant);
      const target = first.headers.get("location");
      assert.ok(target.startsWith(to), `${variant} -> ${target}`);
      const second = await hop(target);
      assert.equal(second.status, 200, `${variant} -> ${target} must be a final 200, not another redirect`);
    }
  }
});

test("the slash handling of other URLs is unchanged", { skip }, async () => {
  const a = await hop("/services/");
  assert.equal(a.status, 301);
  assert.equal(a.headers.get("location"), "/services");
  const b = await hop("/blog/?page=2");
  assert.equal(b.headers.get("location"), "/blog?page=2");
  const c = await hop("/service/not-a-real-service/");
  assert.equal(c.headers.get("location"), "/service/not-a-real-service");
});

test("existing redirects are unchanged", { skip }, async () => {
  const a = await hop("/service/glass-polishing");
  assert.equal(a.status, 301);
  assert.equal(a.headers.get("location"), "/service/windshield-glass-polishing");
  const b = await hop("/ppf-ceramic-coating");
  assert.equal(b.status, 301);
  assert.equal(b.headers.get("location"), "/services");
  const c = await hop("/index.html");
  assert.equal(c.status, 301);
  assert.equal(c.headers.get("location"), "/");
});

test("unrelated unknown URLs are not redirected", { skip }, async () => {
  for (const p of ["/service/not-a-real-service", "/services/not-a-guide", "/contactus-extra", "/product/anything", "/Tirador-De-Puerta-De-Armario-Tipo-T-Plateado-884439/"]) {
    const r = await hop(p);
    assert.notEqual(r.status, 301, p);
    assert.ok(!r.headers.get("location"), `${p} must not redirect`);
  }
});
