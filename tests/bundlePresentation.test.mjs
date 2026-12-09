import assert from 'node:assert/strict';
import test from 'node:test';
import { bestBundleEstimate, formatPackEstimate, lowestAvailableBundle, packEstimatedRange, packWarrantyText, sortScootersByDisplayedPrice } from '../src/lib/bundlePresentation.js';
import { buildComparisonRows, buildModelSeo, catalogMinPrice } from '../src/lib/catalogCopy.js';

const acid = { id:'acid',name:'Acid',price:56999,range:50,stockStatus:'in_stock',batteryWarranty:'1-year battery warranty. Estimated range: 50–60 km per charge.' };
const lithium = { id:'lithium',name:'Lithium',price:66999,range:50,stockStatus:'low_stock',batteryWarranty:'2-year battery warranty and 1-year service warranty. Estimated range: 50–60 km per charge.' };
const long = { id:'lithium-pro',name:'Lithium Pro',price:76999,range:70,stockStatus:'in_stock',batteryWarranty:'3-year battery warranty and 1-year service warranty. Estimated range: 70–80 km per charge.' };
const out = { id:'removed',name:'Unavailable',price:10000,range:110,stockStatus:'out_of_stock',batteryWarranty:'Estimated range: 110–125 km per charge.' };
const activa = { id:'activa', name:'Activa Pro', stock:'in_stock', basePrice:41999, price:41999,publishedCatalog:true,variants:[long,out,lithium,acid] };
const quote = (price) => ({sale:price,list:price});

test('entry price stays attached to the cheapest buyable pack, not chassis or longest-range pack', () => {
  assert.equal(lowestAvailableBundle(activa,quote).priced.sale,56999);
  assert.equal(lowestAvailableBundle(activa,quote).pack.id,'acid');
  assert.equal(catalogMinPrice([activa]),56999);
  assert.match(buildModelSeo(activa).description,/From ₹56,999.*70–80 km with Lithium Pro/);
  assert.equal(lowestAvailableBundle({...activa,stock:'out_of_stock'},quote),null);
  assert.equal(lowestAvailableBundle({...activa,variants:[out]},quote),null);
  assert.equal(lowestAvailableBundle({...activa,variants:[{...out,price:0},acid]},quote).priced.sale,56999);
  assert.equal(lowestAvailableBundle({...activa,variants:[]},quote),null);
  assert.equal(lowestAvailableBundle({...activa,variants:[{...acid,price:0},long]},quote),null);
});

test('highest available estimate names the selected pack and preserves the stated band', () => {
  assert.deepEqual(bestBundleEstimate(activa),{min:70,max:80,name:'Lithium Pro',id:'lithium-pro'});
  assert.equal(formatPackEstimate(packEstimatedRange(acid),'en'),'50–60 km');
  assert.equal(formatPackEstimate(packEstimatedRange(long),'bn'),'৭০–৮০ কিমি');
  assert.equal(packWarrantyText(long.batteryWarranty),'3-year battery warranty and 1-year service warranty.');
  assert.equal(packWarrantyText('Estimated range: 50–60 km per charge.'),null);
  assert.equal(bestBundleEstimate({...activa,variants:[{...long,stockStatus:'out_of_stock'},acid]}).id,'acid');
  assert.equal(bestBundleEstimate({...activa,stock:'out_of_stock'}),null);
});

test('never invent an upper estimate from mismatched, malformed or absent notes', () => {
  for(const note of ['Estimated range: 60–80 km per charge.','Estimated range: 50–40 km per charge.','Estimated range: 50–9999 km per charge.','Other notes: range 50-80 approximately.','Estimated range: 50–60 km per charge. Unrelated trailing text']) {
    assert.deepEqual(packEstimatedRange({range:50,batteryWarranty:note}),{min:50,max:50});
  }
  assert.equal(packEstimatedRange({range:0,batteryWarranty:'Estimated range: 50–60 km per charge.'}),null);
  assert.deepEqual(packEstimatedRange({range:50}),{min:50,max:50});
});


test('SEO comparison ordering uses the same lowest payable quote as displayed', () => {
  const discounted = { ...activa, id: 'promo', variants: [{ ...acid, price: 50000 }, { ...long, price: 60000 }] };
  const regular = { ...activa, id: 'standard', variants: [{ ...acid, price: 10000 }] };
  const unavailable = { ...regular, id: 'unavailable-model', stock: 'out_of_stock' };
  const offers = [{ kind: 'scooter_sale', active: true, scooterIds: ['promo'], discountMode: 'amount', discountAmount: 55000, priceTechnique: 'exact' }];

  const rows = buildComparisonRows([regular, unavailable, discounted], offers);
  assert.deepEqual(rows.map(({ id, priceValue }) => ({ id, priceValue })), [
    { id: 'promo', priceValue: 5000 },
    { id: 'standard', priceValue: 10000 },
    { id: 'unavailable-model', priceValue: null },
  ]);
  assert.equal(rows[0].priceValue, catalogMinPrice([regular, unavailable, discounted], offers));
});


test('scooter catalogue sorts by displayed sale prices, with unpriced and sold-out rows last', () => {
  const standard = {...activa,id:'standard',variants:[{...acid,price:43000},out]};
  const premium = {...activa,id:'premium',variants:[{...long,price:60000}]};
  const soldOut = {...standard,id:'sold-out',stock:'out_of_stock'};
  const unpriced = {...standard,id:'unpriced',variants:[out]};
  const models = [soldOut, premium, unpriced, standard];
  assert.deepEqual(sortScootersByDisplayedPrice(models,quote).map(({id})=>id),['standard','premium','unpriced','sold-out']);
  assert.deepEqual(sortScootersByDisplayedPrice(models,(price,id)=>quote(id==='premium' ? 39000 : price)).map(({id})=>id),['premium','standard','unpriced','sold-out']);
  assert.equal(models[0].id,'sold-out');
});
