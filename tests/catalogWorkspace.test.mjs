import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  EMPTY_CATALOG_WORKSPACE,
  calculateBundlePrice,
  isMissingCatalogPublicationTableError,
  isBatteryAvailable,
  normalizeCatalogWorkspace,
  publishedCatalogToScooters,
  validateCatalogDraft,
} from '../src/lib/catalogWorkspace.js';
import { formatRangeRange, getStartingPrice, getVariantById, resolveInitialVariantId, shouldShowVariantSelector, withVariant } from '../src/lib/scooterVariants.js';
import { getVerifiedStartingPrice } from '../src/lib/verifiedPricing.js';
import { createCatalogWorkspaceService } from '../src/features/scooters/catalogWorkspaceService.js';
import { buildComparisonRows, buildModelSeo, formatCatalogFromPrice } from '../src/lib/catalogCopy.js';
import { quoteScooterPrice } from '../src/lib/salePrice.js';
import { emiFrom } from '../src/lib/finance.js';

const fixture = {
  models: [
    { id: 'city-runner', name: 'City Runner', basePrice: 32000, stockStatus: 'in_stock', compatibleBatteryIds: ['standard-48v', 'long-range', 'low-stock-pack', 'sold-out'], specs: {} },
    { id: 'hill-rider', name: 'Hill Rider', basePrice: 41000, stockStatus: 'out_of_stock', compatibleBatteryIds: ['standard-48v'], specs: {} },
  ],
  batteries: [
    { id: 'standard-48v', name: '48V Standard', price: 9000, stockStatus: 'in_stock', specs: { capacity: '48V · 24Ah', rangeKm: 58 } },
    { id: 'long-range', name: 'Long Range', price: 15000, stockStatus: 'in_stock', specs: { capacity: '48V · 32Ah', rangeKm: 92 } },
    { id: 'low-stock-pack', name: 'Low Stock', price: 12000, stockStatus: 'low_stock', specs: {} },
    { id: 'sold-out', name: 'Unavailable', price: 19000, stockStatus: 'out_of_stock', specs: {} },
  ],
};

function serviceFor(rpcHandler) {
  const calls = [];
  const client = {
    from(table) {
      const query = {
        select(columns) { calls.push(['select', table, columns]); return query; },
        eq(column, value) { calls.push(['eq', table, column, value]); return query; },
        order(column, options) { calls.push(['order', table, column, options]); return Promise.resolve({ data: [], error: null }); },
        single() { return Promise.resolve({ data: { id: 1, revision: 2, payload: { models: [], batteries: [] }, updated_at: 'now' }, error: null }); },
        maybeSingle() { return Promise.resolve({ data: null, error: null }); },
      };
      return query;
    },
    async rpc(name, params) {
      calls.push(['rpc', name, params]);
      return rpcHandler(name, params);
    },
  };
  return { service: createCatalogWorkspaceService(client), calls };
}

test('new private workspace starts empty and does not import the legacy catalog', () => {
  assert.deepEqual(normalizeCatalogWorkspace(EMPTY_CATALOG_WORKSPACE), { models: [], batteries: [] });
  assert.deepEqual(publishedCatalogToScooters(EMPTY_CATALOG_WORKSPACE), []);
  assert.equal(validateCatalogDraft(EMPTY_CATALOG_WORKSPACE, { forPublish: true }).ok, false);
  assert.equal(isMissingCatalogPublicationTableError({ code: 'PGRST205' }), true);
  assert.equal(isMissingCatalogPublicationTableError({ code: '42P01' }), true);
  assert.equal(isMissingCatalogPublicationTableError({ code: '42501' }), false);
});

