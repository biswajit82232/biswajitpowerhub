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
`;
register('data:text/javascript,' + encodeURIComponent(aliasLoader), import.meta.url);
const { buildScooterProductSchema } = await import('../src/lib/schemaHelpers.js');

test('typed showroom offer Product schema preserves the battery-pack price difference', () => {
  const scooter = {
    id: 'activa',
    name: 'Activa Pro',
    price: 45000,
    variants: [
      { id: 'std', name: 'Standard', price: 45000 },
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
  assert.equal(schema.offers['@type'], 'AggregateOffer');
  assert.equal(schema.offers.lowPrice, '39999');
  assert.equal(schema.offers.highPrice, '46999');
  assert.equal(schema.offers.offerCount, '2');
});
