import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EVENT } from '../src/lib/tracking.js';
import {
  ACTION,
  MOOD,
  classifyShopperMood,
  confusionScore,
  decideShopperAction,
  potentialScore,
  recommendScooter,
} from '../src/lib/shopperIntelligence.js';

function ev(type, meta = {}, hoursAgo = 0) {
  return {
    type,
    meta,
    at: new Date(Date.now() - hoursAgo * 3600 * 1000).toISOString(),
  };
}

const catalog = [
  {
    id: 'single-light',
    name: 'Single Light',
    price: 38999,
    stock: 'in_stock',
    isBudget: true,
    noLicence: true,
    variants: [{ id: 'std', price: 38999, range: 50 }],
  },
  {
    id: 'zoom',
    name: 'Zoom',
    price: 42999,
    stock: 'in_stock',
    isBudget: true,
    isPremium: true,
    noLicence: true,
    variants: [
      { id: 'std', price: 42999, range: 70 },
      { id: 'pro', price: 54999, range: 120 },
    ],
  },
  {
    id: 'activa',
    name: 'Activa',
    price: 45999,
    stock: 'in_stock',
    isPremium: true,
    noLicence: true,
    variants: [{ id: 'std', price: 45999, range: 95 }],
  },
];

test('confusion rises when many pages and few model views', () => {
  const events = [
    ev(EVENT.PAGE_VIEW, { path: '/' }),
    ev(EVENT.PAGE_VIEW, { path: '/about' }),
    ev(EVENT.PAGE_VIEW, { path: '/finance' }),
    ev(EVENT.PAGE_VIEW, { path: '/offers' }),
  ];
  assert.ok(confusionScore(events) >= 40);
});

test('potential rises after EMI and repeat scooter views', () => {
  const events = [
    ev(EVENT.SCOOTER_VIEW, { scooterId: 'zoom' }),
    ev(EVENT.SCOOTER_VIEW, { scooterId: 'zoom' }),
    ev(EVENT.EMI_USED, { scooterId: 'zoom' }),
  ];
  assert.ok(potentialScore(events) >= 35);
  assert.equal(classifyShopperMood(events), MOOD.INTERESTED);
});

test('whatsapp click marks shopper hot/converted path', () => {
  const events = [
    ev(EVENT.SCOOTER_VIEW, { scooterId: 'zoom' }),
    ev(EVENT.WHATSAPP_CLICK, { from: 'test' }),
  ];
  assert.equal(classifyShopperMood(events), MOOD.HOT);
});

test('recommendScooter prefers long-range for long trips', () => {
  const pick = recommendScooter(catalog, { budget: 'flex', use: 'long', licence: 'no' }, []);
  assert.ok(pick);
  assert.ok(['zoom', 'activa'].includes(pick.id));
});

test('decideShopperAction offers quiz when confused', () => {
  const events = [
    ev(EVENT.PAGE_VIEW, { path: '/' }),
    ev(EVENT.PAGE_VIEW, { path: '/about' }),
    ev(EVENT.PAGE_VIEW, { path: '/finance' }),
    ev(EVENT.PAGE_VIEW, { path: '/offers' }),
    ev(EVENT.PAGE_VIEW, { path: '/service' }),
    ev(EVENT.SCOOTER_VIEW, { scooterId: 'zoom' }),
    ev(EVENT.SCOOTER_VIEW, { scooterId: 'activa' }),
    ev(EVENT.SCOOTER_VIEW, { scooterId: 'single-light' }),
  ];
  assert.ok(confusionScore(events) >= 40);
  const decision = decideShopperAction({ events, scooters: catalog, pathname: '/' });
  assert.equal(decision.action, ACTION.QUIZ);
});

test('decideShopperAction stays quiet on admin paths', () => {
  const decision = decideShopperAction({
    events: [ev(EVENT.SCOOTER_VIEW, { scooterId: 'zoom' })],
    scooters: catalog,
    pathname: '/admin/leads',
  });
  assert.equal(decision.action, ACTION.NONE);
});