test('published projection adds selected in-stock and low-stock batteries, excluding out-of-stock packs', () => {
  assert.equal(calculateBundlePrice(fixture.models[0], fixture.batteries[0]), 41000);
  const scooters = publishedCatalogToScooters(fixture);
  assert.deepEqual(scooters.map(({ id }) => id), ['city-runner', 'hill-rider']);
  assert.deepEqual(scooters[0].variants.map(({ id, price }) => [id, price]), [
    ['standard-48v', 41000], ['low-stock-pack', 44000], ['long-range', 47000],
  ]);
  assert.equal(isBatteryAvailable(fixture.batteries[2]), true);
  assert.equal(isBatteryAvailable(fixture.batteries[3]), false);
  assert.equal(scooters[0].variants.some(({ id }) => id === 'sold-out'), false);
  assert.equal(scooters[1].stock, 'out_of_stock');
  assert.equal(scooters[0].price, 41000);
  assert.equal(scooters[0].basePrice, 32000);
});

test('draft shopper categories reach the public budget and premium model projections', async () => {
  const [model] = publishedCatalogToScooters({
    models: [{ ...fixture.models[0], specs: { isBudget: true, isPremium: true } }],
    batteries: fixture.batteries,
  });
  assert.equal(model.isBudget, true);
  assert.equal(model.isPremium, true);
  const [admin, emi, simulator] = await Promise.all([
    readFile(new URL('../src/pages/admin/Inventory.jsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/features/emi/EMICalculator.jsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/features/simulator/EVSimulator.jsx', import.meta.url), 'utf8'),
  ]);
  assert.match(admin, /isBudget: false, isPremium: false/);
  assert.match(admin, /key: 'isBudget', label: 'Budget'/);
  assert.match(admin, /key: 'isPremium', label: 'Premium'/);
  assert.match(emi, /Array\.isArray\(scooters\) && !verifiedScooters\.length && priceProp == null/);
  assert.match(simulator, /getScooterVariants\(model\)\.some\(\(variant\) => hasSimulatorInputs/);
  assert.match(simulator, /getScooterVariants\(scooter\)\.filter\(\(variant\) => hasSimulatorInputs/);
  assert.match(simulator, /No currently available battery has both capacity and range details/);
});

test('a lowest-priced low-stock pack is the default selection, From price, and verified structured-data input', async () => {
  const lowStockFirst = publishedCatalogToScooters({
    models: [{ ...fixture.models[0], compatibleBatteryIds: ['low-stock-pack', 'standard-48v'] }],
    batteries: fixture.batteries.map((battery) => battery.id === 'low-stock-pack' ? { ...battery, price: 8000 } : battery),
  })[0];
  assert.equal(lowStockFirst.variants[0].id, 'low-stock-pack');
  assert.equal(getVariantById(lowStockFirst, null).id, 'low-stock-pack');
  assert.equal(getStartingPrice(lowStockFirst), 40000);
  assert.equal(getVerifiedStartingPrice(lowStockFirst), 40000);
  const { resolveVerifiedListPrices } = await import('../src/lib/verifiedPricing.js');
  assert.deepEqual(resolveVerifiedListPrices(lowStockFirst), [40000, 41000]);

  const [admin, prerender] = await Promise.all([
    readFile(new URL('../src/pages/admin/Inventory.jsx', import.meta.url), 'utf8'),
    readFile(new URL('../scripts/fallback-prerender.mjs', import.meta.url), 'utf8'),
  ]);
  assert.match(admin, /isBatteryAvailable\(battery\)/);
  assert.match(admin, /Selected In stock and Low stock batteries are offered to buyers/);
  assert.match(admin, /still selectable/);
  assert.match(admin, /batteries\.filter\(isBatteryAvailable\)/);
  assert.match(prerender, /const listPrices = resolveVerifiedListPrices\(live\)/);
  assert.match(prerender, /const availability = stockStatus === 'out_of_stock'/);
});

test('pack selection, starting price and verified price share the published totals', () => {
  const model = publishedCatalogToScooters(fixture)[0];
  assert.equal(getStartingPrice(model), 41000);
  assert.equal(getVerifiedStartingPrice(model), 41000);
  assert.equal(withVariant(model, 'long-range').price, 47000);
  assert.equal(getVariantById(model, 'sold-out'), null);
  const invalidSelection = withVariant(model, 'sold-out');
  assert.equal(invalidSelection.price, null, 'unknown/unavailable selection must not quote another pack');
  assert.equal(invalidSelection.askPrice, true);
  assert.equal(getVerifiedStartingPrice(invalidSelection), null);
});

test('stale battery URLs can be explicitly recovered without swapping the quoted pack', async () => {
  const current = publishedCatalogToScooters({
    models: [{ ...fixture.models[0], compatibleBatteryIds: ['low-stock-pack'] }],
    batteries: fixture.batteries,
  })[0];
  const stale = withVariant(current, 'standard');
  assert.equal(stale.price, null);
  assert.equal(stale.invalidVariantSelection, true);
  assert.equal(shouldShowVariantSelector(current, 'standard'), true, 'one current pack is offered to replace a stale URL selection');
  assert.equal(resolveInitialVariantId(current, 'standard'), 'standard', 'load keeps the old URL selection until the visitor chooses');
  assert.equal(resolveInitialVariantId(current, current.variants[0].id), current.variants[0].id, 'a valid pack URL remains selected');
  assert.equal(current.variants[0].stockStatus, 'low_stock', 'low stock remains a selectable, available choice');
  assert.equal(withVariant(current, current.variants[0].id).price, 44000, 'price appears only after explicit selection');
  assert.equal(shouldShowVariantSelector(current, current.variants[0].id), false, 'normal one-pack models keep the compact layout');

  const empty = publishedCatalogToScooters({
    models: [{ ...fixture.models[0], compatibleBatteryIds: ['sold-out'] }],
    batteries: fixture.batteries,
  })[0];
  assert.equal(empty.variants.length, 0);
  assert.equal(shouldShowVariantSelector(empty, 'standard'), true, 'stale URL can be cleared when no pack is available');
  assert.equal(shouldShowVariantSelector(empty, null), false, 'no choice and no packs need no selector');
  assert.equal(withVariant(empty, 'standard').price, null);
  assert.equal(resolveInitialVariantId(empty, 'standard'), 'standard');
  assert.equal(resolveInitialVariantId(empty, null), null);

  const multiple = publishedCatalogToScooters(fixture)[0];
  assert.equal(shouldShowVariantSelector(multiple, 'standard'), true);
  assert.equal(resolveInitialVariantId(multiple, 'long-range'), 'long-range');
  assert.equal(resolveInitialVariantId(multiple, 'removed-pack'), 'removed-pack');

  const [selector, details] = await Promise.all([
    readFile(new URL('../src/features/scooters/VariantSelector.jsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/pages/public/ScooterDetails.jsx', import.meta.url), 'utf8'),
  ]);
  assert.match(selector, /shouldShowVariantSelector\(scooter, selectedId\)/);
  assert.match(selector, /onChange\(variant\.id\)/);
  assert.match(selector, /onChange\(null\)/);
  assert.match(selector, /t\('pdp\.clearSavedBatteryChoice'\)/);
  assert.match(details, /resolveInitialVariantId\(scooter, initialVariantId\)/);
});

test('current offer, list price, SEO copy, and EMI derive from the same assembled bundle', () => {
  const model = publishedCatalogToScooters(fixture)[0];
  const offers = [{ kind: 'scooter_sale', active: true, scooterIds: [model.id], discountPercent: 10, priceTechnique: 'exact' }];
  const starting = quoteScooterPrice(getStartingPrice(model), model.id, offers, model);
  const comparison = buildComparisonRows([model], offers)[0];
  const seo = buildModelSeo(model, {}, offers);
  assert.equal(starting.list, 41000);
  assert.equal(starting.sale, 36900);
  assert.equal(comparison.priceValue, starting.sale);
  assert.equal(formatCatalogFromPrice([model], offers), '₹36,900');
  assert.match(seo.description, /From ₹36,900/);
  const selected = withVariant(model, 'long-range');
  const selectedQuote = quoteScooterPrice(selected.price, model.id, offers, model);
  assert.equal(selectedQuote.list, 47000);
  assert.equal(selectedQuote.sale, 42300);
  assert.equal(emiFrom({ price: selectedQuote.sale, settings: { interestRate: 0, defaultTenure: 12, downPaymentPct: 0, fileCharges: 0 } }), 3525);
});

test('no compatible available pack means no public price or selected variant', () => {
  const catalog = {
    models: [{ id: 'solo', name: 'Solo', basePrice: 30000, stockStatus: 'in_stock', compatibleBatteryIds: ['dead-pack'], specs: {} }],
    batteries: [{ id: 'dead-pack', name: 'Dead Pack', price: 8000, stockStatus: 'out_of_stock', specs: {} }],
  };
  const [model] = publishedCatalogToScooters(catalog);
  assert.equal(model.price, null);
  assert.equal(model.askPrice, true);
  assert.deepEqual(model.variants, []);
  assert.equal(model.range, 0);
  assert.equal(formatRangeRange(model), '—');
  assert.equal(getVerifiedStartingPrice(model), null);
});

test('battery stock changes remove customer options and leave the model with Ask price', () => {
  const soldOutSnapshot = {
    ...fixture,
    batteries: fixture.batteries.map((battery) => ({ ...battery, stockStatus: 'out_of_stock' })),
  };
  const scooters = publishedCatalogToScooters(soldOutSnapshot);
  assert.equal(scooters.length, 2, 'models stay listed after battery stock changes');
  assert.deepEqual(scooters.map((scooter) => scooter.id), ['city-runner', 'hill-rider']);
  assert.ok(scooters.every((scooter) => scooter.price === null && scooter.variants.length === 0 && scooter.askPrice));
});

test('draft validation rejects empty, partial, duplicate, fractional and dangling catalogs', () => {
  assert.equal(validateCatalogDraft(EMPTY_CATALOG_WORKSPACE, { forPublish: true }).ok, false);
  assert.equal(validateCatalogDraft({ models: [{ ...fixture.models[0], basePrice: 0 }], batteries: fixture.batteries }).ok, false);
  assert.equal(validateCatalogDraft({ models: [{ ...fixture.models[0], basePrice: 32000.5 }], batteries: fixture.batteries }).ok, false);
  assert.equal(validateCatalogDraft({ models: [fixture.models[0], fixture.models[0]], batteries: fixture.batteries }).ok, false);
  assert.equal(validateCatalogDraft({ models: [{ ...fixture.models[0], compatibleBatteryIds: ['missing'] }], batteries: fixture.batteries }).ok, false);
  assert.equal(validateCatalogDraft({ models: [{ ...fixture.models[0], imageUrl: 'javascript:alert(1)' }], batteries: fixture.batteries }).ok, false);
  assert.equal(validateCatalogDraft({ models: [{ ...fixture.models[0], specs: { topSpeed: '50.5' } }], batteries: fixture.batteries }).ok, false);
  assert.equal(calculateBundlePrice({ basePrice: '' }, fixture.batteries[0]), null);
  assert.equal(calculateBundlePrice(fixture.models[0], { price: '' }), null);
});

test('private service persists a saved revision, exposes conflicts, and confirms publish/rollback results', async () => {
  const { service, calls } = serviceFor(async (name) => {
    if (name === 'save_admin_catalog_draft') return { data: [{ revision: 3, payload: fixture, updated_at: 'saved' }], error: null };
    if (name === 'publish_admin_catalog_draft') return { data: [{ id: 'pub-2', version: 2, payload: fixture, parent_publication_id: 'pub-1' }], error: null };
    if (name === 'rollback_admin_catalog_publication') return { data: 'pub-1', error: null };
    throw new Error(`Unexpected RPC ${name}`);
  });
  const loaded = await service.loadDraft();
  assert.equal(loaded.revision, 2);
  const saved = await service.saveDraft(loaded.revision, fixture);
  assert.equal(saved.revision, 3);
  assert.deepEqual(saved.payload, normalizeCatalogWorkspace(fixture));
  const published = await service.publishDraft(saved.revision, 'pub-1');
  assert.equal(published.id, 'pub-2');
  assert.equal(await service.rollback('pub-2', 'pub-1'), 'pub-1');
  assert.deepEqual(calls.filter(([kind]) => kind === 'rpc').map(([, name, args]) => [name, args.p_expected_revision, args.p_expected_active_publication_id]), [
    ['save_admin_catalog_draft', 2, undefined],
    ['publish_admin_catalog_draft', 3, 'pub-1'],
    ['rollback_admin_catalog_publication', undefined, 'pub-2'],
  ]);

  const conflictService = serviceFor(async () => ({ data: null, error: { code: '40001', message: 'stale revision' } })).service;
  await assert.rejects(conflictService.saveDraft(2, fixture), (error) => error.code === '40001');
});

test('admin uses a private two-tab catalog draft and the migration restricts draft reads/writes', async () => {
  const [admin, sql, service, scooterService, fallback, legacyInventory, legacyBatteries] = await Promise.all([
    readFile(new URL('../src/pages/admin/Inventory.jsx', import.meta.url), 'utf8'),
    readFile(new URL('../supabase/migrations/add_private_catalog_workspace.sql', import.meta.url), 'utf8'),
    readFile(new URL('../src/features/scooters/catalogWorkspaceService.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/features/scooters/scooterService.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/pages/admin/LegacyCatalogFallback.jsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/pages/admin/LegacyInventory.jsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/pages/admin/LegacyBatteries.jsx', import.meta.url), 'utf8'),
  ]);
  const [vyapar, vyaparPage] = await Promise.all([
    readFile(new URL('../src/features/vyapar/vyaparService.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/pages/admin/VyaparSync.jsx', import.meta.url), 'utf8'),
  ]);
  assert.match(admin, /label: 'Models'/);
  assert.match(admin, /label: 'Batteries'/);
  assert.match(admin, /Add Model/);
  assert.match(admin, /Add Battery/);
  assert.doesNotMatch(admin, /localStorage|sessionStorage|SCOOTERS|getScooters\(/);
  assert.match(sql, /default '\{"models":\[\],"batteries":\[\]}'::jsonb/);
  assert.match(sql, /alter table public\.catalog_admin_drafts enable row level security/);
  assert.match(sql, /for select to authenticated\s+using \(public\.is_admin\(\)\)/);
  assert.match(sql, /revoke all on public\.catalog_admin_drafts from public, anon, authenticated/);
  assert.match(sql, /save_admin_catalog_draft\(p_expected_revision bigint, p_payload jsonb\)/);
  assert.match(sql, /for update/);
  assert.match(sql, /select d\.\* into v_draft from public\.catalog_admin_drafts d where d\.id = 1 for update/);
  assert.equal((sql.match(/pg_advisory_xact_lock\(hashtext\('bph\.catalog_publication\.active'\)::bigint\)/g) || []).length, 2);
  assert.match(sql, /is distinct from p_expected_revision/);
  assert.match(sql, /on public\.catalog_publications\s+for select to anon, authenticated\s+using \(is_active\)/);
  assert.match(sql, /rollback_admin_catalog_publication/);
  const publishRpc = sql.slice(sql.indexOf('create or replace function public.publish_admin_catalog_draft'), sql.indexOf('create or replace function public.rollback_admin_catalog_publication'));
  const rollbackRpc = sql.slice(sql.indexOf('create or replace function public.rollback_admin_catalog_publication'), sql.indexOf('revoke all on function public.save_admin_catalog_draft'));
  const lockStatement = "pg_advisory_xact_lock(hashtext('bph.catalog_publication.active')::bigint)";
  assert.ok(publishRpc.indexOf(lockStatement) < publishRpc.indexOf('select p.id into v_active'), 'publish takes the shared lock before checking the active pointer');
  assert.ok(rollbackRpc.indexOf(lockStatement) < rollbackRpc.indexOf('select p.parent_publication_id'), 'rollback takes the same shared lock before checking its expected active snapshot');
  assert.doesNotMatch(sql, /insert into public\.(?:scooters|site_settings)/i);
  assert.match(service, /save_admin_catalog_draft/);
  assert.match(service, /publish_admin_catalog_draft/);
  assert.match(scooterService, /catalog_publications/);
  assert.match(scooterService, /publishedCatalogToScooters\(publication\.payload\)/);
  assert.match(scooterService, /maxStaleSeconds:\s*0/);
  assert.match(scooterService, /export async function getLegacyScooters\(\)/);
  assert.match(vyapar, /import \{ getLegacyScooters, upsertScooter \}/);
  assert.doesNotMatch(vyapar, /getScooters\(/, 'legacy-table writes must not start from the public publication projection');
  assert.match(vyaparPage, /getLegacyScooters/);
  assert.doesNotMatch(vyaparPage, /getScooters/);
  assert.match(admin, /const saveEntry = \(kind, value\) => \{\s*if \(saving\) return;/);
  assert.match(admin, /const confirmRemove = \(\) => \{\s*if \(saving \|\| !removeEntry\) return;/);
  assert.match(admin, /isMissingCatalogPublicationTableError\(err\)/);
  assert.match(admin, /setLegacyFallback\(true\)/);
  assert.match(admin, /if \(legacyFallback\) return <LegacyCatalogFallback tab=\{activeTab\} \/>/);
  assert.match(fallback, /temporary fallback edits the current inventory\/settings workflow/);
  assert.match(fallback, /<LegacyInventory \/>/);
  assert.match(fallback, /<LegacyBatteries \/>/);
  assert.match(legacyInventory, /export default function LegacyInventory/);
  assert.match(legacyInventory, /upsertScooter/);
  assert.match(legacyBatteries, /export default function LegacyBatteries/);
  assert.match(legacyBatteries, /saveSiteSettings/);
  assert.match(admin, /disabled=\{saving\}>Add Model/);
  assert.match(admin, /disabled=\{saving\}>Add Battery/);
  const rollbackUi = admin.slice(admin.indexOf('const rollback = async () =>'), admin.indexOf('const sortedModels = useMemo'));
  assert.match(rollbackUi, /await loadPublicationState\(\)/);
  assert.doesNotMatch(rollbackUi, /await load\(\)/, 'publication rollback must not reload over local draft edits');
});


test('published scooters do not infer licence or registration exemptions from speed or non-boolean flags', () => {
  for (const [specs, licence, registration] of [
    [{ topSpeed: 25 }, false, false],
    [{ topSpeed: 20, noLicence: 'true', noRegistration: 1 }, false, false],
    [{ noLicence: true, noRegistration: null }, true, false],
    [{ noLicence: false, noRegistration: true }, false, true],
  ]) {
    const [model] = publishedCatalogToScooters({
      ...fixture,
      models: [{ ...fixture.models[0], specs }],
    });
    assert.equal(model.noLicence, licence);
    assert.equal(model.noRegistration, registration);
  }
});


test('legacy exemption flags remain readable; public FAQ explains rider responsibilities', async () => {
  const { LICENCE_ANSWER_EN, LICENCE_ANSWER_BN, hasListedLicenceAndRegistrationExemptions } = await import('../src/lib/catalogLicence.js');
  for (const [flags, expected] of [
    [{}, false], [{ noLicence: true }, false], [{ noLicence: true, noRegistration: false }, false],
    [{ noLicence: 'true', noRegistration: true }, false], [{ noLicence: true, noRegistration: true }, true],
  ]) {
    const [model] = publishedCatalogToScooters({ ...fixture, models: [{ ...fixture.models[0], specs: { topSpeed: 25, ...flags } }] });
    assert.equal(hasListedLicenceAndRegistrationExemptions(model), expected);
  }
  assert.match(LICENCE_ANSWER_EN, /Customers are responsible/);
  assert.match(LICENCE_ANSWER_EN, /top speed alone is not proof/i);
  assert.match(LICENCE_ANSWER_BN, /সর্বোচ্চ গতি ছাড়ের প্রমাণ নয়/);
});
