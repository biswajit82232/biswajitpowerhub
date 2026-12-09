import assert from 'node:assert/strict';
import test from 'node:test';
import { financeCatalogueOptions, resolveFinanceCatalogueOption } from '../src/lib/financeCatalogue.js';

const scooter = (id, stock, packs) => ({ id, stock, publishedCatalog: true, variants: packs });
const pack = (id, price, stockStatus) => ({ id, price, stockStatus });
const quote = (price) => ({ sale: Number(price), list: Number(price) });

test('Finance selectable catalogue excludes sold-out models, sold-out packs and unpriced models', () => {
  const standard = pack('standard', 42000, 'in_stock');
  const lowStock = pack('low', 45000, 'low_stock');
  const unavailable = pack('sold', 39000, 'out_of_stock');
  const options = financeCatalogueOptions([
    scooter('sold-model', 'out_of_stock', [standard]),
    scooter('sold-packs', 'in_stock', [unavailable]),
    scooter('not-priced', 'in_stock', [pack('no-price', 0, 'in_stock')]),
    scooter('available', 'in_stock', [lowStock, unavailable, standard]),
  ], quote);
  assert.deepEqual(options.map(({scooter}) => scooter.id), ['available']);
  assert.deepEqual(options[0].packs.map(({id}) => id), ['low', 'standard']);
  const selected = resolveFinanceCatalogueOption(options, 'sold-model', 'sold');
  assert.equal(selected.scooter.id, 'available');
  assert.equal(selected.pack.id, 'standard');
  assert.equal(selected.starting.priced.sale, 42000);
  assert.equal(resolveFinanceCatalogueOption(options, 'available', 'low').pack.id, 'low');
  assert.equal(resolveFinanceCatalogueOption([], 'unavailable', 'sold'), null);
});
