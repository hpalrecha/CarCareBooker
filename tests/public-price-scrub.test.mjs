/**
 * Public pages show high-value amounts in no service text. The only amounts that may stay are the two that equal a
 * current catalogue price field, and only in the description: windshield glass coating 1,999 and windshield glass
 * polishing 1,699 (owner decision, 21 Dec 2026).
 *
 * Hidden: the annual package (₹18,000), every PPF package, every ceramic package, the full-car glass upgrades
 * (₹2,499 coating, ₹1,999 polishing), polishing ₹1,399 and car wash ₹599. The helper must leave the price fields,
 * phone numbers, years, durations and specifications alone.
 */
import { test, describe, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import esbuild from 'esbuild';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let scrub, without, strip, seo;

before(async () => {
  const out = path.join(repoRoot, 'node_modules', '.cache-price-scrub');
  fs.mkdirSync(out, { recursive: true });
  for (const [name, entry] of [['scrub', 'packages/content/src/public-price-scrub.ts'], ['seo', 'packages/content/src/service-seo.ts']]) {
    const file = path.join(out, `${name}.mjs`);
    esbuild.buildSync({ entryPoints: [path.join(repoRoot, entry)], bundle: true, format: 'esm', platform: 'node', outfile: file, logLevel: 'silent' });
    const mod = await import(pathToFileURL(file).href + `?t=${Date.now()}`);
    if (name === 'scrub') ({ scrubPublicPrices: scrub, withoutPublicPrices: without, stripDiscountClaims: strip } = mod);
    else seo = mod;
  }
});

describe('scrubPublicPrices', () => {
  const cases = [
    ['Glass coating available for windshield only (₹1,999) or upgrade to full car glass surfaces (₹2,499).', 'Glass coating available for windshield only or upgrade to full car glass surfaces.'],
    ['Annual Maintenance Package - ₹18,000 | P91 Car Care', 'Annual Maintenance Package | P91 Car Care'],
    ['Complete yearly car care for ₹18,000. Drive fresh all year!', 'Complete yearly car care. Drive fresh all year!'],
    ['offering incredible value at just ₹599.', 'offering incredible value.'],
    ['Option to upgrade to full car glass coating for ₹1,999', 'Option to upgrade to full car glass coating'],
    ['Full car polishing is available for Rs. 1,399 and includes all windows.', 'Full car polishing is available and includes all windows.'],
    ['Ceramic coating at just ₹5,999 (50% off). Book now.', 'Ceramic coating (50% off). Book now.'],
  ];
  for (const [input, expected] of cases) {
    test(input.slice(0, 50), () => assert.equal(scrub(input), expected));
  }

  test('leaves non-price numbers alone', () => {
    for (const t of ['Call +91 74066 19191', '5-year warranty on PPF', '36-48+ hrs in the studio', '9H hardness, 2 coats', 'Visit 49, 13th Cross Road, 560030']) {
      assert.equal(scrub(t), t);
    }
  });
  test('non-strings pass through', () => {
    assert.equal(scrub(undefined), undefined);
    assert.equal(scrub(null), null);
    assert.equal(scrub(42), 42);
  });
});

describe('withoutPublicPrices', () => {
  const row = {
    slug: 'x', price: 1999, originalPrice: 2499, discountText: '20% off',
    description: 'Only (₹1,999) now.', metaTitle: 'Thing - ₹18,000 | P91',
    whatIncluded: ['Upgrade for ₹1,999', 'Wax'],
    faq: [{ question: 'Cost?', answer: 'Available for ₹1,399 and more.' }],
    process: [{ title: 'Step', description: 'No amount here' }],
  };
  test('scrubs text fields, keeps price fields', () => {
    const out = without(row);
    assert.equal(out.description, 'Only now.');
    assert.equal(out.metaTitle, 'Thing | P91');
    assert.deepEqual(out.whatIncluded, ['Upgrade', 'Wax']);
    assert.equal(out.faq[0].answer, 'Available and more.');
    assert.equal(out.price, 1999);
    assert.equal(out.originalPrice, 2499);
    assert.equal(out.discountText, '20% off');
  });
  test('does not mutate the input and returns the same object when clean', () => {
    assert.equal(row.description, 'Only (₹1,999) now.');
    const clean = { slug: 'y', description: 'Plain text.' };
    assert.equal(without(clean), clean);
    assert.equal(without(undefined), undefined);
  });
});

describe('only the two catalogue-backed glass prices stay, in the description', () => {
  const coating = {
    slug: 'windshield-glass-coating-new', price: 1999,
    description: 'Available for windshield only (₹1,999) or upgrade to full car glass surfaces (₹2,499). Also for ₹5,000.',
    whatIncluded: ['Option to upgrade to full car glass coating for ₹1,999'],
    faq: [{ question: 'Q', answer: 'Full car glass coating available for ₹1,999.' }],
    whyChoose: 'Full car glass coating available for ₹1,999.',
  };
  const polishing = {
    slug: 'windshield-glass-polishing', price: 1699,
    description: 'Available for windshield only (₹1,699) or upgrade to full car glass surfaces (₹1,999).',
    faq: [{ question: 'Q', answer: 'Yes, full car glass polishing is available for ₹1,399 and includes all windows.' }],
    whatIncluded: ['Option to upgrade to full car glass polishing for ₹1,999'],
  };
  test('glass coating keeps only the windshield-only 1,999, in the description', () => {
    const out = without(coating);
    assert.equal(out.description, 'Available for windshield only (₹1,999) or upgrade to full car glass surfaces. Also.');
    assert.doesNotMatch(JSON.stringify([out.whatIncluded, out.faq, out.whyChoose]), /₹/);
    assert.equal(out.price, 1999);
  });
  test('polishing keeps only the windshield-only 1,699', () => {
    const out = without(polishing);
    assert.equal(out.description, 'Available for windshield only (₹1,699) or upgrade to full car glass surfaces.');
    assert.doesNotMatch(JSON.stringify([out.whatIncluded, out.faq]), /₹/);
    assert.equal(out.faq[0].answer, 'Yes, full car glass polishing is available and includes all windows.');
  });
  test('the car wash 599 (catalogue price 999) and the annual 18,000 are removed', () => {
    assert.doesNotMatch(without({ slug: 'premium-car-wash-special', whyChoose: 'Value at just ₹599.' }).whyChoose, /₹/);
    assert.doesNotMatch(without({ slug: 'annual-maintenance-package', description: 'Care for ₹18,000.' }).description, /₹/);
  });
  test('an approved amount on another slug is still removed', () => {
    assert.doesNotMatch(without({ slug: 'ppf-suv', description: 'Upgrade (₹1,999) now.' }).description, /₹/);
    assert.doesNotMatch(without({ slug: 'windshield-glass-polishing', description: 'Windshield only (₹1,999).' }).description, /₹/);
  });
});

describe('stripDiscountClaims', () => {
  test('removes an old campaign percentage from metadata text', () => {
    assert.equal(strip('Ceramic Coating (9H hardness) (50% off). Book now.'), 'Ceramic Coating (9H hardness). Book now.');
    assert.equal(strip('Plain text.'), 'Plain text.');
  });
});

describe('SEO output', () => {
  const annual = {
    title: 'Annual Maintenance Package', slug: 'annual-maintenance-package', price: 9999, originalPrice: 18000,
    metaTitle: 'Annual Maintenance Package - ₹18,000 | P91 Car Care',
    metaDescription: 'Complete annual car maintenance package for ₹18,000. Includes 6 car washes.',
    description: 'Yearly care for ₹18,000.',
    faq: [{ question: 'Price?', answer: 'It is ₹18,000 for the year.' }],
  };
  test('annual package: no amount in title, description or JSON-LD', () => {
    assert.doesNotMatch(seo.serviceSeoTitle(annual), /₹/);
    assert.doesNotMatch(seo.serviceSeoDescription(annual), /₹/);
    assert.doesNotMatch(JSON.stringify(seo.serviceStructuredData(annual, { origin: 'https://p91carcare.com' })), /₹\s?\d|18,000|18000/); // the business schema priceRange "₹₹" is a cost band, not an amount
  });
  test('ceramic meta drops the 50% off claim', () => {
    const d = seo.serviceSeoDescription({ title: 'C', slug: '1-year-ceramic-coating', metaDescription: 'Protect your car with Ceramic Coating at just ₹5,999 (50% off). Book now at P91 Car Care, Bangalore!' });
    assert.doesNotMatch(d, /₹|% off/i);
  });
  test('glass coating meta keeps only the windshield-only price', () => {
    const d = seo.serviceSeoDescription({ title: 'G', slug: 'windshield-glass-coating-new', description: 'Glass coating for windshield only (₹1,999) or full car (₹2,499).' });
    assert.match(d, /₹1,999/);
    assert.doesNotMatch(d, /2,499/);
  });
});
