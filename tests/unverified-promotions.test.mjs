/**
 * Unverified promotional claims stay off customer-facing surfaces (21 Dec 2026).
 *
 * The business owner has not confirmed that the "₹500 voucher on your 2nd visit" is valid, or that the
 * catalogue `originalPrice` values (shown struck through, or as "% OFF") are genuine and current. Until
 * they do, none of these may reach a customer: not on a page, a booking button, or the confirmation email.
 *
 * Booking fees, payment amounts and the catalogue itself are not touched by this, and are not tested here.
 */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(repoRoot, p), 'utf8');
const VOUCHER = /voucher|gift\s+voucher|2nd visit|second visit|BONUS EARNED/i;

// Strip comments so explanatory notes cannot trip (or hide) a real customer-facing string.
const code = (p) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

describe('no voucher promise on customer-facing code', () => {
  for (const file of [
    'apps/admin/src/components/booking-modal.tsx',
    'apps/admin/src/pages/service-detail.tsx',
    'apps/admin/src/pages/service-landing.tsx',
    'apps/api/src/services/email.ts',
  ]) {
    test(file, () => {
      assert.doesNotMatch(code(file), VOUCHER);
      assert.doesNotMatch(code(file), /₹\s?500\b/);
    });
  }

  test('the booking confirmation email still states the service, date, fee and booking id', () => {
    const email = code('apps/api/src/services/email.ts');
    for (const must of ['data.serviceName', 'data.date', 'data.amount', 'data.bookingId']) {
      assert.ok(email.includes(must), must);
    }
  });

  test('booking buttons still show the booking fee amount', () => {
    const modal = code('apps/admin/src/components/booking-modal.tsx');
    assert.match(modal, /Pay ₹\{bookingAmount\}/);
    assert.match(modal, /Booking Fee/);
  });
});

describe('no struck-through or "% OFF" original price', () => {
  test('showPreviousPrice is false for every row, including ceramic and glass', async () => {
    const out = await build({
      entryPoints: [path.join(repoRoot, 'apps/admin/src/lib/offer-scope.ts')],
      bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent',
    });
    const mod = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));
    const rows = [
      { slug: '1-year-ceramic-coating', price: '7500.00', originalPrice: '12000.00' },
      { slug: '1-year-bike-ceramic-coating', price: '3999.00', originalPrice: '6000.00' },
      { slug: 'windshield-glass-coating-new', price: '1999.00', originalPrice: '4000.00' },
      { slug: 'annual-maintenance-package', price: '9999.00', originalPrice: '18000.00' },
      { slug: 'ppf-sedan', price: '55000.00', originalPrice: '85000.00' },
    ];
    for (const r of rows) assert.equal(mod.showPreviousPrice(r), false, r.slug);
  });

  test('service-detail renders no previous price', () => {
    const page = code('apps/admin/src/pages/service-detail.tsx');
    assert.doesNotMatch(page, /originalPrice|text-original-price|line-through/);
  });

  test('the PPF / ceramic landing derives no previous price or "% OFF" (pricing helper returns none)', () => {
    const helper = code('apps/admin/src/lib/ppf-ceramic-pricing.ts');
    assert.doesNotMatch(helper, /row\.originalPrice|Math\.round\(\(was/);
  });

  test('the booking modal still gates any previous price on showPreviousPrice', () => {
    assert.match(code('apps/admin/src/components/booking-modal.tsx'), /showPreviousPrice\(service\) &&/);
  });
});
