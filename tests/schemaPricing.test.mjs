import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// Mirror Vite's source alias for this direct Node import of the schema builder.
const alias = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (!specifier.startsWith('@/')) return nextResolve(specifier, context);
    return nextResolve(new URL(`../src/${specifier.slice(2)}.js`, import.meta.url).href, context);
  },
});
let buildScooterProductSchema;
try {
  ({ buildScooterProductSchema } = await import('../src/lib/schemaHelpers.js'));
} finally {
  alias.deregister();
}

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
