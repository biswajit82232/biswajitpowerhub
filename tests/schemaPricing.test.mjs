import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

// Mirror Vite's source alias in this isolated Node test process.
const src = new URL('../src/', import.meta.url).href;
const aliasLoader = `
  export function resolve(specifier, context, nextResolve) {
    if (!specifier.startsWith('@/')) return nextResolve(specifier, context);
    return nextResolve(new URL(specifier.slice(2) + '.js', ${JSON.stringify(src)}).href, context);
  }
  export async function load(url, context, nextLoad) {
    const result = await nextLoad(url, context);
    if (result.format !== 'module' || !url.startsWith(${JSON.stringify(src)}) || result.source == null) return result;
    const source = typeof result.source === 'string' ? result.source : Buffer.from(result.source).toString('utf8');
    if (!source.includes('import.meta.env')) return result;
    return { ...result, source: 'import.meta.env ??= {};\\n' + source };
  }
`;
register('data:text/javascript,' + encodeURIComponent(aliasLoader), import.meta.url);
const { buildScooterProductSchema, buildReviewedProductRef } = await import('../src/lib/schemaHelpers.js');

test('Product schema uses the cheapest selectable bundle as one Offer', () => {
  const scooter = {
    id: 'activa',
    name: 'Activa Pro',
    stock: 'in_stock',
    publishedCatalog: true,
    pricingVerified: true,
    verifiedVariantPrices: true,
    componentPricingMode: true,
    price: 45000,
    variants: [
      { id: 'std', name: 'Standard', price: 45000, stockStatus: 'out_of_stock' },
      { id: 'pro', name: 'Lithium Pro', price: 52000 },
    ],
  };
  const offers = [{
    id: 'sale-1',
    kind: 'scooter_sale',
    active: true,
    scooterIds: ['activa'],
    discountMode: 'sticker',
    salePrices: { activa: 39999 },
  }];
  const schema = buildScooterProductSchema(scooter, { offers });
  assert.equal(schema.offers['@type'], 'Offer');
  assert.equal(schema.offers.price, '46999');
  assert.equal(schema.offers.availability, 'https://schema.org/InStock');
  assert.equal(buildScooterProductSchema({ ...scooter, stock: 'out_of_stock' }).offers, undefined);
  assert.equal(buildScooterProductSchema({ ...scooter, stock: undefined }).offers, undefined);
  assert.equal(buildReviewedProductRef(scooter).offers.price, '52000');
  assert.equal(buildReviewedProductRef({ ...scooter, stock: 'out_of_stock' }).offers, undefined);
});
